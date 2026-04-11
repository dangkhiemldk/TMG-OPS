import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell as RechartsCell
} from 'recharts';
import { Calendar, Filter, TrendingUp, Package, History, Search, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

// ─── Types ─────────────────────────────────────────────────────────────
interface UsageRow {
  sku: string;
  name: string;
  unit: string;
  opening: number;
  imported: number;
  closing: number;
  usage: number;
  cost: number;
  missingAudit: boolean;
}

interface TransactionLog {
  id: string;
  type: 'Waste' | 'Import' | 'Audit';
  date: string;
  productSku: string;
  productName: string;
  qty: number;
  totalCost: number;
}

interface WasteReason {
  name: string;
  value: number;
  color: string;
}

export default function InventoryReports() {
  const { userData } = useAuth();
  const [view, setView] = useState<'summary' | 'usage' | 'history'>('usage');

  // Date range
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(weekAgo);
  const [endDate, setEndDate] = useState(today);

  // Data states
  const [usageData, setUsageData] = useState<UsageRow[]>([]);
  const [historyData, setHistoryData] = useState<TransactionLog[]>([]);
  const [wasteReasons, setWasteReasons] = useState<WasteReason[]>([]);
  const [wasteTotalMonth, setWasteTotalMonth] = useState(0);
  const [loading, setLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState('');

  const branchId = userData?.branchId;

  // ─── Fetch Usage Report (Thuật toán Thực Xuất) ──────────────────────
  const fetchUsageReport = async () => {
    if (!branchId) return;
    setLoading(true);

    try {
      // Get master products for price lookup
      const { data: masterProducts } = await supabase
        .from('master_products')
        .select('sku, name, unit, base_price');

      if (!masterProducts) { setLoading(false); return; }

      // Get ALL audit entries for this branch
      const { data: allAudits } = await supabase
        .from('audit_entries')
        .select('product_sku, qty, audit_date')
        .eq('branch_id', branchId)
        .order('audit_date', { ascending: false });

      // Get import entries within date range
      const { data: imports } = await supabase
        .from('import_entries')
        .select('product_sku, qty, created_at')
        .eq('branch_id', branchId)
        .gte('created_at', startDate + 'T00:00:00')
        .lte('created_at', endDate + 'T23:59:59');

      // ─── Calculate for each product ──────────────────────────────────
      const results: UsageRow[] = [];

      for (const mp of masterProducts) {
        const sku = mp.sku;
        const basePrice = Number(mp.base_price) || 0;

        // Step 3.1: Opening Stock = latest audit BEFORE startDate
        let openingStock = 0;
        if (allAudits) {
          const beforeStart = allAudits.filter(a => a.product_sku === sku && a.audit_date < startDate);
          if (beforeStart.length > 0) {
            const latestDate = beforeStart[0].audit_date; // already sorted desc
            openingStock = beforeStart
              .filter(a => a.audit_date === latestDate)
              .reduce((sum, a) => sum + Number(a.qty), 0);
          }
        }

        // Step 3.2: Total Import within range
        let totalImport = 0;
        if (imports) {
          totalImport = imports
            .filter(i => i.product_sku === sku)
            .reduce((sum, i) => sum + Number(i.qty), 0);
        }

        // Step 3.3: Closing Stock = latest audit ON or BEFORE endDate
        let closingStock = 0;
        let missingAudit = true;
        if (allAudits) {
          const beforeEnd = allAudits.filter(a => a.product_sku === sku && a.audit_date <= endDate);
          if (beforeEnd.length > 0) {
            missingAudit = false;
            const latestDate = beforeEnd[0].audit_date;
            closingStock = beforeEnd
              .filter(a => a.audit_date === latestDate)
              .reduce((sum, a) => sum + Number(a.qty), 0);
          }
        }

        // Step 3.4: Usage = Opening + Import - Closing (clamp to 0)
        let usage = openingStock + totalImport - closingStock;
        if (usage < 0) usage = 0;

        // Step 3.5: Cost = Usage × basePrice
        const cost = usage * basePrice;

        // Only include products that have SOME activity
        if (openingStock > 0 || totalImport > 0 || closingStock > 0) {
          results.push({
            sku,
            name: mp.name,
            unit: mp.unit,
            opening: openingStock,
            imported: totalImport,
            closing: closingStock,
            usage,
            cost,
            missingAudit,
          });
        }
      }

      // Sort by cost descending (Pareto)
      results.sort((a, b) => b.cost - a.cost);
      setUsageData(results);

    } catch (err) {
      console.error('Error fetching usage report:', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Fetch Summary (waste aggregation) ──────────────────────────────
  const fetchSummary = async () => {
    if (!branchId) return;

    // Waste this month
    const monthStart = new Date();
    monthStart.setDate(1);
    const monthStartStr = monthStart.toISOString().split('T')[0];

    const { data: wasteData } = await supabase
      .from('waste_entries')
      .select('reason, total_cost')
      .eq('branch_id', branchId)
      .gte('created_at', monthStartStr + 'T00:00:00');

    if (wasteData) {
      const totalCost = wasteData.reduce((s, w) => s + Number(w.total_cost), 0);
      setWasteTotalMonth(totalCost);

      // Group by reason
      const reasonMap: Record<string, number> = {};
      wasteData.forEach(w => {
        const reason = w.reason || 'Khác';
        reasonMap[reason] = (reasonMap[reason] || 0) + Number(w.total_cost);
      });

      const colors = ['#141414', '#14141499', '#14141466', '#14141433', '#14141422', '#14141411'];
      const reasons: WasteReason[] = Object.entries(reasonMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value], i) => ({
          name,
          value: totalCost > 0 ? Math.round((value / totalCost) * 100) : 0,
          color: colors[i % colors.length],
        }));

      setWasteReasons(reasons);
    }
  };

  // ─── Fetch History (union of all 3 entry tables) ────────────────────
  const fetchHistory = async () => {
    if (!branchId) return;

    const logs: TransactionLog[] = [];

    const { data: wEntries } = await supabase
      .from('waste_entries')
      .select('id, product_sku, product_name, qty, total_cost, created_at')
      .eq('branch_id', branchId)
      .order('created_at', { ascending: false })
      .limit(50);

    wEntries?.forEach(w => {
      logs.push({
        id: w.id, type: 'Waste', date: w.created_at?.split('T')[0] || '',
        productSku: w.product_sku, productName: w.product_name,
        qty: Number(w.qty), totalCost: Number(w.total_cost),
      });
    });

    const { data: iEntries } = await supabase
      .from('import_entries')
      .select('id, product_sku, product_name, qty, total_cost, created_at')
      .eq('branch_id', branchId)
      .order('created_at', { ascending: false })
      .limit(50);

    iEntries?.forEach(i => {
      logs.push({
        id: i.id, type: 'Import', date: i.created_at?.split('T')[0] || '',
        productSku: i.product_sku, productName: i.product_name,
        qty: Number(i.qty), totalCost: Number(i.total_cost),
      });
    });

    const { data: aEntries } = await supabase
      .from('audit_entries')
      .select('id, product_sku, product_name, qty, audit_date, created_at')
      .eq('branch_id', branchId)
      .order('created_at', { ascending: false })
      .limit(50);

    aEntries?.forEach(a => {
      logs.push({
        id: a.id, type: 'Audit', date: a.audit_date || a.created_at?.split('T')[0] || '',
        productSku: a.product_sku, productName: a.product_name,
        qty: Number(a.qty), totalCost: 0,
      });
    });

    // Sort by date desc
    logs.sort((a, b) => b.date.localeCompare(a.date));
    setHistoryData(logs);
  };

  useEffect(() => {
    if (view === 'usage') fetchUsageReport();
    if (view === 'summary') fetchSummary();
    if (view === 'history') fetchHistory();
  }, [view, branchId]);

  const filteredHistory = historyData.filter(h =>
    h.productName?.toLowerCase().includes(historySearch.toLowerCase()) ||
    h.productSku?.toLowerCase().includes(historySearch.toLowerCase())
  );

  const totalUsageCost = usageData.reduce((s, u) => s + u.cost, 0);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* View Switcher */}
      <div className="flex bg-white p-1 rounded-2xl border border-[#141414]/5 w-fit">
        <button
          onClick={() => setView('summary')}
          className={cn("px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'summary' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <TrendingUp size={14} /> Tổng Quan
        </button>
        <button
          onClick={() => setView('usage')}
          className={cn("px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'usage' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <Package size={14} /> Thực Xuất
        </button>
        <button
          onClick={() => setView('history')}
          className={cn("px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            view === 'history' ? "bg-[#141414] text-white shadow-lg" : "text-[#141414]/40 hover:text-[#141414]"
          )}
        >
          <History size={14} /> Lịch Sử
        </button>
      </div>

      {/* ─── SUMMARY VIEW ─── */}
      {view === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5">
              <h3 className="text-xl font-bold tracking-tight mb-8">Trọng số lý do hủy (Tháng này)</h3>
              {wasteReasons.length === 0 ? (
                <p className="text-center text-[#141414]/40 py-12 font-bold">Chưa có dữ liệu hủy tháng này</p>
              ) : (
                <>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={wasteReasons} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                          {wasteReasons.map((entry, index) => (
                            <RechartsCell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 mt-4">
                    {wasteReasons.map((r, i) => (
                      <div key={i} className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                          <span className="text-[#141414]/40">{r.name}</span>
                        </div>
                        <span>{r.value}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-[3rem] border border-[#141414]/5 flex flex-col justify-center items-center text-center space-y-4">
            <div className="w-20 h-20 bg-[#F5F5F0] rounded-full flex items-center justify-center text-[#141414]">
              <TrendingUp size={40} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Tổng chi phí hủy tháng</p>
              <h3 className="text-4xl font-bold tracking-tighter">{wasteTotalMonth.toLocaleString()}đ</h3>
            </div>
          </div>
        </div>
      )}

      {/* ─── USAGE VIEW ─── */}
      {view === 'usage' && (
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 overflow-hidden">
          <div className="p-8 border-b border-[#141414]/5 flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-xl font-bold tracking-tight">Báo cáo Thực Xuất (Food Cost)</h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-[#141414]/40" />
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none" />
                <span className="text-xs text-[#141414]/30">→</span>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 bg-[#F5F5F0] rounded-xl text-xs font-bold outline-none" />
              </div>
              <button
                onClick={fetchUsageReport}
                className="flex items-center gap-2 px-4 py-2 bg-[#141414] text-white rounded-xl text-xs font-bold hover:bg-[#141414]/80 transition-all"
              >
                <RefreshCw size={14} />
                Tính toán
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={32} className="animate-spin text-[#141414]/20" />
            </div>
          ) : usageData.length === 0 ? (
            <div className="text-center py-16 text-[#141414]/40 font-bold">
              <AlertCircle size={32} className="mx-auto mb-4 opacity-30" />
              Không có dữ liệu. Hãy kiểm kê và nhập kho trong khoảng thời gian đã chọn.
            </div>
          ) : (
            <>
              {/* Summary bar */}
              <div className="px-8 py-4 bg-[#F5F5F0]/50 flex items-center justify-between">
                <span className="text-xs font-bold text-[#141414]/40">
                  {usageData.length} sản phẩm • Sắp xếp theo chi phí giảm dần
                </span>
                <span className="text-lg font-bold">
                  Tổng: {totalUsageCost.toLocaleString()}đ
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-[#F5F5F0]/50">
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã SP</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Sản phẩm</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Tồn Đầu</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Nhập</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Tồn Cuối</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Thực Xuất</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 text-right">Thành Tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141414]/5">
                    {usageData.map((item) => (
                      <tr key={item.sku} className="hover:bg-[#F5F5F0]/30 transition-colors">
                        <td className="px-8 py-5 font-mono text-xs text-blue-600 font-bold">{item.sku}</td>
                        <td className="px-8 py-5">
                          <span className="font-bold text-sm">{item.name}</span>
                          {item.missingAudit && (
                            <span className="ml-2 text-[10px] text-orange-500 font-bold">⚠ Thiếu kiểm kê</span>
                          )}
                        </td>
                        <td className="px-8 py-5 text-right text-[#141414]/50 font-bold">{item.opening}</td>
                        <td className="px-8 py-5 text-right text-green-600 font-bold">+{item.imported}</td>
                        <td className="px-8 py-5 text-right text-[#141414]/50 font-bold">{item.closing}</td>
                        <td className="px-8 py-5 text-right">
                          <span className="font-bold text-[#141414]">{item.usage}</span>
                        </td>
                        <td className="px-8 py-5 text-right font-bold text-rose-600">{item.cost.toLocaleString()}đ</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── HISTORY VIEW ─── */}
      {view === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold tracking-tight">Lịch sử giao dịch kho</h3>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/20" size={14} />
              <input
                type="text"
                placeholder="Tìm sản phẩm..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-[#141414]/5 rounded-xl text-xs font-bold outline-none"
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="text-center py-12 text-[#141414]/40 font-bold">
              Chưa có giao dịch kho nào.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((log) => (
                <div key={log.id} className="bg-white p-5 rounded-[2rem] border border-[#141414]/5 flex items-center justify-between hover:shadow-lg transition-all">
                  <div className="flex items-center gap-5">
                    <div className={cn(
                      "w-10 h-10 rounded-2xl flex items-center justify-center",
                      log.type === 'Waste' ? "bg-red-50 text-red-500" :
                      log.type === 'Import' ? "bg-green-50 text-green-500" :
                      "bg-blue-50 text-blue-500"
                    )}>
                      {log.type === 'Waste' ? <TrendingUp size={20} /> :
                       log.type === 'Import' ? <Package size={20} /> :
                       <Search size={20} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-bold text-sm">{log.productName}</span>
                        <span className="px-2 py-0.5 bg-[#F5F5F0] rounded-full text-[10px] font-bold text-[#141414]/40 uppercase tracking-widest">
                          {log.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">
                        <span>{log.date}</span>
                        <span>{log.productSku}</span>
                        <span>Qty: {log.qty}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{log.totalCost > 0 ? `${log.totalCost.toLocaleString()}đ` : '---'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
