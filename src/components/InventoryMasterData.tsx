import React, { useState, useEffect } from 'react';
import { RefreshCw, Database, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MasterProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  base_price: number;
  warning_days: number | null;
  min_stock: number;
  max_stock: number;
  expiration_days: number | null;
}

export default function InventoryMasterData() {
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{success: boolean, msg: string} | null>(null);
  const [appsScriptUrl, setAppsScriptUrl] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Lấy Apps Script URL từ biến bộ nhớ cục bộ nếu có
  useEffect(() => {
    const savedUrl = localStorage.getItem('tmg_apps_script_url');
    if (savedUrl) setAppsScriptUrl(savedUrl);
    fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('master_products')
      .select('*')
      .order('sku');
    
    if (!error && data) {
      setProducts(data);
    }
    setLoading(false);
  };

  const handleSync = async () => {
    if (!appsScriptUrl) {
      setSyncResult({ success: false, msg: 'Vui lòng cung cấp link (Web App URL) Google Apps Script.' });
      return;
    }

    localStorage.setItem('tmg_apps_script_url', appsScriptUrl);
    setSyncing(true);
    setSyncResult(null);

    try {
      // 1. Fetch data from Apps Script
      const response = await fetch(appsScriptUrl);
      const json = await response.json();

      if (!json.success || !json.data) {
        throw new Error('Dữ liệu trả về từ Google Sheets không hợp lệ.');
      }

      const sheetData = json.data;
      if (sheetData.length === 0) {
        throw new Error('Không tìm thấy dữ liệu trên Google Sheets.');
      }

      // 2. Định dạng lại dữ liệu để đưa vào Supabase master_products (bỏ qua id vì nó sinh tự động/có sẵn)
      // Sử dụng cú pháp Upsert để cập nhật hoặc thêm mới dựa vào cột UNIQUE `sku`
      const { error } = await supabase
        .from('master_products')
        .upsert(sheetData, { onConflict: 'sku' });

      if (error) {
        throw error;
      }

      setSyncResult({ success: true, msg: `Đồng bộ thành công ${sheetData.length} sản phẩm.` });
      // Reload the state
      await fetchMasterData();

    } catch (err: any) {
      console.error(err);
      setSyncResult({ success: false, msg: 'Lỗi đồng bộ: ' + (err.message || String(err)) });
    } finally {
      setSyncing(false);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-[#141414]/5">
        <h2 className="text-2xl font-black mb-6">Đồng bộ Master Data (Từ Google Sheets)</h2>
        
        <div className="flex flex-col gap-4">
          <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100">
            <h3 className="font-bold text-sm text-blue-900 mb-2 flex items-center gap-2">
              <Database size={16} /> Cấu hình API Nguồn
            </h3>
            <p className="text-xs text-blue-800/60 mb-4 leading-relaxed">
              Dán đường dẫn Web App URL của Google Apps Script vào hộp dưới đây. 
              Nếu bạn chưa có API, hãy xem file hướng dẫn <code>scripts/GoogleAppsScript.js</code> và tạo 1 Endpoint Web App từ file Google Sheets của bạn.
            </p>
            <div className="flex gap-4">
              <input 
                type="text" 
                value={appsScriptUrl}
                onChange={(e) => setAppsScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 bg-white px-6 py-4 rounded-2xl border border-blue-200 outline-none focus:border-blue-500 transition-all font-mono text-xs"
              />
              <button 
                onClick={handleSync}
                disabled={syncing || !appsScriptUrl}
                className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                {syncing ? <RefreshCw size={20} className="animate-spin" /> : <RefreshCw size={20} />}
                Bắt đầu đồng bộ
              </button>
            </div>
          </div>

          {syncResult && (
            <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
              syncResult.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              {syncResult.success ? <CheckCircle2 size={20} className="mt-0.5 shrink-0" /> : <AlertCircle size={20} className="mt-0.5 shrink-0" />}
              <span className="text-sm font-medium">{syncResult.msg}</span>
            </div>
          )}
        </div>
      </div>

      {/* Product List */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-[#141414]/5">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-black">Danh mục Master Data</h2>
            <span className="px-3 py-1 bg-[#141414]/5 rounded-lg text-xs font-bold text-[#141414]/40">
              {products.length} MẶT HÀNG
            </span>
          </div>
          
          <div className="relative w-64">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/30" />
            <input 
              type="text" 
              placeholder="Tìm kiếm SP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-[#F5F5F0] rounded-2xl text-sm outline-none focus:ring-2 focus:ring-[#141414]/10 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#141414]/5">
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Mã SP</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Tên SP</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Loại</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">ĐVT</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Giá COG</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 text-right">Tồn Nhỏ/Lớn Nhất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#141414]/40">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 opacity-50" />
                    Đang tải danh mục...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#141414]/40 font-medium">
                    Không có sản phẩm nào. Hãy thử đồng bộ từ biểu mẫu ở trên.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F5F5F0]/50 transition-colors">
                    <td className="py-4 px-4 font-mono text-xs font-bold text-blue-600">{p.sku}</td>
                    <td className="py-4 px-4 font-bold">{p.name || '-'}</td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-[#141414]/5 rounded-md text-[10px] font-bold">
                        {p.category || '-'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-[#141414]/60">{p.unit || '-'}</td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-rose-600 font-bold">
                      {p.base_price ? p.base_price.toLocaleString() + 'đ' : '-'}
                    </td>
                    <td className="py-4 px-4 text-right text-xs">
                      {p.min_stock} / {p.max_stock}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
