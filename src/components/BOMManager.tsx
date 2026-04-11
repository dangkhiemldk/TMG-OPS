import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Save, Search, Loader2, ChevronDown, ChevronUp, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { MasterProduct } from '../types';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';

interface BomRow {
  id?: string;
  finishedSku: string;
  finishedName: string;
  materialSku: string;
  materialName: string;
  qtyPerUnit: number;
  materialUom: string;
}

export default function BOMManager() {
  const { data: masterProducts } = useSupabaseRealtime<MasterProduct>('master_products');
  const [bomData, setBomData] = useState<BomRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedSku, setExpandedSku] = useState<string[]>([]);

  // New BOM form
  const [newFinishedSku, setNewFinishedSku] = useState('');
  const [newFinishedName, setNewFinishedName] = useState('');
  const [newMaterialSku, setNewMaterialSku] = useState('');
  const [newQty, setNewQty] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    fetchBOM();
  }, []);

  const fetchBOM = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('bom_mapping')
      .select('*')
      .order('finished_sku');

    if (!error && data) {
      setBomData(data.map(r => ({
        id: r.id,
        finishedSku: r.finished_sku,
        finishedName: r.finished_name,
        materialSku: r.material_sku,
        materialName: r.material_name,
        qtyPerUnit: Number(r.qty_per_unit),
        materialUom: r.material_uom,
      })));
    }
    setLoading(false);
  };

  // Group BOM by finished product
  const groupedBOM = useMemo(() => {
    const groups: Record<string, BomRow[]> = {};
    bomData.forEach(row => {
      if (!groups[row.finishedSku]) groups[row.finishedSku] = [];
      groups[row.finishedSku].push(row);
    });
    return groups;
  }, [bomData]);

  const filteredSkus = Object.keys(groupedBOM).filter(sku => {
    const rows = groupedBOM[sku];
    const name = rows[0]?.finishedName || '';
    return sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
           name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const toggleSku = (sku: string) => {
    setExpandedSku(prev => prev.includes(sku) ? prev.filter(s => s !== sku) : [...prev, sku]);
  };

  const handleAddMaterial = async () => {
    if (!newFinishedSku || !newMaterialSku || newQty <= 0) {
      alert('Vui lòng điền đầy đủ thông tin.');
      return;
    }

    const material = masterProducts.find(p => p.sku === newMaterialSku);
    setSaving(true);
    try {
      const { error } = await supabase.from('bom_mapping').insert({
        finished_sku: newFinishedSku,
        finished_name: newFinishedName,
        material_sku: newMaterialSku,
        material_name: material?.name || newMaterialSku,
        qty_per_unit: newQty,
        material_uom: material?.baseUom || material?.unit || '',
      });
      if (error) throw error;
      setNewMaterialSku('');
      setNewQty(0);
      await fetchBOM();
    } catch (err: any) {
      alert('Lỗi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (id: string) => {
    if (!confirm('Xóa dòng định mức này?')) return;
    const { error } = await supabase.from('bom_mapping').delete().eq('id', id);
    if (!error) {
      setBomData(prev => prev.filter(r => r.id !== id));
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24"><Loader2 size={40} className="animate-spin text-[#141414]/20" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Quản Lý Định Mức (BOM)</h2>
          <p className="text-xs text-[#141414]/40 font-bold mt-1">1 Thành phẩm → N Nguyên vật liệu</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={16} />
            <input
              type="text"
              placeholder="Tìm thành phẩm..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-[#141414]/5 rounded-2xl text-sm font-bold outline-none"
            />
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-5 py-3 bg-[#141414] text-white rounded-2xl text-xs font-bold hover:scale-[1.02] transition-all"
          >
            <Plus size={16} /> Thêm Công Thức
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white p-8 rounded-[2rem] border border-[#141414]/5 space-y-6">
          <h3 className="font-bold text-lg">Thêm Định Mức Mới</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã Thành Phẩm</label>
              <input type="text" value={newFinishedSku} onChange={e => setNewFinishedSku(e.target.value)}
                placeholder="VD: MENU_COM_GA" className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm font-bold outline-none" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tên Thành Phẩm</label>
              <input type="text" value={newFinishedName} onChange={e => setNewFinishedName(e.target.value)}
                placeholder="VD: Cơm Nước Cốt Gà" className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm font-bold outline-none" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã NVL</label>
              <select value={newMaterialSku} onChange={e => setNewMaterialSku(e.target.value)}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm font-bold outline-none">
                <option value="">-- Chọn NVL --</option>
                {masterProducts.map(p => <option key={p.sku} value={p.sku}>{p.sku} - {p.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Định lượng / 1 TP</label>
              <input type="number" value={newQty} onChange={e => setNewQty(parseFloat(e.target.value) || 0)}
                placeholder="VD: 90" className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm font-bold outline-none" step="0.1" />
            </div>
          </div>
          <button
            onClick={handleAddMaterial}
            disabled={saving}
            className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Lưu NVL vào Công Thức
          </button>
        </div>
      )}

      {/* BOM List grouped */}
      {filteredSkus.length === 0 ? (
        <div className="text-center py-12 text-[#141414]/40 font-bold">
          <Package size={40} className="mx-auto mb-4 opacity-30" />
          {bomData.length === 0 ? 'Chưa có định mức nào. Hãy thêm công thức ở trên.' : 'Không tìm thấy.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSkus.map(sku => {
            const rows = groupedBOM[sku];
            const isOpen = expandedSku.includes(sku);
            return (
              <div key={sku} className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden">
                <button
                  onClick={() => toggleSku(sku)}
                  className="w-full px-6 py-5 flex items-center justify-between hover:bg-[#F5F5F0]/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold text-sm">
                      <Package size={20} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold">{rows[0].finishedName || sku}</p>
                      <p className="text-[10px] font-bold text-[#141414]/30 uppercase tracking-widest">{sku} • {rows.length} NVL</p>
                    </div>
                  </div>
                  {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                {isOpen && (
                  <div className="px-6 pb-6">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#141414]/5">
                          <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã NVL</th>
                          <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tên NVL</th>
                          <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Định lượng</th>
                          <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">ĐVT</th>
                          <th className="py-3 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141414]/5">
                        {rows.map(row => (
                          <tr key={row.id} className="hover:bg-[#F5F5F0]/30 transition-colors">
                            <td className="py-3 font-mono text-xs text-blue-600 font-bold">{row.materialSku}</td>
                            <td className="py-3 font-bold">{row.materialName}</td>
                            <td className="py-3 text-right font-bold">{row.qtyPerUnit}</td>
                            <td className="py-3 text-[#141414]/40">{row.materialUom}</td>
                            <td className="py-3">
                              <button onClick={() => row.id && handleDeleteRow(row.id)} className="p-1 text-red-400 hover:text-red-600 transition-colors">
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
