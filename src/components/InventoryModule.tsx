import React, { useState } from 'react';
import { 
  Trash2, 
  Download, 
  ClipboardCheck, 
  Box, 
  BarChart,
  Search,
  Plus,
  Minus,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Calendar
} from 'lucide-react';
import { cn } from '../lib/utils';
import InventoryWaste from './InventoryWaste';
import InventoryImport from './InventoryImport';
import InventoryAudit from './InventoryAudit';
import InventoryStatus from './InventoryStatus';
import InventoryReports from './InventoryReports';

type SubModule = 'waste' | 'import' | 'audit' | 'status' | 'reports';

export default function InventoryModule() {
  const [activeTab, setActiveTab] = useState<SubModule>('status');

  const tabs = [
    { id: 'waste', label: 'Nhập Hủy', icon: Trash2 },
    { id: 'import', label: 'Nhập Kho', icon: Download },
    { id: 'audit', label: 'Kiểm Kê', icon: ClipboardCheck },
    { id: 'status', label: 'Tình Trạng', icon: Box },
    { id: 'reports', label: 'Báo Cáo', icon: BarChart },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] relative">
      {/* Content Area */}
      <div className="flex-1 overflow-y-auto pb-24">
        {activeTab === 'waste' && <InventoryWaste />}
        {activeTab === 'import' && <InventoryImport />}
        {activeTab === 'audit' && <InventoryAudit />}
        {activeTab === 'status' && <InventoryStatus />}
        {activeTab === 'reports' && <InventoryReports />}
      </div>

      {/* Bottom Navigation (Mobile-first feel) */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-[#141414]/5 shadow-2xl rounded-[2.5rem] p-2 flex items-center gap-1 z-50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as SubModule)}
            className={cn(
              "flex flex-col items-center gap-1 px-6 py-3 rounded-[2rem] transition-all duration-300",
              activeTab === tab.id 
                ? "bg-[#141414] text-white shadow-lg" 
                : "text-[#141414]/40 hover:bg-[#141414]/5 hover:text-[#141414]"
            )}
          >
            <tab.icon size={20} />
            <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
