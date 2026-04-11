import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Trash2, AlertTriangle, Send, X, Minus, Loader2, FileDown, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { MasterProduct } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { supabase } from '../lib/supabase';
import { exportWasteToFAST, generateTransactionTitle } from '../utils/fastExporter';

const REASONS = [
  'Hỏng do bảo quản',
  'Hết hạn sử dụng',
  'Sai định lượng',
  'Khách phàn nàn',
  'Hàng thừa cuối ngày',
  'Khác'
];

interface CartItem {
  productSku: string;
  productName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  reason: string;
  missingPrice: boolean;
}

export default function InventoryWaste({ globalBranchId }: { globalBranchId?: string }) {
  const { user, userData } = useAuth();
  const { data: products, loading: loadingProducts } = useSupabaseRealtime<MasterProduct>('master_products');
  const [wasteType, setWasteType] = useState<'HUY_BO' | 'HUY_TRA'>('HUY_BO');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [docDate, setDocDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [branchName, setBranchName] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>([]);

  const activeBranchId = (userData?.role === 'Admin' || userData?.role === 'Manager') && globalBranchId && globalBranchId !== 'all'
    ? globalBranchId
    : userData?.branchId;

  // Fetch branch info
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

  // Auto-generated transaction title
  const autoTitle = useMemo(() => {
    if (!warehouseCode) return '';
    const typeLabel = wasteType === 'HUY_BO' ? 'HỦY BỎ' : 'HỦY TRẢ NCC';
    return generateTransactionTitle('WASTE', typeLabel, warehouseCode, docDate);
  }, [wasteType, warehouseCode, docDate]);

  // Category grouping
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categoryGroups = useMemo(() => {
    const groups: Record<string, MasterProduct[]> = {};
    for (const p of filteredProducts) {
      const cat = p.category || 'Chưa phân loại';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredProducts]);

  useEffect(() => {
    if (categoryGroups.length > 0 && expandedCats.length === 0) {
      setExpandedCats(categoryGroups.map(([cat]) => cat));
    }
  }, [categoryGroups.length]);

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const addToCart = (product: MasterProduct) => {
    const existing = cart.find(item => item.productSku === product.sku);
    if (existing) {
      setCart(cart.map(item =>
        item.productSku === product.sku ? { ...item, qty: item.qty + 1 } : item
      ));
    } else {
      setCart([...cart, {
        productSku: product.sku,
        productName: product.name,
        qty: 1,
        unit: product.unit,
        unitPrice: product.basePrice,
        reason: REASONS[0],
        missingPrice: product.basePrice === 0
      }]);
    }
  };

  const removeFromCart = (sku: string) => setCart(cart.filter(item => item.productSku !== sku));

  const updateCartItem = (sku: string, updates: Partial<CartItem>) => {
    setCart(cart.map(item => item.productSku === sku ? { ...item, ...updates } : item));
  };

  const handleSave = async () => {
    if (cart.length === 0 || !user || !userData) return;
    if (cart.some(item => item.qty <= 0)) { alert('Số lượng phải > 0.'); return; }
    setIsSaving(true);
    try {
      const rows = cart.map(item => ({
        branch_id: activeBranchId,
        user_id: user.uid,
        product_sku: item.productSku,
        product_name: item.productName,
        waste_type: wasteType,
        reason: item.reason,
        qty: item.qty,
        unit_price: item.unitPrice,
        total_cost: item.qty * item.unitPrice,
        missing_price: item.missingPrice,
      }));
      const { error } = await supabase.from('waste_entries').insert(rows);
      if (error) throw error;
      setCart([]);
      alert('Đã gửi phiếu hủy thành công!');
    } catch (error: any) {
      alert('Lỗi khi lưu phiếu hủy: ' + error.message);
    } finally { setIsSaving(false); }
  };

  const handleExportFAST = async () => {
    if (cart.length === 0) { alert('Chưa có SP nào để xuất.'); return; }
    try {
      const { data: bomData } = await supabase.from('bom_mapping').select('*');
      const { data: reasonsData } = await supabase.from('transaction_reasons').select('*');
      const bomMappings = (bomData || []).map((b: any) => ({
        finishedSku: b.finished_sku, finishedName: b.finished_name,
        materialSku: b.material_sku, materialName: b.material_name,
        qtyPerUnit: Number(b.qty_per_unit), materialUom: b.material_uom
      }));
      const txnReasons = (reasonsData || []).map((r: any) => ({
        transactionType: r.transaction_type, reasonName: r.reason_name,
        fastTransCode: r.fast_trans_code, fastAccount: r.fast_account
      }));
      const exportItems = cart.map(item => ({
        productSku: item.productSku, productName: item.productName,
        qty: item.qty, unitPrice: item.unitPrice,
        totalCost: item.qty * item.unitPrice,
        reason: item.reason, wasteType: wasteType
      }));
      const masterSimple = products.map(p => ({ sku: p.sku, baseUom: p.baseUom || p.unit || '', basePrice: p.basePrice }));
      // Gọi shared service với warehouseCode + docDate
      exportWasteToFAST(exportItems, bomMappings, txnReasons, branchName, warehouseCode, docDate, masterSimple);
    } catch (err) { console.error(err); alert('Lỗi xuất FAST'); }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white p-1 rounded-2xl border border-[#141414]/5 w-fit">
            <button onClick={() => setWasteType('HUY_BO')}
              className={cn("px-5 py-2 rounded-xl text-[10px] font-bold transition-all",
                wasteType === 'HUY_BO' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]")}>
              Hủy Bỏ (Vứt đi)
            </button>
            <button onClick={() => setWasteType('HUY_TRA')}
              className={cn("px-5 py-2 rounded-xl text-[10px] font-bold transition-all",
                wasteType === 'HUY_TRA' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]")}>
              Hủy Trả (NCC/Bếp)
            </button>
          </div>

          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
            <input type="date" value={docDate} onChange={e => setDocDate(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white border border-[#141414]/5 rounded-2xl text-sm font-bold outline-none" />
          </div>

          {branchName && (
            <span className="px-3 py-2 bg-blue-50 text-blue-700 rounded-xl text-[10px] font-bold uppercase tracking-widest">
              📍 {branchName}
            </span>
          )}

          <button onClick={handleExportFAST}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-all shrink-0 ml-auto">
            <FileDown size={14} /> Xuất FAST
          </button>
        </div>

        {/* Auto-generated title */}
        {autoTitle && (
          <div className="px-4 py-3 bg-gradient-to-r from-violet-50 to-fuchsia-50 border border-violet-200 rounded-2xl">
            <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-0.5">Tên chứng từ (tự sinh)</p>
            <p className="font-bold text-sm text-violet-800">{autoTitle}</p>
          </div>
        )}

        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={18} />
          <input type="text" placeholder="Tìm mã / tên sản phẩm..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-3 bg-white border border-[#141414]/5 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product List — Category Accordion */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30 px-2">
            Danh mục sản phẩm ({filteredProducts.length})
          </h3>
          {loadingProducts ? (
            <div className="flex items-center justify-center py-16"><Loader2 size={32} className="animate-spin text-[#141414]/20" /></div>
          ) : categoryGroups.length === 0 ? (
            <div className="text-center py-12 text-[#141414]/40 font-bold">
              {products.length === 0 ? 'Chưa có Master Data.' : 'Không tìm thấy sản phẩm'}
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
              {categoryGroups.map(([cat, catProducts]) => {
                const isExpanded = expandedCats.includes(cat);
                return (
                  <div key={cat} className="bg-white rounded-2xl border border-[#141414]/5 overflow-hidden">
                    <button onClick={() => toggleCat(cat)}
                      className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-[#F5F5F0]/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 bg-[#141414] text-white rounded-lg flex items-center justify-center font-bold text-[10px]">
                          {cat.charAt(0)}
                        </div>
                        <span className="font-bold text-sm">{cat}</span>
                        <span className="px-2 py-0.5 bg-[#F5F5F0] rounded-full text-[10px] font-bold text-[#141414]/40">{catProducts.length}</span>
                      </div>
                      {isExpanded ? <ChevronUp size={16} className="text-[#141414]/30" /> : <ChevronDown size={16} className="text-[#141414]/30" />}
                    </button>
                    {isExpanded && (
                      <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {catProducts.map(product => (
                          <button key={product.id} onClick={() => addToCart(product)}
                            className="bg-[#F5F5F0] p-3 rounded-xl border border-transparent hover:border-[#141414]/10 hover:shadow-md transition-all text-left group">
                            <div className="flex justify-between items-start mb-0.5">
                              <span className="text-[9px] font-bold uppercase tracking-widest text-[#141414]/30">{product.sku}</span>
                              <Plus size={14} className="text-[#141414]/15 group-hover:text-[#141414] transition-colors" />
                            </div>
                            <p className="font-bold text-xs mb-0.5">{product.name}</p>
                            <div className="flex items-center justify-between text-[9px]">
                              <span className="text-[#141414]/35">ĐVT: {product.unit}</span>
                              {product.basePrice === 0 && (
                                <span className="text-orange-500 flex items-center gap-0.5 font-bold">
                                  <AlertTriangle size={9} /> Thiếu giá
                                </span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart */}
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 p-8 flex flex-col h-fit sticky top-32">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold tracking-tight">Giỏ hàng hủy</h3>
            <span className="px-3 py-1 bg-[#F5F5F0] rounded-full text-[10px] font-bold uppercase tracking-wider text-[#141414]/60">
              {cart.length} items
            </span>
          </div>

          <div className="flex-1 space-y-4 max-h-[400px] overflow-y-auto pr-2">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-[#F5F5F0] rounded-full flex items-center justify-center mx-auto text-[#141414]/20">
                  <Trash2 size={32} />
                </div>
                <p className="text-[#141414]/40 font-bold">Chưa có sản phẩm nào</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.productSku} className="p-4 bg-[#F5F5F0] rounded-2xl group">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-bold text-sm">{item.productName}</p>
                      {item.missingPrice && (
                        <p className="text-[10px] text-orange-500 font-bold flex items-center gap-1 mt-0.5">
                          <AlertTriangle size={10} /> Giá vốn = 0
                        </p>
                      )}
                    </div>
                    <button onClick={() => removeFromCart(item.productSku)}
                      className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      <X size={16} />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-white rounded-xl border border-[#141414]/5 p-1">
                      <button onClick={() => updateCartItem(item.productSku, { qty: Math.max(0.1, item.qty - 1) })}
                        className="p-1 hover:bg-[#F5F5F0] rounded-lg"><Minus size={14} /></button>
                      <input type="number" value={item.qty}
                        onChange={e => updateCartItem(item.productSku, { qty: parseFloat(e.target.value) || 0 })}
                        className="w-16 text-center font-bold text-sm bg-transparent outline-none" step="0.1" />
                      <button onClick={() => updateCartItem(item.productSku, { qty: item.qty + 1 })}
                        className="p-1 hover:bg-[#F5F5F0] rounded-lg"><Plus size={14} /></button>
                    </div>
                    <select value={item.reason} onChange={e => updateCartItem(item.productSku, { reason: e.target.value })}
                      className="flex-1 bg-white border border-[#141414]/5 rounded-xl px-3 py-2 text-xs font-bold outline-none">
                      {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="mt-6 pt-6 border-t border-[#141414]/5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button onClick={handleExportFAST}
                  className="py-3.5 bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all text-sm">
                  <FileDown size={16} /> Xuất FAST
                </button>
                <button onClick={handleSave} disabled={isSaving}
                  className="py-3.5 bg-[#141414] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-xl disabled:opacity-50 text-sm">
                  {isSaving
                    ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <><Send size={16} /> Gửi phiếu hủy</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
