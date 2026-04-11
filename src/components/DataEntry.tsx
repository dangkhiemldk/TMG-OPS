import React, { useState } from 'react';
import { 
  Save, 
  ChevronDown, 
  ChevronUp, 
  CreditCard, 
  Banknote, 
  Wallet, 
  Truck,
  Users,
  Receipt,
  Trash2,
  Star,
  MessageSquare,
  Clock,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { CashReport } from '../types';

// ─── Types ──────────────────────────────────────────────────────────────────

interface PaymentInputProps {
  key?: React.Key;
  icon: React.ElementType;
  label: string;
  paymentKey: string;
  value: number;
  onChange: (key: string, val: number) => void;
}

interface ProductGroupProps {
  key?: React.Key;
  id: string;
  name: string;
  items: string[];
  isExpanded: boolean;
  onToggle: () => void;
  groupRevenue: number;
  productQtys: Record<string, number>;
  onGroupRevenueChange: (groupId: string, val: number) => void;
  onProductQtyChange: (groupId: string, productName: string, val: number) => void;
}

interface MetricInputProps {
  icon: React.ElementType;
  label: string;
  value: number;
  onChange: (val: number) => void;
}

// Payment method keys (deterministic)
const PAYMENT_METHODS: { key: string; label: string; icon: React.ElementType }[] = [
  { key: 'cash',     label: 'Cash',                 icon: Banknote },
  { key: 'card',     label: 'Credit Card',           icon: CreditCard },
  { key: 'transfer', label: 'Bank Transfer',         icon: Banknote },
  { key: 'ewallet',  label: 'E-Wallet (Momo/Zalo)', icon: Wallet },
  { key: 'grab',     label: 'GrabFood',              icon: Truck },
  { key: 'shopee',   label: 'ShopeeFood',            icon: Truck },
];

const PRODUCT_GROUPS = [
  { id: 'food',   name: 'Main Dishes',  items: ['Phở Bò', 'Cơm Tấm', 'Bún Chả'] },
  { id: 'drinks', name: 'Beverages',    items: ['Cà Phê Sữa', 'Trà Đào', 'Nước Suối'] },
];

export default function DataEntry() {
  const { user, userData } = useAuth();
  const { addRecord: addCashReport } = useSupabaseRealtime<CashReport>('cash_reports');
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['food']);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // ─── Form state ───────────────────────────────────────────────────────────
  const [formData, setFormData] = useState({
    manualTotal: 0,
    pax: 0,
    billCount: 0,
    manHours: 0,
    wasteCost: 0,
    feedbackCount: 0,
    googleStars5: 0,
    changeFundActual: 0,
    pettyCashRemaining: 0,
    pettyCashSpent: 0,
  });

  // Payments: controlled, key → amount
  const [payments, setPayments] = useState<Record<string, number>>(
    Object.fromEntries(PAYMENT_METHODS.map(m => [m.key, 0]))
  );

  // Product sales: groupId → { revenue, products: { productName → qty } }
  const [groupRevenues, setGroupRevenues] = useState<Record<string, number>>({});
  const [productQtys, setProductQtys] = useState<Record<string, Record<string, number>>>({});

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handlePaymentChange = (key: string, val: number) => {
    setPayments(prev => ({ ...prev, [key]: val }));
  };

  const handleGroupRevenueChange = (groupId: string, val: number) => {
    setGroupRevenues(prev => ({ ...prev, [groupId]: val }));
  };

  const handleProductQtyChange = (groupId: string, productName: string, val: number) => {
    setProductQtys(prev => ({
      ...prev,
      [groupId]: { ...(prev[groupId] ?? {}), [productName]: val }
    }));
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups(prev => 
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!user || !userData) return;
    setIsSaving(true);
    setSaveStatus('idle');
    
    // Flatten productSales across all groups
    const productSales: Record<string, number> = {};
    for (const [groupId, qtys] of Object.entries(productQtys)) {
      for (const [productName, qty] of Object.entries(qtys)) {
        productSales[`${groupId}__${productName}`] = qty;
      }
    }

    const path = 'cashReports';
    try {
      await addCashReport({
        ...formData,
        branchId: userData.branchId,
        date: new Date().toISOString().split('T')[0],
        shift: 'Ca 2',
        cashierName: user.displayName || 'Unknown',
        payments,
        productSales,
        groupSales: groupRevenues,
        checklistCompleted: true
      });
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      setSaveStatus('error');
      console.error('Lỗi khi lưu báo cáo:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Operations & Cash */}
      <div className="lg:col-span-7 space-y-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold tracking-tight">Payments & Reconciliation</h3>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-[#141414] text-white text-[10px] font-bold rounded">CA 2</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PAYMENT_METHODS.map(method => (
              <PaymentInput
                key={method.key}
                icon={method.icon}
                label={method.label}
                paymentKey={method.key}
                value={payments[method.key]}
                onChange={handlePaymentChange}
              />
            ))}
          </div>

          <div className="pt-6 border-t border-[#141414]/5">
            <div className="flex items-center justify-between p-4 bg-[#141414] text-white rounded-2xl">
              <span className="font-bold">Manual Total (Chốt sổ)</span>
              <input 
                type="number" 
                placeholder="0"
                value={formData.manualTotal || ''}
                onChange={(e) => setFormData({ ...formData, manualTotal: Number(e.target.value) })}
                className="bg-transparent text-right font-bold text-xl outline-none w-32 placeholder:text-white/20"
              />
            </div>
          </div>
        </section>

        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Operational Metrics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricInput 
              icon={Users} 
              label="Pax" 
              value={formData.pax} 
              onChange={(val) => setFormData({ ...formData, pax: val })} 
            />
            <MetricInput 
              icon={Receipt} 
              label="Bills" 
              value={formData.billCount} 
              onChange={(val) => setFormData({ ...formData, billCount: val })} 
            />
            <MetricInput 
              icon={Clock} 
              label="Man Hours" 
              value={formData.manHours} 
              onChange={(val) => setFormData({ ...formData, manHours: val })} 
            />
            <MetricInput 
              icon={Trash2} 
              label="Waste Cost" 
              value={formData.wasteCost} 
              onChange={(val) => setFormData({ ...formData, wasteCost: val })} 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MetricInput 
              icon={MessageSquare} 
              label="Feedbacks" 
              value={formData.feedbackCount} 
              onChange={(val) => setFormData({ ...formData, feedbackCount: val })} 
            />
            <MetricInput 
              icon={Star} 
              label="Google 5★" 
              value={formData.googleStars5} 
              onChange={(val) => setFormData({ ...formData, googleStars5: val })} 
            />
          </div>
        </section>

        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm space-y-6">
          <h3 className="text-xl font-bold tracking-tight">Fund Control</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Change Fund (Két)</p>
              <div className="flex items-center justify-between p-4 bg-[#F5F5F0] rounded-2xl">
                <span className="text-sm opacity-60">System: 500,000</span>
                <input 
                  type="number" 
                  placeholder="Actual" 
                  value={formData.changeFundActual || ''}
                  onChange={(e) => setFormData({ ...formData, changeFundActual: Number(e.target.value) })}
                  className="bg-transparent text-right font-bold outline-none w-24" 
                />
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Petty Cash</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-4 bg-[#F5F5F0] rounded-2xl">
                  <span className="text-sm opacity-60">Remaining</span>
                  <input 
                    type="number" 
                    placeholder="0" 
                    value={formData.pettyCashRemaining || ''}
                    onChange={(e) => setFormData({ ...formData, pettyCashRemaining: Number(e.target.value) })}
                    className="bg-transparent text-right font-bold outline-none w-24" 
                  />
                </div>
                <div className="flex items-center justify-between p-4 bg-[#F5F5F0] rounded-2xl">
                  <span className="text-sm opacity-60">Spent (with bills)</span>
                  <input 
                    type="number" 
                    placeholder="0" 
                    value={formData.pettyCashSpent || ''}
                    onChange={(e) => setFormData({ ...formData, pettyCashSpent: Number(e.target.value) })}
                    className="bg-transparent text-right font-bold outline-none w-24" 
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Product Sales */}
      <div className="lg:col-span-5 space-y-8">
        <section className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-sm flex flex-col h-full">
          <h3 className="text-xl font-bold tracking-tight mb-6">Product Sales</h3>
          
          <div className="flex-1 space-y-4 overflow-y-auto max-h-[600px] pr-2">
            {PRODUCT_GROUPS.map(group => (
              <ProductGroup 
                key={group.id}
                id={group.id}
                name={group.name}
                isExpanded={expandedGroups.includes(group.id)}
                onToggle={() => toggleGroup(group.id)}
                items={group.items}
                groupRevenue={groupRevenues[group.id] ?? 0}
                productQtys={productQtys[group.id] ?? {}}
                onGroupRevenueChange={handleGroupRevenueChange}
                onProductQtyChange={handleProductQtyChange}
              />
            ))}
          </div>

          <div className="mt-8 pt-8 border-t border-[#141414]/5 space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold">Shift Handover Checklist</h4>
              {['Area Cleaned', 'Trash Removed', 'Stock Counted'].map((item, i) => (
                <label key={i} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-[#141414]/20" />
                  <span className="text-sm font-medium">{item}</span>
                </label>
              ))}
            </div>

            <button 
              onClick={handleSave}
              disabled={isSaving}
              className={cn(
                "w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all",
                saveStatus === 'success' ? "bg-green-500 text-white" :
                saveStatus === 'error' ? "bg-red-500 text-white" :
                "bg-[#141414] text-white hover:scale-[1.02]"
              )}
            >
              {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
              {saveStatus === 'success' ? 'Report Saved!' : 
               saveStatus === 'error' ? 'Error Saving' : 
               'Save Report'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function PaymentInput({ icon: Icon, label, paymentKey, value, onChange }: PaymentInputProps) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40 flex items-center gap-2">
        <Icon size={12} />
        {label}
      </label>
      <input 
        type="number" 
        placeholder="0"
        value={value || ''}
        onChange={(e) => onChange(paymentKey, Number(e.target.value))}
        className="w-full p-4 bg-[#F5F5F0] rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
      />
    </div>
  );
}

function MetricInput({ icon: Icon, label, value, onChange }: MetricInputProps) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40 flex items-center gap-2">
        <Icon size={12} />
        {label}
      </label>
      <input 
        type="number" 
        placeholder="0"
        value={value || ''}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full p-3 bg-[#F5F5F0] rounded-xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
      />
    </div>
  );
}

function ProductGroup({ 
  id, name, items, isExpanded, onToggle, 
  groupRevenue, productQtys, 
  onGroupRevenueChange, onProductQtyChange 
}: ProductGroupProps) {
  const totalQty = Object.values(productQtys).reduce((s, v) => s + v, 0);

  return (
    <div className="border border-[#141414]/5 rounded-2xl overflow-hidden">
      <button 
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between bg-[#F5F5F0]/50 hover:bg-[#F5F5F0] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm">{name}</span>
          <span className="text-[10px] px-2 py-0.5 bg-[#141414]/5 rounded-full font-bold opacity-40">
            Total qty: {totalQty}
          </span>
        </div>
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      
      {isExpanded && (
        <div className="p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase opacity-30">Group Revenue</span>
            <input 
              type="number" 
              placeholder="0" 
              value={groupRevenue || ''}
              onChange={(e) => onGroupRevenueChange(id, Number(e.target.value))}
              className="text-right font-bold text-sm outline-none w-24 bg-[#F5F5F0] rounded p-1"
            />
          </div>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item} className="flex items-center justify-between py-2 border-b border-[#141414]/5 last:border-0">
                <span className="text-sm font-medium">{item}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] opacity-40">Qty:</span>
                  <input 
                    type="number" 
                    placeholder="0" 
                    value={productQtys[item] || ''}
                    onChange={(e) => onProductQtyChange(id, item, Number(e.target.value))}
                    className="w-12 text-right font-bold outline-none bg-[#F5F5F0] rounded p-1 text-xs" 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
