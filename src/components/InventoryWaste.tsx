import React, { useState } from 'react';
import { Search, Plus, Trash2, AlertTriangle, Send, X, Minus } from 'lucide-react';
import { cn } from '../lib/utils';
import { InventoryProduct, WasteTransaction } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

// Mock data for products
const MOCK_PRODUCTS: InventoryProduct[] = [
  { id: 'p1', branchId: 'b1', name: 'Thịt Bò Mỹ', sku: 'BEEF01', unit: 'kg', category: 'Thịt', costPrice: 250000, minStock: 10, maxStock: 50 },
  { id: 'p2', branchId: 'b1', name: 'Sữa Tươi', sku: 'MILK01', unit: 'lít', category: 'Gia vị', costPrice: 35000, minStock: 5, maxStock: 20 },
  { id: 'p3', branchId: 'b1', name: 'Cà Chua', sku: 'VEG01', unit: 'kg', category: 'Rau củ', costPrice: 15000, minStock: 2, maxStock: 10 },
];

const REASONS = ['Hết hạn', 'Hư hỏng', 'Lỗi chế biến', 'Khác'];

export default function InventoryWaste() {
  const { user } = useAuth();
  const [wasteType, setWasteType] = useState<'HUY_BO' | 'HUY_TRA'>('HUY_BO');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const filteredProducts = MOCK_PRODUCTS.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (product: InventoryProduct) => {
    const existing = cart.find(item => item.productId === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.productId === product.id ? { ...item, qty: item.qty + 1 } : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        productName: product.name,
        qty: 1,
        unit: product.unit,
        price: product.costPrice,
        reason: REASONS[0]
      }]);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const updateCartItem = (productId: string, updates: any) => {
    setCart(cart.map(item => 
      item.productId === productId ? { ...item, ...updates } : item
    ));
  };

  const handleSave = async () => {
    if (cart.length === 0 || !user) return;
    setIsSaving(true);
    try {
      const totalCost = cart.reduce((sum, item) => sum + (item.qty * item.price), 0);
      const payload = {
        date: new Date().toISOString().split('T')[0],
        branchId: 'b1', // Mock
        userId: user.uid,
        userName: user.displayName,
        items: cart.map(item => ({ ...item, type: wasteType })),
        totalCost,
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'wasteTransactions'), payload);
      setCart([]);
      alert('Đã gửi phiếu hủy thành công!');
    } catch (error) {
      console.error('Error saving waste:', error);
      alert('Lỗi khi lưu phiếu hủy');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header & Type Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex bg-white p-1 rounded-2xl border border-[#141414]/5 w-fit">
          <button
            onClick={() => setWasteType('HUY_BO')}
            className={cn(
              "px-6 py-2 rounded-xl text-xs font-bold transition-all",
              wasteType === 'HUY_BO' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
            )}
          >
            Hủy Bỏ (Vứt đi)
          </button>
          <button
            onClick={() => setWasteType('HUY_TRA')}
            className={cn(
              "px-6 py-2 rounded-xl text-xs font-bold transition-all",
              wasteType === 'HUY_TRA' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
            )}
          >
            Hủy Trả (NCC/Bếp)
          </button>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={18} />
          <input
            type="text"
            placeholder="Tìm sản phẩm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-3 bg-white border border-[#141414]/5 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product List */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30 px-2">Danh mục sản phẩm</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <p className="font-bold text-lg mb-1">{product.name}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#141414]/40">ĐVT: {product.unit}</span>
                  {product.costPrice === 0 && (
                    <div className="flex items-center gap-1 text-orange-500">
                      <AlertTriangle size={12} />
                      <span className="text-[10px] font-bold uppercase">Thiếu giá vốn</span>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart / Selected Items */}
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 p-8 flex flex-col h-fit sticky top-32">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold tracking-tight">Giỏ hàng hủy</h3>
            <span className="px-3 py-1 bg-[#F5F5F0] rounded-full text-[10px] font-bold uppercase tracking-wider text-[#141414]/60">
              {cart.length} items
            </span>
          </div>

          <div className="flex-1 space-y-6 max-h-[400px] overflow-y-auto pr-2">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-[#F5F5F0] rounded-full flex items-center justify-center mx-auto text-[#141414]/20">
                  <Trash2 size={32} />
                </div>
                <p className="text-[#141414]/40 font-bold">Chưa có sản phẩm nào</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="flex items-start gap-4 p-4 bg-[#F5F5F0] rounded-2xl group">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{item.productName}</p>
                      <button 
                        onClick={() => removeFromCart(item.productId)}
                        className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white rounded-xl border border-[#141414]/5 p-1">
                        <button 
                          onClick={() => updateCartItem(item.productId, { qty: Math.max(1, item.qty - 1) })}
                          className="p-1 hover:bg-[#F5F5F0] rounded-lg transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <input 
                          type="number" 
                          value={item.qty}
                          onChange={(e) => updateCartItem(item.productId, { qty: parseFloat(e.target.value) || 0 })}
                          className="w-12 text-center font-bold text-sm bg-transparent outline-none"
                        />
                        <button 
                          onClick={() => updateCartItem(item.productId, { qty: item.qty + 1 })}
                          className="p-1 hover:bg-[#F5F5F0] rounded-lg transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <select 
                        value={item.reason}
                        onChange={(e) => updateCartItem(item.productId, { reason: e.target.value })}
                        className="flex-1 bg-white border border-[#141414]/5 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                      >
                        {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="mt-8 pt-8 border-t border-[#141414]/5 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-[#141414]/40 font-bold">Tổng chi phí dự kiến</span>
                <span className="text-2xl font-bold tracking-tighter">
                  {cart.reduce((sum, item) => sum + (item.qty * item.price), 0).toLocaleString()}đ
                </span>
              </div>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-xl disabled:opacity-50"
              >
                {isSaving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send size={18} />
                    Gửi phiếu hủy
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
