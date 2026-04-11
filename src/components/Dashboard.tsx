import React, { useState, useEffect } from 'react';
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
  LineChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Trash2, 
  Star, 
  MessageSquare,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { useAuth } from '../contexts/AuthContext';
import { CashReport } from '../types';

export default function Dashboard() {
  const { userData } = useAuth();
  const { data: allReports, loading } = useSupabaseRealtime<CashReport>('cash_reports', { branchId: userData?.branchId });
  const [reports, setReports] = useState<CashReport[]>([]);

  useEffect(() => {
    if (!allReports) return;

    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const startDate = `${currentMonth}-01`;
    const endDate = `${currentMonth}-31`;

    const filtered = allReports.filter(r => r.date >= startDate && r.date <= endDate);
    setReports(filtered);
  }, [allReports]);

  // Aggregate Data
  const totalRevenue = reports.reduce((sum, r) => sum + (r.manualTotal || 0), 0);
  const totalPax = reports.reduce((sum, r) => sum + (r.pax || 0), 0);
  const avgTicket = totalPax > 0 ? Math.round(totalRevenue / totalPax) : 0;
  const totalWaste = reports.reduce((sum, r) => sum + (r.wasteCost || 0), 0);
  
  const totalFeedback = reports.reduce((sum, r) => sum + (r.feedbackCount || 0), 0);
  const total5Stars = reports.reduce((sum, r) => sum + (r.googleStars5 || 0), 0);
  const starDisplay = totalFeedback > 0 ? ((total5Stars / totalFeedback) * 5).toFixed(1) : '---';

  const formatCurrency = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toString();
  };

  // Channels (Payments)
  const channels = reports.reduce((acc, r) => {
    Object.entries(r.payments || {}).forEach(([method, amount]) => {
      acc[method] = (acc[method] || 0) + amount;
    });
    return acc;
  }, {} as Record<string, number>);
  
  const totalChannels = Object.values(channels).reduce((a: number, b: number) => a + b, 0);
  const channelData = [
    { name: 'ShopeeFood', value: Number(channels['shopee'] || 0) / Number(totalChannels || 1) * 100, color: '#FF4444' },
    { name: 'GrabFood', value: Number(channels['grab'] || 0) / Number(totalChannels || 1) * 100, color: '#F27D26' },
    { name: 'At Store', value: Number(Number(totalChannels) - Number(channels['shopee'] || 0) - Number(channels['grab'] || 0)) / Number(totalChannels || 1) * 100, color: '#141414' }
  ].filter(d => d.value > 0).map(d => ({ ...d, value: Math.round(d.value) }));

  // Groups
  const groups = reports.reduce((acc, r) => {
    Object.entries(r.groupSales || {}).forEach(([group, amount]) => {
      acc[group] = Number(acc[group] || 0) + Number(amount);
    });
    return acc;
  }, {} as Record<string, number>);

  const totalGroups = Object.values(groups).reduce((a: number, b: number) => a + b, 0);
  const groupData = Object.entries(groups).map(([name, val], i) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value: Math.round((Number(val) / Number(totalGroups || 1)) * 100),
    color: i === 0 ? '#141414' : i === 1 ? '#F27D26' : '#FF4444'
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <Loader2 size={40} className="animate-spin text-[#141414]/20" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Filters */}
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tighter">Branch Dashboard</h2>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 bg-white border border-[#141414]/10 rounded-xl px-4 py-2">
            <span className="text-xs font-bold opacity-40 uppercase">Period:</span>
            <span className="text-sm font-bold">Tháng này</span>
          </div>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white p-12 rounded-[2.5rem] border border-[#141414]/5 text-center">
          <p className="text-[#141414]/40 font-bold">Chưa có dữ liệu cho chi nhánh này trong tháng hiện tại</p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <KPICard 
              icon={DollarSign} 
              label="Total Revenue" 
              value={formatCurrency(totalRevenue)} 
              subValue="Real-time" 
              trend="up"
              status="good"
            />
            <KPICard 
              icon={Users} 
              label="Pax / Avg Ticket" 
              value={`${totalPax} / ${formatCurrency(avgTicket)}`} 
              subValue="Monthly sum" 
              trend="up"
            />
            <KPICard 
              icon={TrendingUp} 
              label="Reports Count" 
              value={`${reports.length}`} 
              subValue="Days submitted" 
              trend="up"
            />
            <KPICard 
              icon={Trash2} 
              label="Waste Cost" 
              value={formatCurrency(totalWaste)} 
              subValue={`${totalRevenue > 0 ? ((totalWaste/totalRevenue)*100).toFixed(1) : 0}% of Rev`} 
              trend="down"
              status="warning"
            />
            <KPICard 
              icon={Star} 
              label="Service Quality" 
              value={`${starDisplay} ★`} 
              subValue={`${totalFeedback} Feedbacks`} 
              trend="up"
              status="good"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
              <h3 className="text-xl font-bold tracking-tight">Sales Channels</h3>
              {channelData.length > 0 ? (
                <>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={channelData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {channelData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center flex-wrap gap-8">
                    {channelData.map(item => (
                      <div key={item.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs font-bold">{item.name} ({item.value}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-[300px] flex items-center justify-center">
                  <span className="text-[#141414]/40 font-bold">Chưa có chi tiết thanh toán</span>
                </div>
              )}
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
              <h3 className="text-xl font-bold tracking-tight">Product Group Mix</h3>
              {groupData.length > 0 ? (
                <>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={groupData}
                          cx="50%"
                          cy="50%"
                          innerRadius={0}
                          outerRadius={100}
                          paddingAngle={0}
                          dataKey="value"
                        >
                          {groupData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center flex-wrap gap-8">
                    {groupData.map(item => (
                      <div key={item.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs font-bold">{item.name} ({item.value}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-[300px] flex items-center justify-center">
                  <span className="text-[#141414]/40 font-bold">Chưa có dữ liệu nhóm SP</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KPICard({ icon: Icon, label, value, subValue, trend, status }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm space-y-4 hover:shadow-md transition-all">
      <div className="flex items-center justify-between">
        <div className="w-10 h-10 bg-[#F5F5F0] rounded-xl flex items-center justify-center">
          <Icon size={20} className="text-[#141414]" />
        </div>
        {trend === 'up' ? (
          <ArrowUpRight size={16} className={status === 'warning' ? "text-red-500" : "text-green-500"} />
        ) : (
          <ArrowDownRight size={16} className={status === 'warning' ? "text-green-500" : "text-red-500"} />
        )}
      </div>
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">{label}</p>
        <h4 className="text-xl font-bold tracking-tight">{value}</h4>
      </div>
      <div className={cn(
        "text-[10px] font-bold px-2 py-1 rounded-full inline-block",
        status === 'good' ? "bg-green-100 text-green-700" :
        status === 'warning' ? "bg-red-100 text-red-700" :
        "bg-[#F5F5F0] text-[#141414]/60"
      )}>
        {subValue}
      </div>
    </div>
  );
}
