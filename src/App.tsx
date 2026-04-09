import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  BarChart3, 
  PieChart, 
  Settings, 
  Menu, 
  X, 
  ChevronRight,
  TrendingUp,
  Package,
  Activity,
  User,
  LogOut,
  Lock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { cn } from './lib/utils';
import ShiftManager from './components/ShiftManager';
import DataEntry from './components/DataEntry';
import Dashboard from './components/Dashboard';
import ProductReport from './components/ProductReport';
import SystemReport from './components/SystemReport';
import GrowthComparison from './components/GrowthComparison';
import InventoryModule from './components/InventoryModule';
import { useAuth } from './contexts/AuthContext';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';

type ModuleId = 
  | 'shift-manager' 
  | 'data-entry' 
  | 'dashboard' 
  | 'product-report' 
  | 'system-report' 
  | 'growth-comparison'
  | 'inventory';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: any;
  category: 'Revenue' | 'Inventory' | 'Operations';
  permission: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'shift-manager', label: 'Shift Manager', icon: Activity, category: 'Operations', permission: 'operations' },
  { id: 'data-entry', label: 'Cash Report', icon: ClipboardList, category: 'Revenue', permission: 'revenue' },
  { id: 'dashboard', label: 'Branch Dashboard', icon: LayoutDashboard, category: 'Revenue', permission: 'revenue' },
  { id: 'product-report', label: 'Product Performance', icon: PieChart, category: 'Revenue', permission: 'revenue' },
  { id: 'system-report', label: 'System Overview', icon: BarChart3, category: 'Revenue', permission: 'revenue' },
  { id: 'growth-comparison', label: 'Growth Comparison', icon: TrendingUp, category: 'Revenue', permission: 'revenue' },
  { id: 'inventory', label: 'Inventory Management', icon: Package, category: 'Inventory', permission: 'inventory' },
];

