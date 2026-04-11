import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { 
  Target,
  Star,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { CashReport } from '../types';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';

interface BranchAgg {
  name: string;
  rev: number;
  target: number;
  pct: number;
  status: string;
  forecast: number;
  col: number;
  waste: number;
  stars: number;
}

const BRANCH_TARGETS: Record<string, { target: number, name: string }> = {
  'd1-flagship': { target: 400000000, name: 'District 1' },
  'd3-qsr': { target: 350000000, name: 'District 3' },
  'b1': { target: 320000000, name: 'District 7' }
};

export default function SystemReport() {
  const { data: allReports, loading } = useSupabaseRealtime<CashReport>('cash_reports');
  const [branchData, setBranchData] = useState<BranchAgg[]>([]);

  useEffect(() => {
    if (!allReports) return;
    const currentMonth = new Date().toISOString().slice(0, 7);
    const startDate = `${currentMonth}-01`;
    const endDate = `${currentMonth}-31`;

    const reports = allReports.filter(r => r.date >= startDate && r.date <= endDate);

    const agg: Record<string, { rev: number; waste: number; feed: number; stars: number; colHrs: number }> = {};
    
    reports.forEach(r => {
      const bId = r.branchId;
      if (!agg[bId]) agg[bId] = { rev: 0, waste: 0, feed: 0, stars: 0, colHrs: 0 };
      agg[bId].rev += r.manualTotal || 0;
      agg[bId].waste += r.wasteCost || 0;
      agg[bId].feed += r.feedbackCount || 0;
      agg[bId].stars += r.googleStars5 || 0;
      agg[bId].colHrs += r.manHours || 0;
    });

    const data: BranchAgg[] = Object.keys(agg).map(bId => {
      const info = agg[bId];
      const target = BRANCH_TARGETS[bId]?.target || 300000000;
      const name = BRANCH_TARGETS[bId]?.name || bId;
      const pct = Math.round((info.rev / target) * 100);
      
      let status = 'Rủi ro';
      if (pct >= 100) status = 'Đạt';
      else if (pct >= 80) status = 'Khả quan';

      const avgStars = info.feed > 0 ? (info.stars / info.feed) * 5 : 0;
      
      return {
        name,
        rev: Math.round(info.rev / 1000000), // in Millions
        target: Math.round(target / 1000000),
        pct,
        status,
        forecast: Math.round((info.rev / 1000000) * 1.2), // Mock forecast
        col: info.colHrs > 0 ? 18.2 : 0, // Mock COL % if there are hours logged
        waste: info.rev > 0 ? Number(((info.waste / info.rev) * 100).toFixed(1)) : 0,
        stars: Number(avgStars.toFixed(1))
      };
    });

    // Add dummy branches if empty to show UI
    if (data.length === 0) {
      data.push({ name: 'District 1', rev: 0, target: 400, pct: 0, status: 'Rủi ro', forecast: 0, col: 0, waste: 0, stars: 0 });
    }

    data.sort((a, b) => b.pct - a.pct);
    setBranchData(data);
  }, [allReports]);

  const totalRev = branchData.reduce((s, b) => s + b.rev, 0);
  const totalTarget = branchData.reduce((s, b) => s + b.target, 0);
  const sysPct = totalTarget > 0 ? Math.round((totalRev / totalTarget) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <Loader2 size={40} className="animate-spin text-[#141414]/20" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Target Progress Header */}
      <section className="bg-[#141414] text-white p-10 rounded-[3rem] shadow-2xl space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-48 -mt-48 blur-3xl" />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <Target className="text-[#F27D26]" />
              <h3 className="text-xl font-bold tracking-tight">System Target Progress</h3>
            </div>
            <div className="space-y-1">
              <p className="text-5xl font-bold tracking-tighter">{totalRev.toLocaleString()}M</p>
              <p className="text-sm opacity-40">Total Revenue / {totalTarget.toLocaleString()}M Target</p>
            </div>
            <div className="flex items-center gap-4 pt-4">
              <div className="px-4 py-2 bg-[#F27D26] rounded-2xl">
                <p className="text-[10px] uppercase tracking-widest opacity-80 mb-1">System Status</p>
                <p className="font-bold">{sysPct >= 100 ? 'Đạt' : sysPct >= 80 ? 'Khả quan' : 'Rủi ro'}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="h-4 w-full bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#F27D26] to-[#FF4444] rounded-full relative transition-all duration-1000" style={{ width: `${Math.min(sysPct, 100)}%` }}>
                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/40 animate-pulse" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Progress</p>
                <p className="text-xl font-bold">{sysPct}%</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Remaining</p>
                <p className="text-xl font-bold">{Math.max(0, totalTarget - totalRev).toLocaleString()}M</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Branches Run</p>
                <p className="text-xl font-bold">{branchData.length}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Data Table */}
      <section className="bg-white rounded-[2.5rem] border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
          <h3 className="text-xl font-bold tracking-tight">Branch Performance Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F5F0]/50">
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Branch</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Revenue</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Target %</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Forecast</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Status</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">COL %</th>
                <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Service</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {branchData.map((branch, i) => (
                <tr key={branch.name} className="hover:bg-[#F5F5F0]/30 transition-colors group">
                  <td className="p-6">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold",
                        i === 0 ? "bg-yellow-100 text-yellow-700" : "bg-[#F5F5F0] text-[#141414]/40"
                      )}>
                        {i + 1}
                      </span>
                      <span className="font-bold text-sm">{branch.name}</span>
                    </div>
                  </td>
                  <td className="p-6 font-bold text-sm">{branch.rev}M</td>
                  <td className="p-6">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-[#F5F5F0] rounded-full overflow-hidden w-24">
                        <div 
                          className={cn(
                            "h-full rounded-full",
                            branch.pct >= 100 ? "bg-green-500" : branch.pct >= 80 ? "bg-yellow-500" : "bg-red-500"
                          )}
                          style={{ width: `${Math.min(branch.pct, 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold">{branch.pct}%</span>
                    </div>
                  </td>
                  <td className="p-6 font-medium text-sm text-[#141414]/60">{branch.forecast}M</td>
                  <td className="p-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                      branch.status === 'Đạt' ? "bg-green-100 text-green-700" :
                      branch.status === 'Khả quan' ? "bg-blue-100 text-blue-700" :
                      "bg-red-100 text-red-700"
                    )}>
                      {branch.status}
                    </span>
                  </td>
                  <td className="p-6 font-bold text-sm text-[#141414]/60">{branch.col}%</td>
                  <td className="p-6">
                    <div className="flex items-center gap-1">
                      <Star size={12} className="text-yellow-400 fill-yellow-400" />
                      <span className="text-sm font-bold">{branch.stars}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Comparison Charts */}
      {branchData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
            <h3 className="text-xl font-bold tracking-tight">Revenue vs Waste Cost</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141410" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 10, fontWeight: 'bold', paddingTop: 20 }} />
                  <Bar yAxisId="left" dataKey="rev" name="Revenue (M)" fill="#141414" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="waste" name="Waste Cost (%)" fill="#F27D26" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
            <h3 className="text-xl font-bold tracking-tight">Service Quality Trends</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={branchData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141410" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                  />
                  <Line type="monotone" dataKey="stars" name="Google Stars" stroke="#F27D26" strokeWidth={3} dot={{ r: 6, fill: '#F27D26' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
