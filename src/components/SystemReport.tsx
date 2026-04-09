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
  Trophy, 
  AlertCircle, 
  CheckCircle2, 
  TrendingUp,
  Target,
  Zap,
  Star
} from 'lucide-react';
import { cn } from '../lib/utils';

const branchData = [
  { name: 'District 1', rev: 450, target: 400, pct: 112, status: 'Đạt', forecast: 520, col: 17.2, waste: 1.0, stars: 4.8 },
  { name: 'District 3', rev: 320, target: 350, pct: 91, status: 'Khả quan', forecast: 365, col: 18.5, waste: 1.2, stars: 4.5 },
  { name: 'District 7', rev: 280, target: 320, pct: 87, status: 'Rủi ro', forecast: 305, col: 19.1, waste: 1.5, stars: 4.2 },
  { name: 'District 10', rev: 210, target: 250, pct: 84, status: 'Rủi ro', forecast: 235, col: 18.8, waste: 1.1, stars: 4.6 },
];

export default function SystemReport() {
  return (
    <div className="space-y-8">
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
              <p className="text-5xl font-bold tracking-tighter">1,260.5M</p>
              <p className="text-sm opacity-40">Total Revenue / 1,500M Target</p>
            </div>
            <div className="flex items-center gap-4 pt-4">
              <div className="px-4 py-2 bg-white/10 rounded-2xl">
                <p className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Daily Needed</p>
                <p className="font-bold">12.5M</p>
              </div>
              <div className="px-4 py-2 bg-[#F27D26] rounded-2xl">
                <p className="text-[10px] uppercase tracking-widest opacity-80 mb-1">Forecast Status</p>
                <p className="font-bold">Khả quan</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="h-4 w-full bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#F27D26] to-[#FF4444] w-[84%] rounded-full relative">
                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/40 animate-pulse" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Progress</p>
                <p className="text-xl font-bold">84%</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Remaining</p>
                <p className="text-xl font-bold">239.5M</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Forecast</p>
                <p className="text-xl font-bold">1,520M</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-40">Days Left</p>
                <p className="text-xl font-bold">12</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Data Table */}
      <section className="bg-white rounded-[2.5rem] border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
          <h3 className="text-xl font-bold tracking-tight">Branch Performance Matrix</h3>
          <button className="text-xs font-bold text-[#141414]/40 hover:text-[#141414] transition-colors">Export CSV</button>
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
                            branch.pct >= 100 ? "bg-green-500" : branch.pct >= 90 ? "bg-yellow-500" : "bg-red-500"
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Revenue vs COL Cost</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#14141410" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 10, fontWeight: 'bold', paddingTop: 20 }} />
                <Bar dataKey="rev" name="Revenue (M)" fill="#141414" radius={[4, 4, 0, 0]} />
                <Bar dataKey="col" name="COL Cost (%)" fill="#F27D26" radius={[4, 4, 0, 0]} />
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
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                />
                <Line type="monotone" dataKey="stars" name="Google Stars" stroke="#F27D26" strokeWidth={3} dot={{ r: 6, fill: '#F27D26' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
