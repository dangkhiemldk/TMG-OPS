import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, ShoppingCart, Send, X, Minus, Loader2, FileDown, ArrowRight, Calendar, ChevronDown, ChevronUp, Lightbulb, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { MasterProduct } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { supabase } from '../lib/supabase';
import { packToBase } from '../utils/uomConverter';
import { exportPOtoFAST, generateTransactionTitle } from '../utils/fastExporter';

// ─── 4 luồng NCC (PO Routing) ─────────────────────────────────────────
type POType = 'BEP_HANG_BEP' | 'BEP_HANG_KHO' | 'PEPSICO' | 'RAU';

const PO_TYPES: { id: POType; label: string; short: string }[] = [
  { id: 'BEP_HANG_BEP',  label: 'Bếp TT – Hàng Bếp', short: 'BEP' },
  { id: 'BEP_HANG_KHO',  label: 'Bếp TT – Hàng Khô', short: 'KHO' },
  { id: 'PEPSICO',       label: 'Pepsico',             short: 'PEPSICO' },
  { id: 'RAU',           label: 'Rau',                 short: 'RAU' },
];

interface CartItem {
  productSku: string;
  productName: string;
  qtyPack: number;
  packUom: string;
  qtyBase: number;
  baseUom: string;
  unitPrice: number;
  conversionRate: number;
  packDescription: string;
}

// ─── Smart Suggestion state per SKU ────────────────────────────────────
interface SuggestState {
  open: boolean;
  currentStock: string;        // input value (base UoM)
  suggestedPack: number | null; // computed result (pack UoM)
}

