import React, { useState } from 'react';
import { Search, Plus, Download, Send, X, Minus, Loader2, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import { MasterProduct } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { supabase } from '../lib/supabase';

interface CartItem {
  productSku: string;
  productName: string;
  qty: number;
  unit: string;
  unitPrice: number;
}

export default function InventoryImport() {
  const { user, userData } = useAuth();
  const { data: products, loading: loadingProducts } = useSupabaseRealtime<MasterProduct>('master_products');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        unitPrice: product.basePrice
      }]);
    }
  };

  const removeFromCart = (sku: string) => {
    setCart(cart.filter(item => item.productSku !== sku));
  };

  const updateCartItem = (sku: string, updates: Partial<CartItem>) => {
    setCart(cart.map(item =>
      item.productSku === sku ? { ...item, ...updates } : item
    ));
  };

  const handleSave = async () => {
    if (cart.length === 0 || !user || !userData) return;

    const invalidItems = cart.filter(item => item.qty <= 0);
    if (invalidItems.length > 0) {
      alert('Số lượng phải > 0 cho tất cả sản phẩm.');
      return;
    }

    setIsSaving(true);
    try {
      // Append-only: each item becomes a separate row
      const rows = cart.map(item => ({
        branch_id: userData.branchId,
        user_id: user.uid,
        product_sku: item.productSku,
        product_name: item.productName,
        qty: item.qty,
        unit_price: item.unitPrice,
        total_cost: item.qty * item.unitPrice,
      }));

      const { error } = await supabase.from('import_entries').insert(rows);
      if (error) throw error;

      setCart([]);
      alert('Đã lưu phiếu nhập kho thành công!');
    } catch (error: any) {
      console.error('Error saving import:', error);
      alert('Lỗi khi lưu phiếu nhập: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <h2 className="text-2xl font-bold tracking-tight">Nhập Kho Thực Nhận</h2>
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={18} />
          <input
            type="text"
            placeholder="Tìm mã / tên sản phẩm nhập..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-3 bg-white border border-[#141414]/5 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30 px-2">
            Danh mục sản phẩm ({products.length})
          </h3>
          {loadingProducts ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={32} className="animate-spin text-[#141414]/20" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-[#141414]/40 font-bold">
              {products.length === 0
                ? 'Chưa có Master Data. Hãy đồng bộ từ Google Sheets trước.'
                : 'Không tìm thấy sản phẩm'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="bg-white p-4 rounded-3xl border border-[#141414]/5 hover:border-[#141414]/20 hover:shadow-xl transition-all text-left group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">{product.sku}</span>
                    <Plus size={16} className="text-[#141414]/20 group-hover:text-[#141414] transition-colors" />
                  </div>
                  <p className="font-bold text-sm mb-1">{product.name}</p>
                  <span className="text-xs text-[#141414]/40">ĐVT: {product.unit}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-[3rem] border border-[#141414]/5 p-8 flex flex-col h-fit sticky top-32">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold tracking-tight">Phiếu nhập tạm</h3>
            <span className="px-3 py-1 bg-[#F5F5F0] rounded-full text-[10px] font-bold uppercase tracking-wider text-[#141414]/60">
              {cart.length} items
            </span>
          </div>

          <div className="flex-1 space-y-6 max-h-[400px] overflow-y-auto pr-2">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-[#F5F5F0] rounded-full flex items-center justify-center mx-auto text-[#141414]/20">
                  <Download size={32} />
                </div>
                <p className="text-[#141414]/40 font-bold">Chưa có sản phẩm nào</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.productSku} className="flex items-start gap-4 p-4 bg-[#F5F5F0] rounded-2xl group">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{item.productName}</p>
                      <button
                        onClick={() => removeFromCart(item.productSku)}
                        className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white rounded-xl border border-[#141414]/5 p-1">
                        <button
                          onClick={() => updateCartItem(item.productSku, { qty: Math.max(0.1, item.qty - 1) })}
                          className="p-1 hover:bg-[#F5F5F0] rounded-lg transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateCartItem(item.productSku, { qty: parseFloat(e.target.value) || 0 })}
                          className="w-20 text-center font-bold text-sm bg-transparent outline-none"
                          step="0.1"
                        />
                        <button
                          onClick={() => updateCartItem(item.productSku, { qty: item.qty + 1 })}
                          className="p-1 hover:bg-[#F5F5F0] rounded-lg transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest">{item.unit}</span>
                    </div>

                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="mt-8 pt-8 border-t border-[#141414]/5 space-y-6">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-xl disabled:opacity-50"
              >
                {isSaving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Download size={18} />
                    Lưu Phiếu Nhập
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
