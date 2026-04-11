import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Search, Save, X, Loader2, Check, Package, Truck, Settings2,
  ChevronDown, ChevronUp, Filter, CheckSquare, Square, Minus,
  Download, Upload, FileSpreadsheet
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { MasterProduct } from '../types';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { downloadMasterDataTemplate, exportMasterData, parseMasterDataImport } from '../utils/fastExporter';

type WarehouseSubTab = 'master' | 'routing' | 'branch-config';

const SUPPLIERS = [
  { code: 'BEP_HANG_BEP', name: 'Bếp TT – Hàng Bếp' },
  { code: 'BEP_HANG_KHO', name: 'Bếp TT – Hàng Khô' },
  { code: 'PEPSICO',       name: 'Pepsico' },
  { code: 'RAU',           name: 'Rau' },
];

interface BranchOption { id: string; name: string; code?: string; }

export default function AdminWarehouse() {
  const [subTab, setSubTab] = useState<WarehouseSubTab>('master');

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex bg-[#F5F5F0] p-1.5 rounded-xl w-fit shadow-inner">
        {([
          { id: 'master' as const, icon: Package, label: 'Master Data Grid' },
          { id: 'routing' as const, icon: Truck, label: 'SKU Routing' },
          { id: 'branch-config' as const, icon: Settings2, label: 'Cấu hình Chi Nhánh' },
        ]).map(t => (
          <button key={t.id} onClick={() => setSubTab(t.id)}
            className={cn("px-5 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2",
              subTab === t.id ? "bg-white shadow-sm text-[#141414]" : "text-[#141414]/40 hover:text-[#141414]")}>
            <t.icon size={14} />{t.label}
          </button>
        ))}
      </div>
      {subTab === 'master' && <MasterDataGrid />}
      {subTab === 'routing' && <SKURouting />}
      {subTab === 'branch-config' && <BranchConfigGrid />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TAB 1: MASTER DATA GRID — Inline Edit + Bulk Actions + Filters
// ═══════════════════════════════════════════════════════════════════════════

type EditableField = 'packUom' | 'packDescription' | 'baseUom' | 'conversionRate' | 'shelfLifeDays' | 'alertDays' | 'category';

function MasterDataGrid() {
  const { data: products, loading } = useSupabaseRealtime<MasterProduct>('master_products');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingCell, setEditingCell] = useState<{ sku: string; field: EditableField } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Bulk action
  const [bulkAction, setBulkAction] = useState<'category' | 'shelfLife' | null>(null);
  const [bulkValue, setBulkValue] = useState('');

  // Import handler
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const rows = await parseMasterDataImport(file);
      if (rows.length === 0) { alert('File rỗng hoặc không đúng format.'); return; }
      let inserted = 0, updated = 0;
      for (const row of rows) {
        const { data: existing } = await supabase.from('master_products').select('id').eq('sku', row.sku).single();
        if (existing) {
          await supabase.from('master_products').update({
            name: row.name, category: row.category,
            pack_uom: row.pack_uom, pack_description: row.pack_description,
            base_uom: row.base_uom, conversion_rate: row.conversion_rate,
            shelf_life_days: row.shelf_life_days, alert_days: row.alert_days,
          }).eq('sku', row.sku);
          updated++;
        } else {
          await supabase.from('master_products').insert({
            sku: row.sku, name: row.name, category: row.category,
            unit: row.base_uom || 'EA', base_price: 0,
            pack_uom: row.pack_uom, pack_description: row.pack_description,
            base_uom: row.base_uom, conversion_rate: row.conversion_rate,
            shelf_life_days: row.shelf_life_days, alert_days: row.alert_days,
          });
          inserted++;
        }
      }
      alert(`Import thành công!\n• Mới: ${inserted}\n• Cập nhật: ${updated}`);
    } catch (err: any) {
      alert('Lỗi import: ' + (err.message || err));
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const categories = useMemo(() => {
    const cats = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
    return cats;
  }, [products]);

  const filtered = useMemo(() => products.filter(p => {
    if (filterCat && p.category !== filterCat) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    }
    return true;
  }), [products, search, filterCat]);

  const toggleSelect = (sku: string) => {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(sku) ? n.delete(sku) : n.add(sku);
      return n;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(p => p.sku)));
  };

  // Inline save
  const saveInline = async (sku: string, field: EditableField, value: string) => {
    setSaving(true);
    const dbField = field === 'packUom' ? 'pack_uom'
      : field === 'packDescription' ? 'pack_description'
      : field === 'baseUom' ? 'base_uom'
      : field === 'conversionRate' ? 'conversion_rate'
      : field === 'shelfLifeDays' ? 'shelf_life_days'
      : field === 'alertDays' ? 'alert_days'
      : 'category';

    const isNum = ['conversionRate', 'shelfLifeDays', 'alertDays'].includes(field);
    const { error } = await supabase.from('master_products')
      .update({ [dbField]: isNum ? (parseFloat(value) || null) : value })
      .eq('sku', sku);
    if (error) alert('Lỗi: ' + error.message);
    setEditingCell(null);
    setSaving(false);
  };

  // Bulk action execute
  const executeBulk = async () => {
    if (selected.size === 0 || !bulkAction) return;
    setSaving(true);
    const skus = Array.from(selected);
    if (bulkAction === 'category') {
      for (const sku of skus) {
        await supabase.from('master_products').update({ category: bulkValue }).eq('sku', sku);
      }
    } else if (bulkAction === 'shelfLife') {
      const days = parseInt(bulkValue) || null;
      for (const sku of skus) {
        await supabase.from('master_products').update({ shelf_life_days: days }).eq('sku', sku);
      }
    }
    setBulkAction(null);
    setBulkValue('');
    setSelected(new Set());
    setSaving(false);
  };

  const startEdit = (sku: string, field: EditableField, currentValue: any) => {
    setEditingCell({ sku, field });
    setEditValue(String(currentValue ?? ''));
  };

  const handleBlur = () => {
    if (editingCell) saveInline(editingCell.sku, editingCell.field, editValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleBlur();
    if (e.key === 'Escape') setEditingCell(null);
  };

  const renderCell = (p: MasterProduct, field: EditableField, value: any, width: string = 'w-20') => {
    const isEditing = editingCell?.sku === p.sku && editingCell?.field === field;
    if (isEditing) {
      return (
        <input autoFocus type={['conversionRate', 'shelfLifeDays', 'alertDays'].includes(field) ? 'number' : 'text'}
          value={editValue} onChange={e => setEditValue(e.target.value)}
          onBlur={handleBlur} onKeyDown={handleKeyDown}
          className={cn("px-2 py-1 bg-blue-50 border-2 border-blue-400 rounded-lg text-xs font-bold outline-none", width)} />
      );
    }
    return (
      <span onClick={() => startEdit(p.sku, field, value)}
        className={cn("px-2 py-1 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors text-xs font-bold inline-block min-w-[40px]",
          value ? "text-[#141414]" : "text-[#141414]/20 italic")}>
        {value ?? '—'}
      </span>
    );
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 size={32} className="animate-spin text-[#141414]/20" /></div>;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
          <input type="text" placeholder="Tìm SKU / tên..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#141414]/5 rounded-xl text-xs font-bold outline-none" />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="px-4 py-2.5 bg-white border border-[#141414]/5 rounded-xl text-xs font-bold outline-none">
          <option value="">Tất cả Category</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="text-[10px] font-bold text-[#141414]/40 uppercase tracking-widest">{filtered.length} SKU</span>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => downloadMasterDataTemplate()}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-[#141414]/10 rounded-xl text-[10px] font-bold text-[#141414]/60 hover:border-[#141414]/30 transition-colors">
            <Download size={12} /> Tải File Mẫu
          </button>
          <button onClick={() => exportMasterData(products)}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-[10px] font-bold hover:bg-emerald-100 transition-colors">
            <FileSpreadsheet size={12} /> Export .xlsx
          </button>
          <label className={cn("flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 rounded-xl text-[10px] font-bold hover:bg-blue-100 transition-colors cursor-pointer", importing && "opacity-50 pointer-events-none")}>
            {importing ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            Import .xlsx
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-2xl">
          <span className="text-xs font-bold text-blue-700">{selected.size} đã chọn</span>
          <div className="h-4 w-px bg-blue-200" />
          <button onClick={() => { setBulkAction('category'); setBulkValue(''); }}
            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-[10px] font-bold hover:bg-blue-700 transition-colors">
            Gán Category
          </button>
          <button onClick={() => { setBulkAction('shelfLife'); setBulkValue(''); }}
            className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-[10px] font-bold hover:bg-amber-700 transition-colors">
            Gán Shelf Life
          </button>
          <button onClick={() => setSelected(new Set())}
            className="px-3 py-1.5 bg-white text-[#141414]/60 border border-[#141414]/10 rounded-lg text-[10px] font-bold hover:bg-[#141414]/5">
            Bỏ chọn
          </button>
        </div>
      )}

      {/* Bulk Modal */}
      {bulkAction && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[100]" onClick={() => setBulkAction(null)}>
          <div className="bg-white rounded-[2rem] p-8 w-full max-w-sm shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg">{bulkAction === 'category' ? 'Gán Category hàng loạt' : 'Gán Shelf Life hàng loạt'}</h3>
            <p className="text-xs text-[#141414]/50 font-bold">{selected.size} SKU sẽ được cập nhật</p>
            {bulkAction === 'category' ? (
              <input type="text" value={bulkValue} onChange={e => setBulkValue(e.target.value)}
                placeholder="Nhập tên Category (VD: Thịt, Gia Vị...)"
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl font-bold outline-none" />
            ) : (
              <input type="number" value={bulkValue} onChange={e => setBulkValue(e.target.value)}
                placeholder="Số ngày Shelf Life"
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl font-bold outline-none" />
            )}
            <div className="flex gap-3">
              <button onClick={() => setBulkAction(null)} className="flex-1 py-3 border border-[#141414]/10 rounded-xl font-bold text-sm">Huỷ</button>
              <button onClick={executeBulk} disabled={!bulkValue || saving}
                className="flex-1 py-3 bg-[#141414] text-white rounded-xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DataGrid */}
      <div className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden shadow-sm">
        <div className="max-h-[600px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-white z-10 shadow-sm">
              <tr className="border-b-2 border-[#141414]/5 bg-[#F5F5F0]/30">
                <th className="py-3 px-3 w-10">
                  <button onClick={toggleAll} className="p-1">
                    {selected.size === filtered.length && filtered.length > 0
                      ? <CheckSquare size={16} className="text-blue-600" />
                      : selected.size > 0
                        ? <Minus size={16} className="text-blue-400" />
                        : <Square size={16} className="text-[#141414]/20" />}
                  </button>
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">SKU</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Tên SP</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Category</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Pack UoM</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Mô tả QC</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Base UoM</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Hệ số</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Shelf Life</th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Alert Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {filtered.map(p => (
                <tr key={p.sku} className={cn("transition-colors hover:bg-[#F5F5F0]/50", selected.has(p.sku) && "bg-blue-50/30")}>
                  <td className="py-2 px-3">
                    <button onClick={() => toggleSelect(p.sku)} className="p-1">
                      {selected.has(p.sku)
                        ? <CheckSquare size={16} className="text-blue-600" />
                        : <Square size={16} className="text-[#141414]/20" />}
                    </button>
                  </td>
                  <td className="py-2 px-3 font-mono text-[10px] font-bold text-blue-600">{p.sku}</td>
                  <td className="py-2 px-3 font-bold text-sm text-[#141414] max-w-[200px] truncate">{p.name}</td>
                  <td className="py-2 px-3">{renderCell(p, 'category', p.category, 'w-24')}</td>
                  <td className="py-2 px-3">{renderCell(p, 'packUom', p.packUom, 'w-20')}</td>
                  <td className="py-2 px-3">{renderCell(p, 'packDescription', p.packDescription, 'w-32')}</td>
                  <td className="py-2 px-3">{renderCell(p, 'baseUom', p.baseUom, 'w-16')}</td>
                  <td className="py-2 px-3 text-right">{renderCell(p, 'conversionRate', p.conversionRate || 1, 'w-14')}</td>
                  <td className="py-2 px-3 text-right">{renderCell(p, 'shelfLifeDays', p.shelfLifeDays, 'w-14')}</td>
                  <td className="py-2 px-3 text-right">{renderCell(p, 'alertDays', p.alertDays ?? 2, 'w-14')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TAB 2: SKU ROUTING (Enhanced with Category filter + Select All)
// ═══════════════════════════════════════════════════════════════════════════

function SKURouting() {
  const { data: products } = useSupabaseRealtime<MasterProduct>('master_products');
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [branchSkus, setBranchSkus] = useState<Set<string>>(new Set());
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [supplierSkus, setSupplierSkus] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<'branch' | 'supplier'>('branch');
  const [filterCat, setFilterCat] = useState('');

  const categories = useMemo(() => [...new Set(products.map(p => p.category).filter(Boolean))].sort(), [products]);

  const filteredProducts = useMemo(() => {
    if (!filterCat) return products;
    return products.filter(p => p.category === filterCat);
  }, [products, filterCat]);

  useEffect(() => {
    supabase.from('branches').select('id, name, code').then(({ data }) => { if (data) setBranches(data); });
  }, []);

  useEffect(() => {
    if (!selectedBranch) { setBranchSkus(new Set()); return; }
    supabase.from('branch_products').select('product_sku').eq('branch_id', selectedBranch)
      .then(({ data }) => { setBranchSkus(new Set((data || []).map(d => d.product_sku))); });
  }, [selectedBranch]);

  useEffect(() => {
    if (!selectedSupplier) { setSupplierSkus(new Set()); return; }
    supabase.from('product_suppliers').select('product_sku').eq('supplier_code', selectedSupplier)
      .then(({ data }) => { setSupplierSkus(new Set((data || []).map(d => d.product_sku))); });
  }, [selectedSupplier]);

  const toggleBranchSku = async (sku: string) => {
    if (!selectedBranch) return;
    setSaving(true);
    if (branchSkus.has(sku)) {
      await supabase.from('branch_products').delete().eq('branch_id', selectedBranch).eq('product_sku', sku);
      setBranchSkus(prev => { const n = new Set(prev); n.delete(sku); return n; });
    } else {
      await supabase.from('branch_products').insert({ branch_id: selectedBranch, product_sku: sku });
      setBranchSkus(prev => new Set(prev).add(sku));
    }
    setSaving(false);
  };

  const toggleSupplierSku = async (sku: string) => {
    if (!selectedSupplier) return;
    setSaving(true);
    const supplier = SUPPLIERS.find(s => s.code === selectedSupplier);
    if (supplierSkus.has(sku)) {
      await supabase.from('product_suppliers').delete().eq('product_sku', sku).eq('supplier_code', selectedSupplier);
      setSupplierSkus(prev => { const n = new Set(prev); n.delete(sku); return n; });
    } else {
      await supabase.from('product_suppliers').insert({ product_sku: sku, supplier_code: selectedSupplier, supplier_name: supplier?.name || '' });
      setSupplierSkus(prev => new Set(prev).add(sku));
    }
    setSaving(false);
  };

  const selectAllFiltered = async () => {
    const fn = mode === 'branch' ? toggleBranchSku : toggleSupplierSku;
    const current = mode === 'branch' ? branchSkus : supplierSkus;
    const toAdd = filteredProducts.filter(p => !current.has(p.sku));
    for (const p of toAdd) await fn(p.sku);
  };

  const deselectAllFiltered = async () => {
    const fn = mode === 'branch' ? toggleBranchSku : toggleSupplierSku;
    const current = mode === 'branch' ? branchSkus : supplierSkus;
    const toRemove = filteredProducts.filter(p => current.has(p.sku));
    for (const p of toRemove) await fn(p.sku);
  };

  const currentSkus = mode === 'branch' ? branchSkus : supplierSkus;
  const toggleFn = mode === 'branch' ? toggleBranchSku : toggleSupplierSku;
  const isReady = mode === 'branch' ? !!selectedBranch : !!selectedSupplier;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 bg-white p-5 rounded-[2rem] border border-[#141414]/5 shadow-sm">
        <div className="flex bg-[#F5F5F0] p-1 rounded-xl">
          <button onClick={() => setMode('branch')} className={cn("px-4 py-2 rounded-lg text-xs font-bold transition-all", mode === 'branch' ? "bg-white shadow-sm" : "text-[#141414]/40")}>
            Bước 1: Chi nhánh
          </button>
          <button onClick={() => setMode('supplier')} className={cn("px-4 py-2 rounded-lg text-xs font-bold transition-all", mode === 'supplier' ? "bg-white shadow-sm" : "text-[#141414]/40")}>
            Bước 2: NCC
          </button>
        </div>

        {mode === 'branch' ? (
          <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}
            className="px-4 py-2.5 bg-[#F5F5F0] rounded-xl font-bold text-xs outline-none flex-1">
            <option value="">-- Chi nhánh --</option>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        ) : (
          <select value={selectedSupplier} onChange={e => setSelectedSupplier(e.target.value)}
            className="px-4 py-2.5 bg-[#F5F5F0] rounded-xl font-bold text-xs outline-none flex-1">
            <option value="">-- NCC --</option>
            {SUPPLIERS.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        )}

        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="px-4 py-2.5 bg-[#F5F5F0] rounded-xl font-bold text-xs outline-none">
          <option value="">Tất cả Category</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        {isReady && (
          <>
            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl text-[10px] font-bold uppercase tracking-widest">
              {currentSkus.size} đã gán
            </span>
            <button onClick={selectAllFiltered} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold hover:bg-blue-100">Chọn tất cả</button>
            <button onClick={deselectAllFiltered} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold hover:bg-red-100">Bỏ tất cả</button>
          </>
        )}
      </div>

      {!isReady ? (
        <div className="text-center py-20 bg-white/50 rounded-[3rem] border border-dashed border-[#141414]/10">
          <Truck size={48} className="mx-auto mb-4 text-[#141414]/10" />
          <p className="text-[#141414]/40 font-bold">Chọn {mode === 'branch' ? 'Chi nhánh' : 'NCC'} để bắt đầu</p>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden shadow-sm">
          <div className="max-h-[500px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white z-10 shadow-sm">
                <tr className="border-b-2 border-[#141414]/5">
                  <th className="py-3 px-4 w-12"></th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">SKU</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Tên SP</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/5">
                {filteredProducts.map(p => {
                  const checked = currentSkus.has(p.sku);
                  return (
                    <tr key={p.sku} className={cn("transition-colors cursor-pointer", checked ? "bg-emerald-50/30" : "hover:bg-[#F5F5F0]/50")} onClick={() => toggleFn(p.sku)}>
                      <td className="py-2.5 px-4">
                        <div className={cn("w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all mx-auto",
                          checked ? "bg-emerald-500 border-emerald-500" : "border-[#141414]/15")}>
                          {checked && <Check size={12} className="text-white" strokeWidth={3} />}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs font-bold text-blue-600">{p.sku}</td>
                      <td className="py-2.5 px-4 font-bold text-sm">{p.name}</td>
                      <td className="py-2.5 px-4 text-xs text-[#141414]/40">{p.category || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TAB 3: BRANCH CONFIG (Min/Max per branch per SKU per supplier)
// ═══════════════════════════════════════════════════════════════════════════

interface ConfigRow {
  id?: string;
  productSku: string;
  productName: string;
  supplierCode: string;
  minStock: number;
  maxStock: number;
}

function BranchConfigGrid() {
  const { data: products } = useSupabaseRealtime<MasterProduct>('master_products');
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [configs, setConfigs] = useState<ConfigRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingCell, setEditingCell] = useState<{ idx: number; field: 'minStock' | 'maxStock' } | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    supabase.from('branches').select('id, name, code').then(({ data }) => { if (data) setBranches(data); });
  }, []);

  useEffect(() => {
    if (!selectedBranch) { setConfigs([]); return; }
    setLoading(true);

    const fetchConfigs = async () => {
      // Get SKUs assigned to this branch
      const { data: branchProducts } = await supabase
        .from('branch_products').select('product_sku').eq('branch_id', selectedBranch);
      const assignedSkus = new Set((branchProducts || []).map(bp => bp.product_sku));

      // Get supplier mappings for those SKUs
      const { data: supplierMappings } = await supabase
        .from('product_suppliers').select('product_sku, supplier_code');

      // Get existing configs
      const { data: existingConfigs } = await supabase
        .from('branch_product_configs').select('*').eq('branch_id', selectedBranch);

      const configMap = new Map<string, any>();
      (existingConfigs || []).forEach(c => {
        configMap.set(`${c.product_sku}_${c.supplier_code}`, c);
      });

      // Build rows: each assigned SKU × its suppliers
      const rows: ConfigRow[] = [];
      for (const sku of assignedSkus) {
        const suppliers = (supplierMappings || []).filter(s => s.product_sku === sku);
        const mp = products.find(p => p.sku === sku);
        if (suppliers.length === 0) {
          // SKU has no supplier mapping yet, show with empty supplier
          const existing = configMap.get(`${sku}_`);
          rows.push({
            id: existing?.id,
            productSku: sku,
            productName: mp?.name || sku,
            supplierCode: '',
            minStock: existing ? Number(existing.min_stock) : 0,
            maxStock: existing ? Number(existing.max_stock) : 0,
          });
        } else {
          for (const sup of suppliers) {
            const existing = configMap.get(`${sku}_${sup.supplier_code}`);
            rows.push({
              id: existing?.id,
              productSku: sku,
              productName: mp?.name || sku,
              supplierCode: sup.supplier_code,
              minStock: existing ? Number(existing.min_stock) : 0,
              maxStock: existing ? Number(existing.max_stock) : 0,
            });
          }
        }
      }
      setConfigs(rows.sort((a, b) => a.productSku.localeCompare(b.productSku)));
      setLoading(false);
    };
    fetchConfigs();
  }, [selectedBranch, products]);

  const saveConfig = async (idx: number, field: 'minStock' | 'maxStock', value: string) => {
    const row = configs[idx];
    const numVal = parseFloat(value) || 0;
    const dbField = field === 'minStock' ? 'min_stock' : 'max_stock';

    if (row.id) {
      await supabase.from('branch_product_configs').update({ [dbField]: numVal }).eq('id', row.id);
    } else {
      const { data } = await supabase.from('branch_product_configs').insert({
        branch_id: selectedBranch,
        product_sku: row.productSku,
        supplier_code: row.supplierCode || null,
        min_stock: field === 'minStock' ? numVal : row.minStock,
        max_stock: field === 'maxStock' ? numVal : row.maxStock,
      }).select().single();
      if (data) row.id = data.id;
    }

    setConfigs(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: numVal };
      return updated;
    });
    setEditingCell(null);
  };

  const startCellEdit = (idx: number, field: 'minStock' | 'maxStock') => {
    setEditingCell({ idx, field });
    setEditValue(String(configs[idx][field]));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 bg-white p-5 rounded-[2rem] border border-[#141414]/5 shadow-sm">
        <Settings2 size={18} className="text-[#141414]/40" />
        <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-[#F5F5F0] rounded-xl font-bold text-sm outline-none">
          <option value="">-- Chọn Chi nhánh để cấu hình Min/Max --</option>
          {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {selectedBranch && (
          <span className="px-3 py-1.5 bg-[#141414]/5 rounded-xl text-[10px] font-bold uppercase tracking-widest">
            {configs.length} dòng cấu hình
          </span>
        )}
      </div>

      {!selectedBranch ? (
        <div className="text-center py-20 bg-white/50 rounded-[3rem] border border-dashed border-[#141414]/10">
          <Settings2 size={48} className="mx-auto mb-4 text-[#141414]/10" />
          <p className="text-[#141414]/40 font-bold text-lg">Chọn chi nhánh trên toolbar</p>
          <p className="text-sm text-[#141414]/30 mt-1">Để thiết lập Min/Max Stock cho từng SKU</p>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-16"><Loader2 size={32} className="animate-spin text-[#141414]/20" /></div>
      ) : configs.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-[2rem] border border-[#141414]/5">
          <p className="text-[#141414]/40 font-bold">Chi nhánh này chưa được gán SKU nào.</p>
          <p className="text-xs text-[#141414]/30 mt-2">Vào tab "SKU Routing" để gán SKU cho chi nhánh trước.</p>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden shadow-sm">
          <div className="max-h-[500px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white z-10 shadow-sm">
                <tr className="border-b-2 border-[#141414]/5 bg-[#F5F5F0]/30">
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">SKU</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Tên SP</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">NCC</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Min Stock</th>
                  <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Max Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/5">
                {configs.map((row, idx) => (
                  <tr key={`${row.productSku}-${row.supplierCode}-${idx}`} className="hover:bg-[#F5F5F0]/50 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-bold text-blue-600">{row.productSku}</td>
                    <td className="py-2.5 px-4 font-bold text-sm max-w-[200px] truncate">{row.productName}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 bg-[#141414]/5 rounded text-[10px] font-bold uppercase">
                        {SUPPLIERS.find(s => s.code === row.supplierCode)?.name || row.supplierCode || '—'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {editingCell?.idx === idx && editingCell.field === 'minStock' ? (
                        <input autoFocus type="number" value={editValue} onChange={e => setEditValue(e.target.value)}
                          onBlur={() => saveConfig(idx, 'minStock', editValue)}
                          onKeyDown={e => { if (e.key === 'Enter') saveConfig(idx, 'minStock', editValue); if (e.key === 'Escape') setEditingCell(null); }}
                          className="w-20 px-2 py-1 bg-blue-50 border-2 border-blue-400 rounded-lg text-xs font-bold outline-none text-right" />
                      ) : (
                        <span onClick={() => startCellEdit(idx, 'minStock')}
                          className="px-2 py-1 rounded-lg cursor-pointer hover:bg-blue-50 text-xs font-bold inline-block min-w-[40px] text-right">
                          {row.minStock}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {editingCell?.idx === idx && editingCell.field === 'maxStock' ? (
                        <input autoFocus type="number" value={editValue} onChange={e => setEditValue(e.target.value)}
                          onBlur={() => saveConfig(idx, 'maxStock', editValue)}
                          onKeyDown={e => { if (e.key === 'Enter') saveConfig(idx, 'maxStock', editValue); if (e.key === 'Escape') setEditingCell(null); }}
                          className="w-20 px-2 py-1 bg-blue-50 border-2 border-blue-400 rounded-lg text-xs font-bold outline-none text-right" />
                      ) : (
                        <span onClick={() => startCellEdit(idx, 'maxStock')}
                          className="px-2 py-1 rounded-lg cursor-pointer hover:bg-blue-50 text-xs font-bold inline-block min-w-[40px] text-right">
                          {row.maxStock}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
