import React, { useState, useEffect } from 'react';
import { Search, Edit3, Save, X, Loader2, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { Role } from '../types';

interface StaffRow {
  id: string;
  employee_id: string;
  name: string;
  role: Role;
  branch_id: string;
  branch_name?: string;
  permissions: string[];
}

interface BranchOption {
  id: string;
  name: string;
}

export default function AdminUsers() {
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Edit forms
  const [editRole, setEditRole] = useState<Role>('Staff');
  const [editBranch, setEditBranch] = useState('');
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const ALL_PERMISSIONS = ['revenue', 'inventory', 'operations', 'admin'];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [staffRes, branchRes] = await Promise.all([
      supabase.from('staff').select('*, branches(name)').order('name'),
      supabase.from('branches').select('id, name').order('name'),
    ]);

    if (staffRes.data) {
      setStaffList(staffRes.data.map((s: any) => ({
        id: s.id, 
        employee_id: s.employee_id, 
        name: s.name, 
        role: s.role,
        branch_id: s.branch_id, 
        branch_name: s.branches?.name,
        permissions: s.permissions || [],
      })));
    }
    if (branchRes.data) setBranches(branchRes.data);
    setLoading(false);
  };

  const startEdit = (staff: StaffRow) => {
    setEditingId(staff.id);
    setEditRole(staff.role);
    setEditBranch(staff.branch_id || '');
    setEditPerms([...staff.permissions]);
  };

  const togglePerm = (perm: string) => {
    setEditPerms(prev => prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]);
  };

  const handleSave = async () => {
    if (!editingId) return;
    setSaving(true);
    const { error } = await supabase.from('staff')
      .update({ role: editRole, branch_id: editBranch || null, permissions: editPerms })
      .eq('id', editingId);
      
    if (error) { 
      alert('Lỗi: ' + error.message); 
    } else { 
      await fetchData(); 
      setEditingId(null); 
    }
    setSaving(false);
  };

  const filtered = staffList.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.employee_id.toLowerCase().includes(search.toLowerCase()) ||
    (s.branch_name && s.branch_name.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 size={32} className="animate-spin text-[#141414]/20" /></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Danh sách Nhân sự toàn hệ thống ({staffList.length})</h2>
        <div className="relative w-64">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/20" size={16} />
          <input type="text" placeholder="Tìm theo tên, mã NV..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-[#141414]/5 rounded-2xl text-sm font-bold outline-none" />
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-[#141414]/5 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b-2 border-[#141414]/5">
              <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Mã NV</th>
              <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Họ Tên</th>
              <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Chi Nhánh</th>
              <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Vị Trí (Role)</th>
              <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">Quyền (Permissions)</th>
              <th className="py-4 px-6 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141414]/5">
            {filtered.map(s => (
              <tr key={s.id} className="hover:bg-[#F5F5F0]/50 transition-colors">
                <td className="py-4 px-6 font-mono text-xs font-bold text-blue-600">{s.employee_id}</td>
                <td className="py-4 px-6 font-bold text-[#141414]">{s.name}</td>
                <td className="py-4 px-6 font-medium text-[#141414]/70">{s.branch_name || <span className="text-red-400 italic">Chưa map</span>}</td>
                <td className="py-4 px-6">
                  <span className={cn("px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide",
                    s.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                    s.role === 'Manager' ? 'bg-blue-100 text-blue-700' :
                    s.role === 'Leader' ? 'bg-amber-100 text-amber-700' :
                    'bg-[#141414]/5 text-[#141414]/60'
                  )}>{s.role}</span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex gap-1.5 flex-wrap">
                    {s.permissions.map(p => (
                      <span key={p} className="px-1.5 py-0.5 bg-[#141414]/5 rounded text-[9px] font-bold uppercase tracking-wider text-[#141414]/50">{p}</span>
                    ))}
                  </div>
                </td>
                <td className="py-4 px-6 text-right">
                  <button onClick={() => startEdit(s)} className="p-2 hover:bg-[#141414]/5 rounded-xl transition-colors group">
                    <Edit3 size={16} className="text-[#141414]/40 group-hover:text-blue-600" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[100]" onClick={() => setEditingId(null)}>
          <div className="bg-white rounded-[2rem] p-8 w-full max-w-lg shadow-2xl space-y-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold tracking-tight">Chỉnh sửa Phân Quyền</h3>
              <button onClick={() => setEditingId(null)} className="p-2 hover:bg-[#141414]/5 rounded-xl transition-colors"><X size={18} /></button>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Vị trí (Database Role)</label>
                <select value={editRole} onChange={e => setEditRole(e.target.value as Role)}
                  className="w-full px-4 py-3.5 bg-[#F5F5F0] rounded-xl font-bold outline-none border border-transparent focus:border-[#141414]/20 transition-all">
                  {['Staff', 'Leader', 'Manager', 'Admin'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <p className="text-[10px] text-[#141414]/40">Quyết định các logic rẽ nhánh cấp dữ liệu (ví dụ: Staff không thấy tab Báo cáo).</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Chi Nhánh</label>
                <select value={editBranch} onChange={e => setEditBranch(e.target.value)}
                  className="w-full px-4 py-3.5 bg-[#F5F5F0] rounded-xl font-bold outline-none border border-transparent focus:border-[#141414]/20 transition-all">
                  <option value="">-- Chọn Chi nhánh --</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Module cho phép truy cập</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_PERMISSIONS.map(perm => {
                    const isActive = editPerms.includes(perm);
                    return (
                      <button key={perm} onClick={() => togglePerm(perm)}
                        className={cn("px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5",
                          isActive
                            ? "bg-[#141414] text-white border-[#141414] shadow-md shadow-[#141414]/20"
                            : "bg-white text-[#141414]/40 border-[#141414]/10 hover:border-[#141414]/30"
                        )}>
                        {isActive && <Check size={12} />}
                        {perm}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[#141414]/40 mt-2">Ví dụ: Phải có quyền `admin` mới hiển thị được Menu Quản trị Hệ Thống.</p>
              </div>
            </div>

            <button onClick={handleSave} disabled={saving}
              className="w-full py-4 mt-4 bg-[#141414] text-white rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-black active:scale-[0.98] transition-all shadow-xl">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu Thiết Lập
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
