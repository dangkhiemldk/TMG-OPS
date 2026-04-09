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
  ArrowDownRight
} from 'lucide-react';
import { cn } from '../lib/utils';

const channelData = [
  { name: 'At Store', value: 65, color: '#141414' },
  { name: 'GrabFood', value: 20, color: '#F27D26' },
  { name: 'ShopeeFood', value: 15, color: '#FF4444' },
];

const groupData = [
  { name: 'Food', value: 70, color: '#141414' },
  { name: 'Drinks', value: 20, color: '#F27D26' },
  { name: 'Retail', value: 10, color: '#FF4444' },
];

export default function Dashboard() {
  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tighter">Branch Dashboard</h2>
        <div className="flex gap-4">
          <select className="bg-white border border-[#141414]/10 rounded-xl px-4 py-2 text-sm font-bold outline-none">
            <option>District 1 - Flagship</option>
            <option>District 3 - QSR</option>
          </select>
          <div className="flex items-center gap-2 bg-white border border-[#141414]/10 rounded-xl px-4 py-2">
            <span className="text-xs font-bold opacity-40 uppercase">Period:</span>
            <span className="text-sm font-bold">Apr 1 - Apr 30, 2024</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <KPICard 
          icon={DollarSign} 
          label="Total Revenue" 
          value="1,240,500k" 
          subValue="92% of Target" 
          trend="up"
        />
        <KPICard 
          icon={Users} 
          label="Pax / Avg Ticket" 
          value="4,210 / 295k" 
          subValue="+12% vs LY" 
          trend="up"
        />
        <KPICard 
          icon={TrendingUp} 
          label="COL Cost %" 
          value="17.2%" 
          subValue="Target: <18%" 
          trend="down"
          status="good"
        />
        <KPICard 
          icon={Trash2} 
          label="Waste Cost" 
          value="12,400k" 
          subValue="1.0% of Rev" 
          trend="up"
          status="warning"
        />
        <KPICard 
          icon={Star} 
          label="Service Quality" 
          value="4.8 ★" 
          subValue="124 Feedbacks" 
          trend="up"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Sales Channels</h3>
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
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8">
            {channelData.map(item => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs font-bold">{item.name} ({item.value}%)</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Product Group Mix</h3>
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
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8">
            {groupData.map(item => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs font-bold">{item.name} ({item.value}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPICard({ icon: Icon, label, value, subValue, trend, status }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="w-10 h-10 bg-[#F5F5F0] rounded-xl flex items-center justify-center">
          <Icon size={20} className="text-[#141414]" />
        </div>
        {trend === 'up' ? (
          <ArrowUpRight size={16} className="text-green-500" />
        ) : (
          <ArrowDownRight size={16} className="text-red-500" />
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
