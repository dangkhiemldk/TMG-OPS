import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../lib/utils';

const groupData = [
  { name: 'Main Dishes', value: 650000, color: '#141414' },
  { name: 'Beverages', value: 250000, color: '#F27D26' },
  { name: 'Sides', value: 100000, color: '#FF4444' },
];

const products = [
  { name: 'Phở Bò Đặc Biệt', qty: 450, rev: '45,000k', pct: 85, group: 'Main Dishes' },
  { name: 'Cơm Tấm Sườn Bì', qty: 380, rev: '32,000k', pct: 72, group: 'Main Dishes' },
  { name: 'Bún Chả Hà Nội', qty: 310, rev: '24,000k', pct: 58, group: 'Main Dishes' },
  { name: 'Cà Phê Sữa Đá', qty: 820, rev: '28,000k', pct: 92, group: 'Beverages' },
  { name: 'Trà Đào Cam Sả', qty: 540, rev: '22,000k', pct: 65, group: 'Beverages' },
];

const warnings = [
  { name: 'Nước Suối', qty: 12, group: 'Beverages', reason: 'Low velocity' },
  { name: 'Bánh Mì Thêm', qty: 8, group: 'Sides', reason: 'Low velocity' },
];

export default function ProductReport() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Overview & Warnings */}
      <div className="lg:col-span-4 space-y-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Revenue Mix</h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={groupData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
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
          <div className="space-y-3">
            {groupData.map(item => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-medium">{item.name}</span>
                </div>
                <span className="text-xs font-bold">{(item.value / 1000000 * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#FF4444] text-white p-8 rounded-[2.5rem] shadow-xl space-y-6">
          <div className="flex items-center gap-3">
            <AlertTriangle size={24} />
            <h3 className="text-xl font-bold tracking-tight">Low Performance</h3>
          </div>
          <p className="text-xs opacity-80 leading-relaxed">
            The following items are selling below threshold and may need menu adjustment or promotion.
          </p>
          <div className="space-y-4">
            {warnings.map(item => (
              <div key={item.name} className="bg-white/10 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{item.name}</p>
                  <p className="text-[10px] opacity-60 uppercase tracking-widest">{item.group}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">{item.qty} units</p>
                  <p className="text-[10px] text-yellow-300 font-bold uppercase">{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right: Detailed Table */}
      <div className="lg:col-span-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm h-full">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold tracking-tight">Product Ranking</h3>
            <div className="flex gap-2">
              <button className="p-2 bg-[#F5F5F0] rounded-lg text-[#141414] hover:bg-[#141414] hover:text-white transition-all">
                <TrendingUp size={16} />
              </button>
              <button className="p-2 bg-[#F5F5F0] rounded-lg text-[#141414] hover:bg-[#141414] hover:text-white transition-all">
                <TrendingDown size={16} />
              </button>
            </div>
          </div>

          <div className="space-y-8">
            {['Main Dishes', 'Beverages'].map(group => (
              <div key={group} className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#141414]/30">{group}</h4>
                <div className="space-y-6">
                  {products.filter(p => p.group === group).map((product, i) => (
                    <div key={product.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="text-xs font-mono opacity-20">0{i+1}</span>
                          <span className="font-bold text-sm">{product.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-sm">{product.rev}</span>
                          <span className="text-[10px] opacity-40 ml-2">({product.qty} qty)</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-[#F5F5F0] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-[#141414] rounded-full transition-all duration-1000" 
                          style={{ width: `${product.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
