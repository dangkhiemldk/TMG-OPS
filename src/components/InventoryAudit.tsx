import React, { useState } from 'react';
import { Search, Plus, Minus, ChevronDown, ChevronUp, Calendar, Send, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { InventoryProduct } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { addDays, format } from 'date-fns';

const MOCK_PRODUCTS: InventoryProduct[] = [
  { id: 'p1', branchId: 'b1', name: 'Thịt Bò Mỹ', sku: 'BEEF01', unit: 'kg', category: 'Thịt', costPrice: 250000, minStock: 10, maxStock: 50, shelfLifeDays: 3 },
  { id: 'p2', branchId: 'b1', name: 'Sữa Tươi', sku: 'MILK01', unit: 'lít', category: 'Gia vị', costPrice: 35000, minStock: 5, maxStock: 20, shelfLifeDays: 7 },
  { id: 'p3', branchId: 'b1', name: 'Cà Chua', sku: 'VEG01', unit: 'kg', category: 'Rau củ', costPrice: 15000, minStock: 2, maxStock: 10, shelfLifeDays: 5 },
  { id: 'p4', branchId: 'b1', name: 'Muối', sku: 'SALT01', unit: 'kg', category: 'Gia vị', costPrice: 5000, minStock: 1, maxStock: 5 },
];

const CATEGORIES = ['Thịt', 'Rau củ', 'Gia vị', 'Đồ khô'];

interface AuditRow {
  productId: string;
  productName: string;
  actualQty: number;
  unit: string;
  nsx?: string;
  hsd?: string;
  batchNo?: string;
}

export default function InventoryAudit() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>(CATEGORIES);
  const [auditData, setAuditData] = useState<Record<string, AuditRow[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const updateAuditRow = (productId: string, index: number, updates: Partial<AuditRow>) => {
    setAuditData(prev => {
      const rows = prev[productId] || [{ productId, productName: MOCK_PRODUCTS.find(p => p.id === productId)?.name || '', actualQty: 0, unit: MOCK_PRODUCTS.find(p => p.id === productId)?.unit || '' }];
      const newRows = [...rows];
      newRows[index] = { ...newRows[index], ...updates };

      // Shelf life logic
      const product = MOCK_PRODUCTS.find(p => p.id === productId);
      if (updates.nsx && product?.shelfLifeDays) {
        const hsd = addDays(new Date(updates.nsx), product.shelfLifeDays);
        newRows[index].hsd = format(hsd, 'yyyy-MM-dd');
      }

      return { ...prev, [productId]: newRows };
    });
  };

  const addBatch = (productId: string) => {
    setAuditData(prev => {
      const rows = prev[productId] || [{ productId, productName: MOCK_PRODUCTS.find(p => p.id === productId)?.name || '', actualQty: 0, unit: MOCK_PRODUCTS.find(p => p.id === productId)?.unit || '' }];
      return { 
        ...prev, 
        [productId]: [...rows, { productId, productName: rows[0].productName, actualQty: 0, unit: rows[0].unit }] 
      };
    });
  };

  const removeBatch = (productId: string, index: number) => {
    setAuditData(prev => {
      const rows = prev[productId];
      if (!rows || rows.length <= 1) return prev;
      const newRows = rows.filter((_, i) => i !== index);
      return { ...prev, [productId]: newRows };
    });
  };

  const handleSave = async () => {
    if (!user) return;
    const allItems = (Object.values(auditData).flat() as AuditRow[]).filter(item => item.actualQty >= 0);
    if (allItems.length === 0) return;

    setIsSaving(true);
    try {
      const payload = {
        date: new Date().toISOString().split('T')[0],
        branchId: 'b1',
        userId: user.uid,
        userName: user.displayName,
        items: allItems,
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'auditTransactions'), payload);
      setAuditData({});
      alert('Đã lưu phiếu kiểm kê thành công!');
    } catch (error) {
      console.error('Error saving audit:', error);
      alert('Lỗi khi lưu phiếu kiểm kê');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Kiểm Kê Tồn Kho</h2>
          <p className="text-xs text-[#141414]/40 font-bold uppercase tracking-widest">Daily Audit • Shift End</p>
        </div>
        <div className="relative flex-1 max-w-md">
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

      <div className="space-y-4">
        {CATEGORIES.map(cat => {
          const products = MOCK_PRODUCTS.filter(p => p.category === cat && (p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase())));
          if (products.length === 0) return null;
          const isExpanded = expandedCats.includes(cat);

          return (
            <div key={cat} className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden">
              <button 
                onClick={() => toggleCat(cat)}
                className="w-full px-8 py-6 flex items-center justify-between hover:bg-[#F5F5F0]/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-[#141414] text-white rounded-xl flex items-center justify-center font-bold">
                    {cat[0]}
                  </div>
                  <h3 className="text-lg font-bold tracking-tight">{cat}</h3>
                  <span className="px-2 py-0.5 bg-[#F5F5F0] rounded-full text-[10px] font-bold text-[#141414]/40">
                    {products.length} SP
                  </span>
                </div>
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {isExpanded && (
                <div className="px-8 pb-8 space-y-4">
                  {products.map(product => {
                    const rows = auditData[product.id] || [{ productId: product.id, productName: product.name, actualQty: 0, unit: product.unit }];
                    
                    return (
                      <div key={product.id} className="p-6 bg-[#F5F5F0] rounded-3xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">{product.sku}</span>
                            <p className="font-bold">{product.name}</p>
                          </div>
                          <button 
                            onClick={() => addBatch(product.id)}
                            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 hover:text-[#141414] transition-colors"
                          >
                            <Plus size={14} />
                            Thêm lô (Multi-batch)
                          </button>
                        </div>

                        <div className="space-y-3">
                          {rows.map((row, idx) => (
                            <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-white p-4 rounded-2xl border border-[#141414]/5">
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Số lượng tồn</label>
                                <div className="flex items-center bg-[#F5F5F0] rounded-xl p-1">
                                  <button 
                                    onClick={() => updateAuditRow(product.id, idx, { actualQty: Math.max(0, row.actualQty - 1) })}
                                    className="p-1 hover:bg-white rounded-lg transition-colors"
                                  >
                                    <Minus size={14} />
                                  </button>
                                  <input 
                                    type="number" 
                                    value={row.actualQty}
                                    onChange={(e) => updateAuditRow(product.id, idx, { actualQty: parseFloat(e.target.value) || 0 })}
                                    className="w-full text-center font-bold text-sm bg-transparent outline-none"
                                  />
                                  <button 
                                    onClick={() => updateAuditRow(product.id, idx, { actualQty: row.actualQty + 1 })}
                                    className="p-1 hover:bg-white rounded-lg transition-colors"
                                  >
                                    <Plus size={14} />
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">
                                  {product.shelfLifeDays ? 'Ngày Sản Xuất (NSX)' : 'Hạn Sử Dụng (HSD)'}
                                </label>
                                <div className="relative">
                                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
                                  <input 
                                    type="date" 
                                    value={product.shelfLifeDays ? row.nsx : row.hsd}
                                    onChange={(e) => updateAuditRow(product.id, idx, product.shelfLifeDays ? { nsx: e.target.value } : { hsd: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none"
                                  />
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Hạn Sử Dụng (Tự tính)</label>
                                <div className="px-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold text-[#141414]/40 min-h-[36px] flex items-center">
                                  {row.hsd || '---'}
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex-1 space-y-2">
                                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã Lô (Batch No)</label>
                                  <input 
                                    type="text" 
                                    placeholder="LOT-XXXX"
                                    value={row.batchNo || ''}
                                    onChange={(e) => updateAuditRow(product.id, idx, { batchNo: e.target.value })}
                                    className="w-full px-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none"
                                  />
                                </div>
                                {rows.length > 1 && (
                                  <button 
                                    onClick={() => removeBatch(product.id, idx)}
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

function X({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
    </svg>
  );
}
