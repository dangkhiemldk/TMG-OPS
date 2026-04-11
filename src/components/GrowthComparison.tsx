import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  Cell
} from 'recharts';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar,
  Filter,
  Download,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { CashReport } from '../types';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';

interface CompData {
  name: string;
  p1: number;
  p2: number;
  growth: number;
}

const BRANCH_NAMES: Record<string, string> = {
  'd1-flagship': 'District 1',
  'd3-qsr': 'District 3',
  'b1': 'District 7'
};

export default function GrowthComparison() {
  const { data: allReports, loading } = useSupabaseRealtime<CashReport>('cash_reports');
  const [data, setData] = useState<CompData[]>([]);
  const [p1Label, setP1Label] = useState('');
  const [p2Label, setP2Label] = useState('');

  useEffect(() => {
    if (!allReports) return;

    const today = new Date();
    const currentMonth = today.toISOString().slice(0, 7);
    const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonth = lastMonthDate.toISOString().slice(0, 7);

    setP2Label(currentMonth);
    setP1Label(lastMonth);

    const reports1 = allReports.filter(r => r.date >= `${lastMonth}-01` && r.date <= `${lastMonth}-31`);
    const reports2 = allReports.filter(r => r.date >= `${currentMonth}-01` && r.date <= `${currentMonth}-31`);

    const branchesAgg: Record<string, { p1: number, p2: number }> = {};

    reports1.forEach(r => {
      if (!branchesAgg[r.branchId]) branchesAgg[r.branchId] = { p1: 0, p2: 0 };
      branchesAgg[r.branchId].p1 += r.manualTotal || 0;
    });

    reports2.forEach(r => {
      if (!branchesAgg[r.branchId]) branchesAgg[r.branchId] = { p1: 0, p2: 0 };
      branchesAgg[r.branchId].p2 += r.manualTotal || 0;
    });

    const compData: CompData[] = Object.keys(branchesAgg).map(bId => {
      const p1Val = branchesAgg[bId].p1;
      const p2Val = branchesAgg[bId].p2;
      const growth = p1Val > 0 ? ((p2Val - p1Val) / p1Val) * 100 : (p2Val > 0 ? 100 : 0);
      
      return {
        name: BRANCH_NAMES[bId] || bId,
        p1: Math.round(p1Val / 1000000), // convert to Millions
        p2: Math.round(p2Val / 1000000),
        growth: Number(growth.toFixed(1))
      };
    });

    if (compData.length === 0) {
      compData.push({ name: 'Chưa có chi nhánh', p1: 0, p2: 0, growth: 0 });
    }

    setData(compData.sort((a,b) => b.p2 - a.p2));

  }, [allReports]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <Loader2 size={40} className="animate-spin text-[#141414]/20" />
      </div>
    );
  }

  const totalP1 = data.reduce((s, b) => s + b.p1, 0);
  const totalP2 = data.reduce((s, b) => s + b.p2, 0);
  const overallGrowth = totalP1 > 0 ? ((totalP2 - totalP1) / totalP1) * 100 : (totalP2 > 0 ? 100 : 0);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Filters & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <h2 className="text-3xl font-bold tracking-tighter">Growth Comparison</h2>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 bg-white border border-[#141414]/10 rounded-2xl px-4 py-2">
            <Calendar size={16} className="text-[#141414]/40" />
            <div className="flex flex-col">
              <span className="text-[8px] font-bold uppercase opacity-40">Period 1 (Base)</span>
              <span className="text-xs font-bold">{p1Label}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white border border-[#141414]/10 rounded-2xl px-4 py-2">
            <Calendar size={16} className="text-[#141414]/40" />
            <div className="flex flex-col">
              <span className="text-[8px] font-bold uppercase opacity-40">Period 2 (Compare)</span>
              <span className="text-xs font-bold">{p2Label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard label={`Total Revenue P1 (${p1Label})`} value={`${totalP1.toLocaleString()}M`} />
        <SummaryCard label={`Total Revenue P2 (${p2Label})`} value={`${totalP2.toLocaleString()}M`} />
        <div className={cn(
          "p-8 rounded-[2.5rem] shadow-xl flex flex-col justify-between text-white",
          overallGrowth >= 0 ? "bg-[#141414]" : "bg-red-500"
        )}>
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Overall Growth</p>
          <div className="flex items-end justify-between">
            <h3 className="text-4xl font-bold tracking-tighter">
              {overallGrowth >= 0 ? '+' : ''}{overallGrowth.toFixed(1)}%
            </h3>
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              {overallGrowth >= 0 ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Charts */}
      {data.length > 0 && data[0].name !== 'Chưa có chi nhánh' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
              <h3 className="text-xl font-bold tracking-tight">Revenue Comparison</h3>
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141410" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 10, fontWeight: 'bold', paddingTop: 20 }} />
                    <Bar dataKey="p1" name="Period 1 (M)" fill="#14141440" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="p2" name="Period 2 (M)" fill="#141414" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
              <h3 className="text-xl font-bold tracking-tight">Growth Rate (%)</h3>
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#14141410" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="growth" name="Growth %" radius={[0, 4, 4, 0]}>
                      {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.growth >= 0 ? '#22c55e' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Table */}
          <section className="bg-white rounded-[2.5rem] border border-[#141414]/5 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
              <h3 className="text-xl font-bold tracking-tight">Detailed Comparison Table</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F0]/50">
                    <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Branch</th>
                    <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Revenue P1</th>
                    <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Revenue P2</th>
                    <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Difference</th>
                    <th className="p-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Growth %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/5">
                  {data.map((branch) => (
                    <tr key={branch.name} className="hover:bg-[#F5F5F0]/30 transition-colors">
                      <td className="p-6 font-bold text-sm">{branch.name}</td>
                      <td className="p-6 font-medium text-sm text-[#141414]/60">{branch.p1}M</td>
                      <td className="p-6 font-bold text-sm">{branch.p2}M</td>
                      <td className="p-6">
                        <span className={cn(
                          "font-bold text-sm",
                          branch.p2 - branch.p1 >= 0 ? "text-green-600" : "text-red-600"
                        )}>
                          {branch.p2 - branch.p1 >= 0 ? '+' : ''}{branch.p2 - branch.p1}M
                        </span>
                      </td>
                      <td className="p-6">
                        <div className={cn(
                          "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold",
                          branch.growth >= 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        )}>
                          {branch.growth >= 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                          {Math.abs(branch.growth)}%
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string, value: string }) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">{label}</p>
      <h3 className="text-4xl font-bold tracking-tighter">{value}</h3>
    </div>
  );
}