export default function App() {
  const { user, loading } = useAuth();
  const [activeModule, setActiveModule] = useState<ModuleId>('shift-manager');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [employeeId, setEmployeeId] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>(['Revenue', 'Inventory', 'Operations']);

  // Mock permissions for now - in real app, fetch from Firestore 'users' collection
  const userPermissions = ['operations', 'revenue', 'inventory']; 

  const handleEmployeeAuth = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, we would verify this employeeId against the Firestore user document
    if (employeeId === 'TMG888') { 
      setIsAuthorized(true);
      setAuthError('');
    } else {
      setAuthError('Invalid Employee ID. Try TMG888');
    }
  };

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  if (loading) return (
    <div className="min-h-screen bg-[#F5F5F0] flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-[#141414] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!user || !isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex items-center justify-center p-6">
        <div className="bg-white p-12 rounded-[3rem] border border-[#141414]/5 shadow-2xl max-w-md w-full space-y-8">
          <div className="text-center space-y-2">
            <div className="w-20 h-20 bg-[#141414] text-white rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-xl">
              <Lock size={40} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">TMG Access</h1>
            <p className="text-[#141414]/40 text-sm">Please enter your credentials to continue</p>
          </div>

          <form onSubmit={handleEmployeeAuth} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 px-2">Employee ID</label>
              <input 
                type="text" 
                placeholder="Enter ID (e.g. TMG888)"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full px-6 py-4 bg-[#F5F5F0] rounded-2xl font-bold text-lg outline-none focus:ring-2 focus:ring-[#141414] transition-all"
              />
              {authError && <p className="text-red-500 text-[10px] font-bold px-2 uppercase">{authError}</p>}
            </div>

            {!user ? (
              <div className="pt-4">
                <ShiftManager /> {/* This handles Google Login */}
              </div>
            ) : (
              <button 
                type="submit"
                className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:scale-[1.02] transition-all shadow-lg"
              >
                Access System
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  const filteredNav = NAV_ITEMS.filter(item => userPermissions.includes(item.permission));

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans selection:bg-[#141414] selection:text-white">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed left-0 top-0 h-full bg-white border-r border-[#141414]/5 transition-all duration-500 z-50",
          isSidebarOpen ? "w-80" : "w-20"
        )}
      >
        <div className="p-6 flex items-center justify-between">
          {isSidebarOpen && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#141414] rounded-xl flex items-center justify-center text-white font-bold text-xl">T</div>
              <span className="font-bold tracking-tighter text-xl">TMG Report</span>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-[#141414]/5 rounded-xl transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="mt-8 px-4 space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
          {['Revenue', 'Inventory', 'Operations'].map((cat) => {
            const items = filteredNav.filter(i => i.category === cat);
            if (items.length === 0) return null;
            const isExpanded = expandedCats.includes(cat);
            
            return (
              <div key={cat} className="space-y-2">
                {isSidebarOpen && (
                  <button 
                    onClick={() => toggleCat(cat)}
                    className="w-full flex items-center justify-between px-4"
                  >
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/30">{cat}</h3>
                    {isExpanded ? <ChevronUp size={12} className="opacity-30" /> : <ChevronDown size={12} className="opacity-30" />}
                  </button>
                )}
                {(!isSidebarOpen || isExpanded) && (
                  <div className="space-y-1">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setActiveModule(item.id)}
                        className={cn(
                          "w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 group",
                          activeModule === item.id 
                            ? "bg-[#141414] text-white shadow-lg shadow-[#141414]/10" 
                            : "hover:bg-[#141414]/5 text-[#141414]/60 hover:text-[#141414]"
                        )}
                      >
                        <item.icon size={22} className={cn(
                          "shrink-0 transition-transform duration-500",
                          activeModule === item.id ? "scale-110" : "group-hover:scale-110"
                        )} />
                        {isSidebarOpen && (
                          <span className="font-bold text-sm tracking-tight flex-1 text-left">{item.label}</span>
                        )}
                        {isSidebarOpen && activeModule === item.id && <ChevronRight size={16} className="opacity-40" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User Profile */}
        <div className="absolute bottom-0 left-0 w-full p-6 border-t border-[#141414]/5 bg-white">
          <div className={cn("flex items-center gap-4", !isSidebarOpen && "justify-center")}>
            <div className="w-10 h-10 bg-[#F5F5F0] rounded-full flex items-center justify-center overflow-hidden border border-[#141414]/5">
              {user.photoURL ? (
                <img src={user.photoURL} alt="User" referrerPolicy="no-referrer" />
              ) : (
                <User size={20} className="text-[#141414]/40" />
              )}
            </div>
            {isSidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{user.displayName}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">ID: {employeeId}</p>
              </div>
            )}
            {isSidebarOpen && (
              <button 
                onClick={() => {
                  signOut(auth);
                  setIsAuthorized(false);
                }}
                className="p-2 hover:bg-red-50 text-red-500 rounded-xl transition-colors"
              >
                <LogOut size={18} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "transition-all duration-500 min-h-screen",
        isSidebarOpen ? "pl-80" : "pl-20"
      )}>
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-[#141414]/5 sticky top-0 z-40 px-12 flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tighter">
              {NAV_ITEMS.find(i => i.id === activeModule)?.label}
            </h2>
            <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">
              <span>Branch: D1 Flagship</span>
              <span className="w-1 h-1 bg-[#141414]/20 rounded-full" />
              <span>Accounting Period: April 2026</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Current Date</p>
              <p className="font-bold">Thu, 09 Apr 2026</p>
            </div>
            <button className="p-3 bg-white border border-[#141414]/5 rounded-2xl hover:shadow-md transition-all">
              <Settings size={20} className="text-[#141414]/40" />
            </button>
          </div>
        </header>

        <div className="p-12 max-w-7xl mx-auto">
          {activeModule === 'shift-manager' && <ShiftManager />}
          {activeModule === 'data-entry' && <DataEntry />}
          {activeModule === 'dashboard' && <Dashboard />}
          {activeModule === 'product-report' && <ProductReport />}
          {activeModule === 'system-report' && <SystemReport />}
          {activeModule === 'growth-comparison' && <GrowthComparison />}
          {activeModule === 'inventory' && <InventoryModule />}
        </div>
      </main>
    </div>
  );
}
