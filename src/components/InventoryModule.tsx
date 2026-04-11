import React, { useState } from 'react';
import {
  Trash2, Download, ClipboardCheck, Box, BarChart,
  ShoppingCart, Database, Settings
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import InventoryWaste from './InventoryWaste';
import InventoryImport from './InventoryImport';
import InventoryAudit from './InventoryAudit';
import InventoryStatus from './InventoryStatus';
import InventoryReports from './InventoryReports';
import InventoryMasterData from './InventoryMasterData';
import InventoryPO from './InventoryPO';
import BOMManager from './BOMManager';

type SubModule = 'po' | 'waste' | 'import' | 'audit' | 'status' | 'reports' | 'master' | 'bom';

interface TabConfig {
  id: SubModule;
  label: string;
  icon: React.FC<any>;
  roles: string[]; // Empty = all roles
}

const ALL_TABS: TabConfig[] = [
  { id: 'po',      label: 'Đặt Hàng',    icon: ShoppingCart,  roles: [] },
  { id: 'waste',   label: 'Nhập Hủy',     icon: Trash2,        roles: [] },
  { id: 'audit',   label: 'Kiểm Kê',      icon: ClipboardCheck, roles: [] },
  { id: 'import',  label: 'Nhập Kho',      icon: Download,      roles: [] },
  { id: 'status',  label: 'Tình Trạng',    icon: Box,           roles: ['Leader', 'Manager'] },
  { id: 'reports', label: 'Báo Cáo',       icon: BarChart,      roles: ['Leader', 'Manager'] },
  { id: 'master',  label: 'Master Data',   icon: Database,      roles: ['Manager'] },
  { id: 'bom',     label: 'Định Mức',      icon: Settings,      roles: ['Leader', 'Manager'] },
];

export default function InventoryModule({ globalBranchId }: { globalBranchId?: string }) {
  const { userData } = useAuth();
  const userRole = userData?.role || 'Staff';

  // Filter tabs by role: empty roles = visible to all or user is Admin
  const visibleTabs = ALL_TABS.filter(tab =>
    tab.roles.length === 0 || userRole === 'Admin' || tab.roles.includes(userRole)
  );

  const [activeTab, setActiveTab] = useState<SubModule>(visibleTabs[0]?.id || 'po');

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] relative">
      {/* Content Area */}
      <div className="flex-1 overflow-y-auto pb-24">
        {activeTab === 'po' && <InventoryPO globalBranchId={globalBranchId} />}
        {activeTab === 'waste' && <InventoryWaste globalBranchId={globalBranchId} />}
        {activeTab === 'import' && <InventoryImport globalBranchId={globalBranchId} />}
        {activeTab === 'audit' && <InventoryAudit globalBranchId={globalBranchId} />}
        {activeTab === 'status' && <InventoryStatus globalBranchId={globalBranchId} />}
        {activeTab === 'reports' && <InventoryReports globalBranchId={globalBranchId} />}
        {activeTab === 'master' && <InventoryMasterData />}
        {activeTab === 'bom' && <BOMManager />}
      </div>

      {/* Bottom Navigation — RBAC-filtered */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-[#141414]/5 shadow-2xl rounded-[2.5rem] p-2 flex items-center gap-0.5 z-50 max-w-[95vw] overflow-x-auto">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-2.5 rounded-[2rem] transition-all duration-300 shrink-0",
              activeTab === tab.id
                ? "bg-[#141414] text-white shadow-lg"
                : "text-[#141414]/40 hover:bg-[#141414]/5 hover:text-[#141414]"
            )}
          >
            <tab.icon size={18} />
            <span className="text-[9px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
