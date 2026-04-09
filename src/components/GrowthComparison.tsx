import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  ComposedChart,
  Cell
} from 'recharts';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar,
  Filter,
  Download
} from 'lucide-react';
import { cn } from '../lib/utils';

const comparisonData = [
  { name: 'District 1', p1: 420, p2: 450, growth: 7.1 },
  { name: 'District 3', p1: 350, p2: 320, growth: -8.5 },
  { name: 'District 7', p1: 250, p2: 280, growth: 12.0 },
  { name: 'District 10', p1: 200, p2: 210, growth: 5.0 },
];

export default function GrowthComparison() {
  return (
    <div className="space-y-8">
      {/* Filters & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <h2 className="text-3xl font-bold tracking-tighter">Growth Comparison</h2>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 bg-white border border-[#141414]/10 rounded-2xl px-4 py-2">
            <Calendar size={16} className="text-[#141414]/40" />
            <div className="flex flex-col">
              <span className="text-[8px] font-bold uppercase opacity-40">Period 1 (Base)</span>
              <span className="text-xs font-bold">Mar 1 - Mar 31</span>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white border border-[#141414]/10 rounded-2xl px-4 py-2">
            <Calendar size={16} className="text-[#141414]/40" />
            <div className="flex flex-col">
              <span className="text-[8px] font-bold uppercase opacity-40">Period 2 (Compare)</span>
              <span className="text-xs font-bold">Apr 1 - Apr 30</span>
            </div>
          </div>
          <button className="p-3 bg-[#141414] text-white rounded-2xl hover:scale-105 transition-all">
            <Filter size={18} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard label="Total Revenue P1" value="1,220M" />
        <SummaryCard label="Total Revenue P2" value="1,260M" />
        <div className="bg-[#141414] text-white p-8 rounded-[2.5rem] shadow-xl flex flex-col justify-between">
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Overall Growth</p>
          <div className="flex items-end justify-between">
            <h3 className="text-4xl font-bold tracking-tighter">+3.2%</h3>
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
              <ArrowUpRight size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Revenue Comparison</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141410" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 10, fontWeight: 'bold', paddingTop: 20 }} />
                <Bar dataKey="p1" name="Period 1" fill="#14141440" radius={[4, 4, 0, 0]} />
                <Bar dataKey="p2" name="Period 2" fill="#141414" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Growth Rate (%)</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#14141410" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="growth" name="Growth %" radius={[0, 4, 4, 0]}>
                  {comparisonData.map((entry, index) => (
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
          <button className="flex items-center gap-2 text-xs font-bold text-[#141414]/40 hover:text-[#141414] transition-colors">
            <Download size={14} />
            Download Report
          </button>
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
              {comparisonData.map((branch) => (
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
