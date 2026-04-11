import React, { useEffect, useState } from 'react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { AlertTriangle, TrendingDown, TrendingUp, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { CashReport } from '../types';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';

interface ProductStat {
  name: string;
  qty: number;
  rev: number;
  pct: number;
  group: string;
}

const COLORS = ['#141414', '#F27D26', '#FF4444', '#8884d8'];

export default function ProductReport() {
  const { userData } = useAuth();
  const { data: reportsRaw, loading } = useSupabaseRealtime<CashReport>('cash_reports', { branchId: userData?.branchId });
  const [products, setProducts] = useState<ProductStat[]>([]);
  const [groupData, setGroupData] = useState<{ name: string, value: number, color: string }[]>([]);
  const [warnings, setWarnings] = useState<{ name: string, qty: number, group: string, reason: string }[]>([]);

  useEffect(() => {
    if (!reportsRaw) return;

    const currentMonth = new Date().toISOString().slice(0, 7);
    const startDate = `${currentMonth}-01`;
    const endDate = `${currentMonth}-31`;

    const reports = reportsRaw.filter(r => r.date >= startDate && r.date <= endDate);

        // Aggregate product sales
        const prodAgg: Record<string, { qty: number, group: string, rev: number }> = {};
        const groupAgg: Record<string, number> = {};

        reports.forEach(r => {
          // productSales is group__productName -> qty
          Object.entries(r.productSales || {}).forEach(([key, qty]) => {
            const [group, name] = key.split('__');
            if (!prodAgg[name]) prodAgg[name] = { qty: 0, group, rev: 0 };
            prodAgg[name].qty += Number(qty);
            // mock rev based on qty (ideal real world: have price lookup)
            prodAgg[name].rev += Number(qty) * 50000; 
          });

          Object.entries(r.groupSales || {}).forEach(([group, amount]) => {
            groupAgg[group] = Number(groupAgg[group] || 0) + Number(amount);
          });
        });

        const totalGroupVal = Object.values(groupAgg).reduce((a,b)=>a+b, 0);
        const gData = Object.entries(groupAgg).map(([name, val], i) => ({
          name,
          value: val,
          color: COLORS[i % COLORS.length]
        }));
        setGroupData(gData);

        const pData: ProductStat[] = Object.entries(prodAgg).map(([name, info]) => {
          // relative percentage within its group just for visual
          const gTotal = groupAgg[info.group] || 1;
          const pct = Math.min(Math.round((info.rev / gTotal) * 100), 100);
          return {
            name,
            qty: info.qty,
            rev: info.rev,
            pct,
            group: info.group
          };
        }).sort((a,b) => b.qty - a.qty);

        setProducts(pData);
        
        // Warnings
        const wData = pData.filter(p => p.qty < 5).map(p => ({
          name: p.name,
          qty: p.qty,
          group: p.group,
          reason: 'Low velocity'
        }));
        setWarnings(wData);

  }, [reportsRaw]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <Loader2 size={40} className="animate-spin text-[#141414]/20" />
      </div>
    );
  }

  const formatCurrency = (val: number) => {
    return `${(val / 1000).toFixed(0)}k`;
  };

  const groups = Array.from(new Set(products.map(p => p.group)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Left: Overview & Warnings */}
      <div className="lg:col-span-4 space-y-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Revenue Mix (Current Month)</h3>
          {groupData.length === 0 ? (
            <p className="text-[#141414]/40 font-bold py-12 text-center">Chưa có dữ liệu</p>
          ) : (
            <>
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
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {groupData.map(item => {
                  const total = groupData.reduce((s, g) => s + g.value, 0);
                  const pct = total > 0 ? (item.value / total * 100).toFixed(0) : '0';
                  return (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs font-medium">{item.name}</span>
                      </div>
                      <span className="text-xs font-bold">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {warnings.length > 0 && (
          <section className="bg-[#FF4444] text-white p-8 rounded-[2.5rem] shadow-xl space-y-6">
            <div className="flex items-center gap-3">
              <AlertTriangle size={24} />
              <h3 className="text-xl font-bold tracking-tight">Low Performance</h3>
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              Các mặt hàng này có số lượng bán rất thấp, cần kiểm tra hoặc khuyến mãi.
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
        )}
      </div>

      {/* Right: Detailed Table */}
      <div className="lg:col-span-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm h-full">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold tracking-tight">Product Ranking</h3>
          </div>

          {products.length === 0 ? (
            <div className="py-24 text-center text-[#141414]/40 font-bold">
              Chưa có dữ liệu bán hàng tháng này
            </div>
          ) : (
            <div className="space-y-8">
              {groups.map(group => (
                <div key={group} className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#141414]/30">{group}</h4>
                  <div className="space-y-6">
                    {products.filter(p => p.group === group).map((product, i) => (
                      <div key={product.name} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <span className="text-xs font-mono opacity-20">{(i+1).toString().padStart(2, '0')}</span>
                            <span className="font-bold text-sm">{product.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-sm">{formatCurrency(product.rev)}</span>
                            <span className="text-[10px] opacity-40 ml-2">({product.qty} qty)</span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full bg-[#F5F5F0] rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#141414] rounded-full transition-all duration-1000" 
                            style={{ width: `${Math.max(5, product.pct)}%` }} // make sure bar is visible
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
