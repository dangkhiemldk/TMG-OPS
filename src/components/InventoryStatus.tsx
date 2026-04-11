import React, { useEffect, useState } from 'react';
import { AlertCircle, Clock, ArrowDown, ArrowUp, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface StockAlert {
  productSku: string;
  productName: string;
  unit: string;
  currentQty: number;
  minStock: number;
  maxStock: number;
  hsd: string | null;
  auditDate: string | null;
  alertDays: number | null;
  type: 'expired' | 'near-expired' | 'low-stock' | 'over-stock';
  status: string;
}

export default function InventoryStatus({ globalBranchId }: { globalBranchId?: string }) {
  const { userData } = useAuth();
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const activeBranchId = (userData?.role === 'Admin' || userData?.role === 'Manager') && globalBranchId && globalBranchId !== 'all'
    ? globalBranchId
    : userData?.branchId;

  const fetchAlerts = async () => {
    if (!activeBranchId) return;
    setLoading(true);

    try {
      // 1. Get all master products (with new alert_days field)
      const { data: masterProducts, error: mpError } = await supabase
        .from('master_products')
        .select('sku, name, unit, warning_days, alert_days');

      if (mpError) throw mpError;

      // 2. Get branch_product_configs for Min/Max per branch
      const { data: branchConfigs } = await supabase
        .from('branch_product_configs')
        .select('product_sku, supplier_code, min_stock, max_stock')
        .eq('branch_id', activeBranchId);

      // Build min/max lookup: aggregate across all suppliers for the same SKU
      const configBySku: Record<string, { minStock: number; maxStock: number }> = {};
      if (branchConfigs) {
        for (const c of branchConfigs) {
          const existing = configBySku[c.product_sku];
          const min = Number(c.min_stock) || 0;
          const max = Number(c.max_stock) || 0;
          if (!existing) {
            configBySku[c.product_sku] = { minStock: min, maxStock: max };
          } else {
            // Sum min/max across suppliers for the same SKU at this branch
            existing.minStock += min;
            existing.maxStock += max;
          }
        }
      }

      // 3. Get latest audit entries for this branch
      const { data: auditEntries, error: aeError } = await supabase
        .from('audit_entries')
        .select('product_sku, qty, hsd, audit_date')
        .eq('branch_id', activeBranchId)
        .order('audit_date', { ascending: false });

      if (aeError) throw aeError;

      // 4. Build latest snapshot: for each sku, sum qty from the latest audit_date
      const latestBysku: Record<string, { totalQty: number; latestHsd: string | null; auditDate: string }> = {};

      if (auditEntries) {
        for (const entry of auditEntries) {
          const existing = latestBysku[entry.product_sku];
          if (!existing) {
            latestBysku[entry.product_sku] = {
              totalQty: Number(entry.qty),
              latestHsd: entry.hsd,
              auditDate: entry.audit_date,
            };
          } else if (entry.audit_date === existing.auditDate) {
            existing.totalQty += Number(entry.qty);
            if (entry.hsd && (!existing.latestHsd || entry.hsd < existing.latestHsd)) {
              existing.latestHsd = entry.hsd;
            }
          }
        }
      }

      // 5. Generate alerts
      const newAlerts: StockAlert[] = [];

      if (masterProducts) {
        for (const mp of masterProducts) {
          const snapshot = latestBysku[mp.sku];
          if (!snapshot) continue;

          const qty = snapshot.totalQty;
          const config = configBySku[mp.sku];
          const minStock = config?.minStock ?? 0;
          const maxStock = config?.maxStock ?? 0;
          // Prefer alert_days from DB, fallback to warning_days for backwards compat
          const alertDays = mp.alert_days ?? mp.warning_days ?? null;

          // ─── Stock Level Checks ────────────────────────────────────
          if (minStock > 0 && qty < minStock) {
            newAlerts.push({
              productSku: mp.sku, productName: mp.name, unit: mp.unit,
              currentQty: qty, minStock, maxStock,
              hsd: snapshot.latestHsd, auditDate: snapshot.auditDate, alertDays,
              type: 'low-stock', status: 'Thiếu hàng',
            });
          } else if (maxStock > 0 && qty > maxStock) {
            newAlerts.push({
              productSku: mp.sku, productName: mp.name, unit: mp.unit,
              currentQty: qty, minStock, maxStock,
              hsd: snapshot.latestHsd, auditDate: snapshot.auditDate, alertDays,
              type: 'over-stock', status: 'Dư hàng',
            });
          }

          // ─── Expiry Date Checks (so sánh với audit_date, KHÔNG phải today) ───
          if (snapshot.latestHsd && snapshot.auditDate) {
            const hsdDate = new Date(snapshot.latestHsd);
            const auditDateObj = new Date(snapshot.auditDate);
            const diffDays = Math.floor((hsdDate.getTime() - auditDateObj.getTime()) / (1000 * 60 * 60 * 24));

            // ĐÃ HẾT DATE: HSD <= Audit Date
            if (diffDays <= 0) {
              newAlerts.push({
                productSku: mp.sku, productName: mp.name, unit: mp.unit,
                currentQty: qty, minStock, maxStock,
                hsd: snapshot.latestHsd, auditDate: snapshot.auditDate, alertDays,
                type: 'expired', status: 'Đã hết hạn',
              });
            }
            // SẮP HẾT HẠN: audit_date < HSD <= audit_date + alert_days
            else if (alertDays && diffDays <= alertDays) {
              newAlerts.push({
                productSku: mp.sku, productName: mp.name, unit: mp.unit,
                currentQty: qty, minStock, maxStock,
                hsd: snapshot.latestHsd, auditDate: snapshot.auditDate, alertDays,
                type: 'near-expired',
                status: `Sắp hết hạn (còn ${diffDays} ngày tính từ kiểm kê)`,
              });
            }
          }
        }
      }

      const unique = Array.from(new Map(newAlerts.map(a => [a.productSku + a.type, a])).values());
      setAlerts(unique);
    } catch (err) {
      console.error('Error fetching inventory status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, [activeBranchId]);

  const expiredCount = alerts.filter(a => a.type === 'expired').length;
  const nearExpiredCount = alerts.filter(a => a.type === 'near-expired').length;
  const lowStockCount = alerts.filter(a => a.type === 'low-stock').length;
  const overStockCount = alerts.filter(a => a.type === 'over-stock').length;

  const stats = [
    { id: 'expired', label: 'Đã hết hạn', count: expiredCount, color: 'text-red-500', bg: 'bg-red-50', icon: AlertCircle },
    { id: 'near-expired', label: 'Sắp hết hạn', count: nearExpiredCount, color: 'text-orange-500', bg: 'bg-orange-50', icon: Clock },
    { id: 'low-stock', label: 'Thiếu hàng (Min)', count: lowStockCount, color: 'text-blue-500', bg: 'bg-blue-50', icon: ArrowDown },
    { id: 'over-stock', label: 'Dư hàng (Max)', count: overStockCount, color: 'text-green-500', bg: 'bg-green-50', icon: ArrowUp },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <Loader2 size={40} className="animate-spin text-[#141414]/20" />
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Tình Trạng Kho</h2>
        <button onClick={fetchAlerts}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-[#141414]/5 rounded-xl text-xs font-bold text-[#141414]/60 hover:bg-[#141414] hover:text-white transition-all">
          <RefreshCw size={14} /> Cập nhật
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map(stat => (
          <div key={stat.id} className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm hover:shadow-xl transition-all group">
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", stat.bg, stat.color)}>
              <stat.icon size={28} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30 mb-1">{stat.label}</p>
            <div className="flex items-end justify-between">
              <h3 className="text-4xl font-bold tracking-tighter">{stat.count}</h3>
              <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest">Sản phẩm</span>
            </div>
          </div>
        ))}
      </div>

      {/* Alert Table */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight px-2">Chi tiết cảnh báo</h3>
        <div className="bg-white rounded-[3rem] border border-[#141414]/5 overflow-hidden">
          {alerts.length === 0 ? (
            <div className="p-12 text-center text-[#141414]/40 font-bold">
              Không có sản phẩm nào cần chú ý. Hãy kiểm kê trước!
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#141414]/5">
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Sản phẩm</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Trạng thái</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Tồn thực tế</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Vấn đề / HSD</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Ngày Kiểm Kê</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/5">
                {alerts.map((item, idx) => (
                  <tr key={`${item.productSku}-${item.type}-${idx}`} className="hover:bg-[#F5F5F0]/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="font-bold">{item.productName}</span>
                        <span className="text-[10px] font-bold text-[#141414]/30 uppercase tracking-widest">{item.productSku}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        item.type === 'expired' ? "bg-red-50 text-red-500" :
                        item.type === 'near-expired' ? "bg-orange-50 text-orange-500" :
                        item.type === 'low-stock' ? "bg-blue-50 text-blue-500" :
                        "bg-green-50 text-green-500"
                      )}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 font-bold">
                      {item.currentQty} <span className="text-[10px] text-[#141414]/40 uppercase">{item.unit}</span>
                    </td>
                    <td className="px-8 py-6 text-[#141414]/60 font-medium text-sm">
                      {item.type === 'low-stock' && `Dưới mức ${item.minStock}`}
                      {item.type === 'over-stock' && `Vượt mức ${item.maxStock}`}
                      {(item.type === 'expired' || item.type === 'near-expired') && `HSD: ${item.hsd}`}
                    </td>
                    <td className="px-8 py-6 text-xs font-bold text-[#141414]/40">
                      {item.auditDate || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
