import React from 'react';
import { AlertCircle, Clock, ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

export default function InventoryStatus() {
  const stats = [
    { id: 'expired', label: 'Đã hết hạn', count: 3, color: 'text-red-500', bg: 'bg-red-50', icon: AlertCircle },
    { id: 'near-expired', label: 'Sắp hết hạn', count: 8, color: 'text-orange-500', bg: 'bg-orange-50', icon: Clock },
    { id: 'low-stock', label: 'Thiếu hàng (Min)', count: 5, color: 'text-blue-500', bg: 'bg-blue-50', icon: ArrowDown },
    { id: 'over-stock', label: 'Dư hàng (Max)', count: 2, color: 'text-green-500', bg: 'bg-green-50', icon: ArrowUp },
  ];

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.id} className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm hover:shadow-xl transition-all group">
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", stat.bg, stat.color)}>
              <stat.icon size={28} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30 mb-1">{stat.label}</p>
            <div className="flex items-end justify-between">
              <h3 className="text-4xl font-bold tracking-tighter">{stat.count}</h3>
              <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest">Sản phẩm</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight px-2">Chi tiết cảnh báo</h3>
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#141414]/5">
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Sản phẩm</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Trạng thái</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tồn thực tế</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Hạn sử dụng</th>
                <th className="px-8 py-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {[
                { name: 'Thịt Bò Mỹ', sku: 'BEEF01', status: 'Sắp hết hạn', qty: '12.5 kg', hsd: '12/04/2026', type: 'near-expired' },
                { name: 'Sữa Tươi', sku: 'MILK01', status: 'Đã hết hạn', qty: '2.0 lít', hsd: '08/04/2026', type: 'expired' },
                { name: 'Cà Chua', sku: 'VEG01', status: 'Thiếu hàng', qty: '0.5 kg', hsd: '15/04/2026', type: 'low-stock' },
              ].map((item, idx) => (
                <tr key={idx} className="hover:bg-[#F5F5F0]/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="font-bold">{item.name}</span>
                      <span className="text-[10px] font-bold text-[#141414]/30 uppercase tracking-widest">{item.sku}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      item.type === 'expired' ? "bg-red-50 text-red-500" :
                      item.type === 'near-expired' ? "bg-orange-50 text-orange-500" :
                      "bg-blue-50 text-blue-500"
                    )}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 font-bold">{item.qty}</td>
                  <td className="px-8 py-6 text-[#141414]/40 font-bold">{item.hsd}</td>
                  <td className="px-8 py-6">
                    <button className="p-2 hover:bg-[#141414]/5 rounded-xl transition-colors opacity-0 group-hover:opacity-100">
                      <ChevronRight size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
