import { useState } from 'react';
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
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

export default function DataEntry() {
  const { user } = useAuth();
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['food']);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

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

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setSaveStatus('idle');
    
    const path = 'cashReports';
    try {
      await addDoc(collection(db, path), {
        ...formData,
        branchId: 'd1-flagship', // Hardcoded for demo
        date: new Date().toISOString().split('T')[0],
        shift: 'Ca 2',
        cashierName: user.displayName,
        cashierUid: user.uid,
        createdAt: serverTimestamp(),
        checklistCompleted: true
      });
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      setSaveStatus('error');
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups(prev => 
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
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
            <PaymentInput icon={Banknote} label="Cash" />
            <PaymentInput icon={CreditCard} label="Credit Card" />
            <PaymentInput icon={Banknote} label="Bank Transfer" />
            <PaymentInput icon={Wallet} label="E-Wallet (Momo/Zalo)" />
            <PaymentInput icon={Truck} label="GrabFood" />
            <PaymentInput icon={Truck} label="ShopeeFood" />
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
            <ProductGroup 
              id="food" 
              name="Main Dishes" 
              isExpanded={expandedGroups.includes('food')}
              onToggle={() => toggleGroup('food')}
              items={['Phở Bò', 'Cơm Tấm', 'Bún Chả']}
            />
            <ProductGroup 
              id="drinks" 
              name="Beverages" 
              isExpanded={expandedGroups.includes('drinks')}
              onToggle={() => toggleGroup('drinks')}
              items={['Cà Phê Sữa', 'Trà Đào', 'Nước Suối']}
            />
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

function PaymentInput({ icon: Icon, label }: { icon: any, label: string }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40 flex items-center gap-2">
        <Icon size={12} />
        {label}
      </label>
      <input 
        type="number" 
        placeholder="0"
        className="w-full p-4 bg-[#F5F5F0] rounded-2xl font-bold outline-none focus:ring-2 focus:ring-[#141414] transition-all"
      />
    </div>
  );
}

function MetricInput({ icon: Icon, label, value, onChange }: { icon: any, label: string, value: number, onChange: (val: number) => void }) {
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

function ProductGroup({ id, name, items, isExpanded, onToggle }: any) {
  return (
    <div className="border border-[#141414]/5 rounded-2xl overflow-hidden">
      <button 
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between bg-[#F5F5F0]/50 hover:bg-[#F5F5F0] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm">{name}</span>
          <span className="text-[10px] px-2 py-0.5 bg-[#141414]/5 rounded-full font-bold opacity-40">Total: 0</span>
        </div>
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      
      {isExpanded && (
        <div className="p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase opacity-30">Group Revenue</span>
            <input type="number" placeholder="0" className="text-right font-bold text-sm outline-none w-24" />
          </div>
          <div className="space-y-2">
            {items.map((item: string) => (
              <div key={item} className="flex items-center justify-between py-2 border-b border-[#141414]/5 last:border-0">
                <span className="text-sm font-medium">{item}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] opacity-40">Qty:</span>
                  <input type="number" placeholder="0" className="w-12 text-right font-bold outline-none bg-[#F5F5F0] rounded p-1 text-xs" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
