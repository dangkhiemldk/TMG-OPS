import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Minus, ChevronDown, ChevronUp, Calendar, Send, AlertCircle, Loader2, X, FileDown } from 'lucide-react';
import { cn } from '../lib/utils';
import { MasterProduct } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { supabase } from '../lib/supabase';
import { exportAuditToFAST, generateTransactionTitle } from '../utils/fastExporter';

interface AuditRow {
  productSku: string;
  productName: string;
  actualQty: number;
  unit: string;
  nsx?: string;
  hsd?: string;
  batchNo?: string;
  touched?: boolean;
  // Product config
  expirationDays?: number | null;
  warningDays?: number | null;
}

function addDaysToDate(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function InventoryAudit({ globalBranchId }: { globalBranchId?: string }) {
  const { user, userData } = useAuth();
  const { data: products, loading: loadingProducts } = useSupabaseRealtime<MasterProduct>('master_products');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>([]);
  const [auditData, setAuditData] = useState<Record<string, AuditRow[]>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [auditDate, setAuditDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [warehouseCode, setWarehouseCode] = useState('');
  const [branchName, setBranchName] = useState('');

  const activeBranchId = (userData?.role === 'Admin' || userData?.role === 'Manager') && globalBranchId && globalBranchId !== 'all'
    ? globalBranchId
    : userData?.branchId;

  useEffect(() => {
    if (!activeBranchId) return;
    supabase.from('branches').select('name, warehouse_code').eq('id', activeBranchId).single()
      .then(({ data }) => {
        if (data) {
          setBranchName(data.name || '');
          setWarehouseCode(data.warehouse_code || '');
        }
      });
  }, [activeBranchId]);

  const autoTitle = useMemo(() => {
    if (!warehouseCode) return '';
    return generateTransactionTitle('AUDIT', '', warehouseCode, auditDate);
  }, [warehouseCode, auditDate]);

  // Dynamic categories from master_products
  const categories = useMemo(() => {
    const cats = [...new Set(products.map(p => p.category).filter(Boolean))];
    return cats.sort();
  }, [products]);

  // Auto-expand all categories on first load
  useMemo(() => {
    if (categories.length > 0 && expandedCats.length === 0) {
      setExpandedCats(categories);
    }
  }, [categories]);

  const toggleCat = (cat: string) => {
    setExpandedCats(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const getDefaultRow = (product: MasterProduct): AuditRow => ({
    productSku: product.sku,
    productName: product.name,
    actualQty: 0,
    unit: product.unit,
    touched: false,
    expirationDays: product.expirationDays,
    warningDays: product.warningDays,
  });

  const updateAuditRow = (sku: string, index: number, updates: Partial<AuditRow>, product: MasterProduct) => {
    setAuditData(prev => {
      const rows = prev[sku] || [getDefaultRow(product)];
      const newRows = [...rows];
      newRows[index] = { ...newRows[index], ...updates, touched: true };

      // ShelfLife auto-calculation: NSX + expirationDays = HSD
      if (updates.nsx && product.expirationDays) {
        newRows[index].hsd = addDaysToDate(updates.nsx, product.expirationDays);
      }

      return { ...prev, [sku]: newRows };
    });
  };

  const addBatch = (product: MasterProduct) => {
    setAuditData(prev => {
      const rows = prev[product.sku] || [getDefaultRow(product)];
      return {
        ...prev,
        [product.sku]: [...rows, { ...getDefaultRow(product), touched: false }]
      };
    });
  };

  const removeBatch = (sku: string, index: number) => {
    setAuditData(prev => {
      const rows = prev[sku];
      if (!rows || rows.length <= 1) return prev;
      const newRows = rows.filter((_, i) => i !== index);
      return { ...prev, [sku]: newRows };
    });
  };

  const handleSave = async () => {
    if (!user || !userData) return;

    // Only submit items the user actually touched AND with actualQty >= 0
    const allItems = (Object.values(auditData).flat() as AuditRow[])
      .filter(item => item.touched && item.actualQty >= 0);

    if (allItems.length === 0) {
      alert('Chưa có sản phẩm nào được kiểm kê.');
      return;
    }

    setIsSaving(true);
    try {
      const rows = allItems.map(item => ({
        branch_id: userData.branchId,
        user_id: user.uid,
        audit_date: auditDate,
        product_sku: item.productSku,
        product_name: item.productName,
        qty: item.actualQty,
        unit: item.unit,
        nsx: item.nsx || null,
        hsd: item.hsd || null,
        batch_no: item.batchNo || null,
      }));

      const { error } = await supabase.from('audit_entries').insert(rows);
      if (error) throw error;

      setAuditData({});
      alert('Đã lưu phiếu kiểm kê thành công!');
    } catch (error: any) {
      console.error('Error saving audit:', error);
      alert('Lỗi khi lưu phiếu kiểm kê: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportFAST = async () => {
    if (!activeBranchId) return;
    try {
      const { data: reasonsData } = await supabase.from('transaction_reasons').select('*');
      const txnReasons = (reasonsData || []).map((r: any) => ({ transactionType: r.transaction_type, reasonName: r.reason_name, fastTransCode: r.fast_trans_code, fastAccount: r.fast_account }));

      const { data: latestAudits } = await supabase
        .from('audit_entries')
        .select('product_sku, qty, audit_date')
        .eq('branch_id', activeBranchId)
        .order('audit_date', { ascending: false });

      const currentSnapshot: Record<string, number> = {};
      const prevSnapshot: Record<string, number> = {};
      const latestDates: Record<string, string> = {};

      if (latestAudits) {
        for (const e of latestAudits) {
          if (!latestDates[e.product_sku]) {
            latestDates[e.product_sku] = e.audit_date;
            currentSnapshot[e.product_sku] = Number(e.qty);
          } else if (e.audit_date === latestDates[e.product_sku]) {
            currentSnapshot[e.product_sku] = (currentSnapshot[e.product_sku] || 0) + Number(e.qty);
          } else if (!prevSnapshot[e.product_sku]) {
            prevSnapshot[e.product_sku] = Number(e.qty);
          }
        }
      }

      const exportItems = Object.keys(currentSnapshot).map(sku => {
        const mp = products.find(p => p.sku === sku);
        return {
          productSku: sku,
          productName: mp?.name || sku,
          qtySystem: prevSnapshot[sku] || 0,
          qtyActual: currentSnapshot[sku],
          baseUom: mp?.baseUom || mp?.unit || '',
          unitPrice: mp?.basePrice || 0,
        };
      });

      // Gọi shared 11-col service
      exportAuditToFAST(exportItems, txnReasons, branchName, warehouseCode, auditDate);
    } catch (err) { console.error(err); alert('Lỗi xuất FAST'); }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Kiểm Kê Tồn Kho</h2>
          <p className="text-xs text-[#141414]/40 font-bold uppercase tracking-widest">Daily Audit • Shift End</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleExportFAST}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-all shrink-0"
          >
            <FileDown size={14} /> Xuất FAST
          </button>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
            <input
              type="date"
              value={auditDate}
              onChange={(e) => setAuditDate(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-[#141414]/5 rounded-2xl text-sm font-bold outline-none"
            />
          </div>
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={18} />
            <input
              type="text"
              placeholder="Tìm sản phẩm kiểm kê..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-3 bg-white border border-[#141414]/5 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
            />
          </div>
        </div>
      </div>

      {loadingProducts ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={40} className="animate-spin text-[#141414]/20" />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-[#141414]/40 font-bold">
          <AlertCircle size={40} className="mx-auto mb-4 opacity-30" />
          Chưa có Master Data. Hãy đồng bộ từ Google Sheets trước.
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map(cat => {
            const catProducts = products.filter(p =>
              p.category === cat && (
                p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.sku.toLowerCase().includes(searchQuery.toLowerCase())
              )
            );
            if (catProducts.length === 0) return null;
            const isExpanded = expandedCats.includes(cat);

            return (
              <div key={cat} className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden">
                <button
                  onClick={() => toggleCat(cat)}
                  className="w-full px-8 py-6 flex items-center justify-between hover:bg-[#F5F5F0]/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#141414] text-white rounded-xl flex items-center justify-center font-bold text-sm">
                      {cat.charAt(0)}
                    </div>
                    <h3 className="text-lg font-bold tracking-tight">{cat}</h3>
                    <span className="px-2 py-0.5 bg-[#F5F5F0] rounded-full text-[10px] font-bold text-[#141414]/40">
                      {catProducts.length} SP
                    </span>
                  </div>
                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                {isExpanded && (
                  <div className="px-8 pb-8 space-y-4">
                    {catProducts.map(product => {
                      const rows = auditData[product.sku] || [getDefaultRow(product)];
                      const hasShelfLife = !!product.expirationDays;
                      const hasAlertDays = !!product.warningDays && !product.expirationDays;

                      return (
                        <div key={product.sku} className="p-6 bg-[#F5F5F0] rounded-3xl space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">{product.sku}</span>
                              <p className="font-bold">{product.name}</p>
                            </div>
                            <button
                              onClick={() => addBatch(product)}
                              className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 hover:text-[#141414] transition-colors"
                            >
                              <Plus size={14} />
                              Thêm lô
                            </button>
                          </div>

                          <div className="space-y-3">
                            {rows.map((row, idx) => (
                              <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-white p-4 rounded-2xl border border-[#141414]/5">
                                {/* Qty */}
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Số lượng tồn</label>
                                  <div className="flex items-center bg-[#F5F5F0] rounded-xl p-1">
                                    <button
                                      onClick={() => updateAuditRow(product.sku, idx, { actualQty: Math.max(0, row.actualQty - 1) }, product)}
                                      className="p-1 hover:bg-white rounded-lg transition-colors"
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      value={row.actualQty}
                                      onChange={(e) => updateAuditRow(product.sku, idx, { actualQty: parseFloat(e.target.value) || 0 }, product)}
                                      className="w-full text-center font-bold text-sm bg-transparent outline-none"
                                      step="0.1"
                                    />
                                    <button
                                      onClick={() => updateAuditRow(product.sku, idx, { actualQty: row.actualQty + 1 }, product)}
                                      className="p-1 hover:bg-white rounded-lg transition-colors"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                </div>

                                {/* Date input: NSX (if shelfLife) or HSD (if alertDays only) */}
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">
                                    {hasShelfLife ? 'Ngày Sản Xuất (NSX)' : 'Hạn Sử Dụng (HSD)'}
                                  </label>
                                  <div className="relative">
                                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
                                    <input
                                      type="date"
                                      value={hasShelfLife ? (row.nsx || '') : (row.hsd || '')}
                                      onChange={(e) => updateAuditRow(
                                        product.sku, idx,
                                        hasShelfLife ? { nsx: e.target.value } : { hsd: e.target.value },
                                        product
                                      )}
                                      className="w-full pl-10 pr-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none"
                                    />
                                  </div>
                                </div>

                                {/* Auto-calculated HSD */}
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">
                                    {hasShelfLife ? `HSD (NSX + ${product.expirationDays}d)` : 'HSD'}
                                  </label>
                                  <div className={cn(
                                    "px-4 py-2 rounded-xl text-xs font-bold min-h-[36px] flex items-center",
                                    row.hsd ? "bg-[#F5F5F0] text-[#141414]/60" : "bg-[#F5F5F0] text-[#141414]/20"
                                  )}>
                                    {row.hsd || '---'}
                                  </div>
                                </div>

                                {/* Batch + Remove */}
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã Lô</label>
                                    <input
                                      type="text"
                                      placeholder="LOT-XXXX"
                                      value={row.batchNo || ''}
                                      onChange={(e) => updateAuditRow(product.sku, idx, { batchNo: e.target.value }, product)}
                                      className="w-full px-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none"
                                    />
                                  </div>
                                  {rows.length > 1 && (
                                    <button
                                      onClick={() => removeBatch(product.sku, idx)}
                                      className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors mt-6"
                                    >
                                      <X size={16} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Save Action */}
      <div className="fixed bottom-32 right-12 z-50">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-8 py-4 bg-[#141414] text-white rounded-[2rem] font-bold flex items-center gap-3 shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
        >
          {isSaving ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Send size={20} />
              Hoàn Tất Kiểm Kê
            </>
          )}
        </button>
      </div>
    </div>
  );
}
