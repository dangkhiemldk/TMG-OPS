import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Cell as RechartsCell
} from 'recharts';
import { Calendar, Filter, ArrowDown, ArrowUp, AlertCircle, History, TrendingUp, Package, Search } from 'lucide-react';
import { cn } from '../lib/utils';

const WASTE_REASONS = [
  { name: 'Hết hạn', value: 45, color: '#141414' },
  { name: 'Hư hỏng', value: 25, color: '#14141466' },
  { name: 'Lỗi chế biến', value: 20, color: '#14141433' },
  { name: 'Khác', value: 10, color: '#14141411' },
];

const USAGE_DATA = [
  { name: 'Thịt Bò Mỹ', opening: 10, import: 20, closing: 12, usage: 18, cost: 4500000 },
  { name: 'Sữa Tươi', opening: 5, import: 15, closing: 4, usage: 16, cost: 560000 },
  { name: 'Cà Chua', opening: 2, import: 10, closing: 1, usage: 11, cost: 165000 },
  { name: 'Muối', opening: 1, import: 5, closing: 5.5, usage: 0.5, cost: 2500 },
];

export default function InventoryReports() {
  const [view, setView] = useState<'summary' | 'usage' | 'history'>('summary');

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* View Switcher */}
      <div className="flex bg-white p-1 rounded-2xl border border-[#141414]/5 w-fit">
        <button
          onClick={() => setView('summary')}
          className={cn(
            "px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'summary' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <TrendingUp size={14} />
          Tổng Quan
        </button>
        <button
          onClick={() => setView('usage')}
          className={cn(
            "px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'usage' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <Package size={14} />
          Thực Xuất
        </button>
        <button
          onClick={() => setView('history')}
          className={cn(
            "px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'history' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <History size={14} />
          Lịch Sử
        </button>
      </div>

      {view === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5">
              <h3 className="text-xl font-bold tracking-tight mb-8">Chi phí hủy theo ngày</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { date: '01/04', amount: 450000 },
                    { date: '02/04', amount: 120000 },
                    { date: '03/04', amount: 890000 },
                    { date: '04/04', amount: 340000 },
                    { date: '05/04', amount: 560000 },
                    { date: '06/04', amount: 230000 },
                    { date: '07/04', amount: 780000 },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141408" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#141414', border: 'none', borderRadius: '12px', color: '#fff' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Bar dataKey="amount" fill="#141414" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5">
                <h3 className="text-lg font-bold tracking-tight mb-6">Trọng số lý do hủy</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={WASTE_REASONS}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {WASTE_REASONS.map((entry, index) => (
                          <RechartsCell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {WASTE_REASONS.map((r, i) => (
                    <div key={i} className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                        <span className="text-[#141414]/40">{r.name}</span>
                      </div>
                      <span>{r.value}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5 flex flex-col justify-center items-center text-center space-y-4">
                <div className="w-20 h-20 bg-[#F5F5F0] rounded-full flex items-center justify-center text-[#141414]">
                  <TrendingUp size={40} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Tổng chi phí hủy tháng</p>
                  <h3 className="text-4xl font-bold tracking-tighter">3.450.000đ</h3>
                </div>
                <div className="px-4 py-2 bg-red-50 text-red-500 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
                  <ArrowUp size={12} />
                  12% so với tháng trước
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-[#141414] text-white p-8 rounded-[3rem] shadow-2xl">
              <h3 className="text-xl font-bold tracking-tight mb-6">Tỷ lệ Hủy bỏ / Hủy trả</h3>
              <div className="h-48 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Hủy Bỏ', value: 70 },
                        { name: 'Hủy Trả', value: 30 },
                      ]}
                      innerRadius={50}
                      outerRadius={70}
                      dataKey="value"
                    >
                      <RechartsCell fill="#fff" />
                      <RechartsCell fill="#ffffff33" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-1">Hủy Bỏ</p>
                  <p className="text-2xl font-bold">70%</p>
                </div>
                <div className="text-center border-l border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-1">Hủy Trả</p>
                  <p className="text-2xl font-bold">30%</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5">
              <h3 className="text-lg font-bold tracking-tight mb-6">Top SP Hủy nhiều</h3>
              <div className="space-y-6">
                {[
                  { name: 'Thịt Bò Mỹ', amount: '1.200.000đ', qty: '4.8kg' },
                  { name: 'Sữa Tươi', amount: '450.000đ', qty: '12.8L' },
                  { name: 'Cà Chua', amount: '120.000đ', qty: '8.0kg' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">{item.name}</p>
                      <p className="text-[10px] font-bold text-[#141414]/30 uppercase tracking-widest">{item.qty}</p>
                    </div>
                    <span className="font-bold text-sm">{item.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'usage' && (
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 overflow-hidden">
          <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
            <h3 className="text-xl font-bold tracking-tight">Báo cáo Thực Xuất (Food Cost)</h3>
            <div className="flex items-center gap-4">
              <button className="flex items-center gap-2 px-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold text-[#141414]/60">
                <Calendar size={14} />
                01/04 - 09/04
              </button>
              <button className="p-2 bg-[#F5F5F0] rounded-xl text-[#141414]/60">
                <Filter size={18} />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F5F5F0]/50">
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Sản phẩm</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tồn Đầu</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Nhập</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tồn Cuối</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Thực Xuất</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Thành Tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/5">
                {USAGE_DATA.map((item, idx) => (
                  <tr key={idx} className="hover:bg-[#F5F5F0]/30 transition-colors">
                    <td className="px-8 py-6 font-bold">{item.name}</td>
                    <td className="px-8 py-6 text-[#141414]/40 font-bold">{item.opening}</td>
                    <td className="px-8 py-6 text-[#141414]/40 font-bold">+{item.import}</td>
                    <td className="px-8 py-6 text-[#141414]/40 font-bold">{item.closing}</td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#141414]">{item.usage}</span>
                        {item.usage > (item.opening + item.import) * 0.8 && (
                          <AlertCircle size={14} className="text-orange-500" />
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 font-bold">{item.cost.toLocaleString()}đ</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold tracking-tight">Lịch sử giao dịch kho</h3>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
                <input 
                  type="text" 
                  placeholder="Tìm phiếu..."
                  className="pl-10 pr-4 py-2 bg-white border border-[#141414]/5 rounded-xl text-xs font-bold outline-none"
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {[
              { id: 'W-001', type: 'Waste', date: '09/04/2026', user: 'Admin', items: 3, total: '450.000đ' },
              { id: 'I-042', type: 'Import', date: '08/04/2026', user: 'Staff A', items: 12, total: '12.500.000đ' },
              { id: 'A-012', type: 'Audit', date: '08/04/2026', user: 'Staff B', items: 45, total: '---' },
            ].map((log, i) => (
              <div key={i} className="bg-white p-6 rounded-[2rem] border border-[#141414]/5 flex items-center justify-between hover:shadow-lg transition-all">
                <div className="flex items-center gap-6">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center",
                    log.type === 'Waste' ? "bg-red-50 text-red-500" :
                    log.type === 'Import' ? "bg-green-50 text-green-500" :
                    "bg-blue-50 text-blue-500"
                  )}>
                    {log.type === 'Waste' ? <TrendingUp size={24} /> : log.type === 'Import' ? <TrendingUp size={24} className="rotate-180" /> : <Package size={24} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-bold">{log.id}</span>
                      <span className="px-2 py-0.5 bg-[#F5F5F0] rounded-full text-[10px] font-bold text-[#141414]/40 uppercase tracking-widest">{log.type}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">
                      <span>{log.date}</span>
                      <span>By {log.user}</span>
                      <span>{log.items} items</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Giá trị</p>
                    <p className="font-bold">{log.total}</p>
                  </div>
                  <button className="px-4 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold text-[#141414]/60 hover:bg-[#141414] hover:text-white transition-all">
                    Chi tiết
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