export default function InventoryPO({ globalBranchId }: { globalBranchId?: string }) {
  const { user, userData } = useAuth();
  const { data: products, loading: loadingProducts } = useSupabaseRealtime<MasterProduct>('master_products');
  const [poType, setPoType] = useState<POType>('BEP_HANG_BEP');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [poDate, setPoDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [branchName, setBranchName] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [validSkus, setValidSkus] = useState<Set<string>>(new Set());
  const [expandedCats, setExpandedCats] = useState<string[]>([]);
  // Smart Suggestion
  const [maxStockMap, setMaxStockMap] = useState<Record<string, number>>({});
  const [suggestStates, setSuggestStates] = useState<Record<string, SuggestState>>({});

  const activeBranchId = (userData?.role === 'Admin' || userData?.role === 'Manager') && globalBranchId && globalBranchId !== 'all'
    ? globalBranchId
    : userData?.branchId;

  useEffect(() => {
    const fetchRoutingData = async () => {
      if (!activeBranchId) return;
      const { data: branchData } = await supabase
        .from('branches').select('name, warehouse_code').eq('id', activeBranchId).single();
      if (branchData?.name) {
        setBranchName(branchData.name);
        setWarehouseCode(branchData.warehouse_code || '');
      }

      const { data: branchProducts } = await supabase
        .from('branch_products').select('product_sku').eq('branch_id', activeBranchId);
      const allowedInBranch = new Set((branchProducts || []).map(p => p.product_sku));

      const { data: supplierProducts } = await supabase
        .from('product_suppliers').select('product_sku').eq('supplier_code', poType);
      const allowedForSupplier = new Set((supplierProducts || []).map(p => p.product_sku));

      const intersection = new Set<string>();
      allowedInBranch.forEach(sku => { if (allowedForSupplier.has(sku)) intersection.add(sku); });
      setValidSkus(intersection);

      // ─── Fetch Max Stock from branch_product_configs for Smart Suggestion ──
      const { data: configs } = await supabase
        .from('branch_product_configs')
        .select('product_sku, max_stock')
        .eq('branch_id', activeBranchId);
      
      const maxMap: Record<string, number> = {};
      if (configs) {
        for (const c of configs) {
          // If multiple suppliers, take the highest max_stock
          const current = maxMap[c.product_sku] || 0;
          const val = Number(c.max_stock) || 0;
          if (val > current) maxMap[c.product_sku] = val;
        }
      }
      setMaxStockMap(maxMap);
    };
    fetchRoutingData();
  }, [activeBranchId, poType]);

  const filteredProducts = products.filter(p =>
    validSkus.has(p.sku) &&
    (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // ─── Group products by Category Accordion ────────────────────────────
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
      const newQtyPack = existing.qtyPack + 1;
      setCart(cart.map(item =>
        item.productSku === product.sku
          ? { ...item, qtyPack: newQtyPack, qtyBase: packToBase(newQtyPack, item.conversionRate) }
          : item
      ));
    } else {
      const rate = product.conversionRate || 1;
      setCart([...cart, {
        productSku: product.sku,
        productName: product.name,
        qtyPack: 1,
        packUom: product.packUom || product.unit || '',
        qtyBase: packToBase(1, rate),
        baseUom: product.baseUom || product.unit || '',
        unitPrice: product.basePrice,
        conversionRate: rate,
        packDescription: product.packDescription || '',
      }]);
    }
  };

  const removeFromCart = (sku: string) => setCart(cart.filter(item => item.productSku !== sku));

  const updateQtyPack = (sku: string, newQty: number) => {
    setCart(cart.map(item =>
      item.productSku === sku
        ? { ...item, qtyPack: newQty, qtyBase: packToBase(newQty, item.conversionRate) }
        : item
    ));
  };

  // ─── Smart Suggestion Logic ──────────────────────────────────────────
  const toggleSuggest = (sku: string) => {
    setSuggestStates(prev => ({
      ...prev,
      [sku]: { open: !prev[sku]?.open, currentStock: '', suggestedPack: null },
    }));
  };

  const calculateSuggestion = (sku: string, currentStockStr: string, conversionRate: number) => {
    const currentStock = parseFloat(currentStockStr) || 0;
    const maxStock = maxStockMap[sku] || 0;
    
    if (maxStock <= 0) {
      setSuggestStates(prev => ({
        ...prev,
        [sku]: { ...prev[sku], currentStock: currentStockStr, suggestedPack: null },
      }));
      return;
    }

    const needBase = Math.max(0, maxStock - currentStock);
    const suggestedPack = Math.ceil(needBase / (conversionRate || 1));

    setSuggestStates(prev => ({
      ...prev,
      [sku]: { ...prev[sku], currentStock: currentStockStr, suggestedPack },
    }));
  };

  const applySuggestion = (sku: string) => {
    const state = suggestStates[sku];
    if (!state || state.suggestedPack === null || state.suggestedPack <= 0) return;
    updateQtyPack(sku, state.suggestedPack);
    // Close suggestion panel after applying
    setSuggestStates(prev => ({
      ...prev,
      [sku]: { ...prev[sku], open: false },
    }));
  };

  const handleSave = async () => {
    if (cart.length === 0 || !user || !userData) return;
    if (cart.some(item => item.qtyPack <= 0)) { alert('Số lượng phải > 0.'); return; }
    setIsSaving(true);
    try {
      const rows = cart.map(item => ({
        branch_id: activeBranchId,
        user_id: user.uid,
        po_type: poType,
        product_sku: item.productSku,
        product_name: item.productName,
        qty_pack: item.qtyPack,
        pack_uom: item.packUom,
        qty_base: item.qtyBase,
        base_uom: item.baseUom,
        unit_price: item.unitPrice,
        total_cost: item.qtyBase * item.unitPrice,
        status: 'SUBMITTED',
      }));
      const { error } = await supabase.from('po_entries').insert(rows);
      if (error) throw error;
      setCart([]);
      alert('Đã gửi đơn đặt hàng thành công!');
    } catch (error: any) {
      alert('Lỗi khi lưu đơn đặt hàng: ' + error.message);
    } finally { setIsSaving(false); }
  };

  const handleExportFAST = () => {
    if (cart.length === 0) { alert('Chưa có sản phẩm nào để xuất.'); return; }
    if (!branchName) { alert('Không xác định được chi nhánh.'); return; }
    const exportItems = cart.map(item => ({
      productSku: item.productSku, productName: item.productName,
      qtyBase: item.qtyBase, baseUom: item.baseUom,
    }));
    const nccLabel = PO_TYPES.find(t => t.id === poType)?.short || '';
    exportPOtoFAST(exportItems, branchName, warehouseCode, poDate, nccLabel);
  };

  // Auto-generated transaction title
  const autoTitle = useMemo(() => {
    if (!warehouseCode) return '';
    const nccLabel = PO_TYPES.find(t => t.id === poType)?.label || '';
    return generateTransactionTitle('PO', nccLabel, warehouseCode, poDate);
  }, [poType, warehouseCode, poDate]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white p-1 rounded-2xl border border-[#141414]/5 overflow-x-auto">
            {PO_TYPES.map(t => (
              <button key={t.id} onClick={() => setPoType(t.id)}
                className={cn("px-4 py-2 rounded-xl text-[10px] font-bold transition-all whitespace-nowrap",
                  poType === t.id ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]")}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
            <input type="date" value={poDate} onChange={e => setPoDate(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white border border-[#141414]/5 rounded-2xl text-sm font-bold outline-none" />
          </div>
          {branchName && (
            <span className="px-3 py-2 bg-blue-50 text-blue-700 rounded-xl text-[10px] font-bold uppercase tracking-widest">
              📍 {branchName}
            </span>
          )}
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
          <input type="text" placeholder="Tìm mã / tên sản phẩm đặt..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-3 bg-white border border-[#141414]/5 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* ─── Product List — Accordion by Category ─────────────────────── */}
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
                            <div className="flex items-center gap-1.5 text-[9px] text-[#141414]/35">
                              <span>{product.packUom || product.unit || '---'}</span>
                              {product.conversionRate > 1 && (
                                <><ArrowRight size={8} /><span>{product.conversionRate} {product.baseUom || product.unit}</span></>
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

        {/* ─── Cart + Smart Suggestion ──────────────────────────────────── */}
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 p-8 flex flex-col h-fit sticky top-32">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold tracking-tight">Đơn Đặt Hàng</h3>
              <p className="text-[10px] font-bold text-[#141414]/30 uppercase tracking-widest mt-0.5">
                {PO_TYPES.find(t => t.id === poType)?.label}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#F5F5F0] rounded-full text-[10px] font-bold uppercase tracking-wider text-[#141414]/60">
                {cart.length} items
              </span>
              {cart.length > 0 && (
                <button onClick={handleExportFAST}
                  className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider hover:bg-emerald-100 transition-colors">
                  <FileDown size={12} /> Xuất FAST
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-[#F5F5F0] rounded-full flex items-center justify-center mx-auto text-[#141414]/20">
                  <ShoppingCart size={32} />
                </div>
                <p className="text-[#141414]/40 font-bold">Chưa có sản phẩm nào</p>
                <p className="text-[10px] text-[#141414]/20 font-bold">Chọn NCC bên trên, sau đó thêm SP</p>
              </div>
            ) : (
              cart.map(item => {
                const suggest = suggestStates[item.productSku];
                const hasMaxStock = (maxStockMap[item.productSku] || 0) > 0;

                return (
                  <div key={item.productSku} className="p-4 bg-[#F5F5F0] rounded-2xl group">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-bold text-sm">{item.productName}</p>
                        <p className="text-[10px] text-[#141414]/30 font-bold">{item.productSku}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        {/* Smart Suggest Button */}
                        {hasMaxStock && (
                          <button onClick={() => toggleSuggest(item.productSku)}
                            title="Trợ lý gợi ý đặt hàng"
                            className={cn("p-1.5 rounded-lg transition-all",
                              suggest?.open
                                ? "bg-amber-100 text-amber-700"
                                : "text-[#141414]/20 hover:bg-amber-50 hover:text-amber-600")}>
                            <Lightbulb size={14} />
                          </button>
                        )}
                        <button onClick={() => removeFromCart(item.productSku)}
                          className="p-1.5 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <X size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Quantity input */}
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex items-center bg-white rounded-xl border border-[#141414]/5 p-1">
                        <button onClick={() => updateQtyPack(item.productSku, Math.max(0.5, item.qtyPack - 1))} className="p-1 hover:bg-[#F5F5F0] rounded-lg"><Minus size={14} /></button>
                        <input type="number" value={item.qtyPack}
                          onChange={e => updateQtyPack(item.productSku, parseFloat(e.target.value) || 0)}
                          className="w-16 text-center font-bold text-sm bg-transparent outline-none" step="0.5" />
                        <button onClick={() => updateQtyPack(item.productSku, item.qtyPack + 1)} className="p-1 hover:bg-[#F5F5F0] rounded-lg"><Plus size={14} /></button>
                      </div>
                      <span className="text-xs font-bold text-[#141414]/40 uppercase">{item.packUom}</span>
                    </div>

                    {/* Pack description + FAST calc */}
                    <div className="mt-2 text-[10px]">
                      {item.packDescription && (
                        <p className="text-amber-600 font-bold mb-1.5 flex items-center gap-1">
                          <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                          Quy cách: {item.packDescription}
                        </p>
                      )}
                      <div className="p-2 bg-blue-50/80 border border-blue-100 rounded-lg">
                        <span className="text-blue-700 font-bold tracking-tight">
                          Số lượng thực tế nhập lên FAST: {item.qtyBase} {item.baseUom}
                        </span>
                      </div>
                    </div>

                    {/* ─── Smart Suggestion Panel ─────────────────────────── */}
                    {suggest?.open && (
                      <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="flex items-center gap-2">
                          <Lightbulb size={12} className="text-amber-600" />
                          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest">Trợ lý đặt hàng</span>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-amber-700">
                            Nhập tồn hiện tại ({item.baseUom}):
                          </label>
                          <input
                            type="number"
                            value={suggest.currentStock}
                            onChange={e => calculateSuggestion(item.productSku, e.target.value, item.conversionRate)}
                            placeholder={`VD: 50 ${item.baseUom}`}
                            className="w-full px-3 py-2 bg-white border border-amber-200 rounded-lg text-xs font-bold outline-none focus:border-amber-400 transition-colors"
                            step="0.1"
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-amber-600 font-medium">
                            Định mức tối đa: <strong>{maxStockMap[item.productSku] || 0} {item.baseUom}</strong>
                          </span>
                        </div>

                        {suggest.suggestedPack !== null && (
                          <div className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <div className="text-xs">
                              <span className="text-emerald-800 font-bold">
                                💡 Gợi ý đặt: <strong className="text-lg">{suggest.suggestedPack}</strong> {item.packUom}
                              </span>
                              <p className="text-[9px] text-emerald-600 mt-0.5">
                                = {suggest.suggestedPack * item.conversionRate} {item.baseUom} (làm tròn lên)
                              </p>
                            </div>
                            <button onClick={() => applySuggestion(item.productSku)}
                              className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-700 transition-colors shadow-sm">
                              <CheckCircle2 size={12} /> Áp dụng
                            </button>
                          </div>
                        )}

                        {suggest.suggestedPack !== null && suggest.suggestedPack <= 0 && (
                          <p className="text-[10px] text-emerald-700 font-bold">✅ Tồn đã đủ hoặc vượt định mức — không cần đặt thêm.</p>
                        )}

                        {!hasMaxStock && (
                          <p className="text-[10px] text-red-500 font-bold">⚠ Chưa thiết lập Max Stock cho SKU này tại chi nhánh. Liên hệ Admin.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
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
                    : <><Send size={16} /> Gửi PO</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
