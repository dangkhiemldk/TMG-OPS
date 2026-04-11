import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ArrowRight,
  LogOut,
  ClipboardCheck,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useSupabaseRealtime } from '../hooks/useSupabaseRealtime';
import { ShiftLog, Shift } from '../types';

type ShiftState = 'check-in' | 'on-shift' | 'check-out';

const SHIFTS: Shift[] = ['Ca 1', 'Ca 2'];
const LAYOUTS = ['Front of House', 'Kitchen', 'Cashier'];

export default function ShiftManager() {
  const { user, userData, loading } = useAuth();
  
  const [state, setState] = useState<ShiftState>('check-in');
  const [selectedShift, setSelectedShift] = useState<Shift>('Ca 1');
  const [selectedLayout, setSelectedLayout] = useState(LAYOUTS[0]);
  const [activeShiftLogId, setActiveShiftLogId] = useState<string | null>(null);
  
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState('00:00:00');
  const [isSaving, setIsSaving] = useState(false);
  const [notes, setNotes] = useState('');
  
  const { data: rawShiftLogs, addRecord: addShiftLog, updateRecord: updateShiftLog } = useSupabaseRealtime<ShiftLog>('shift_logs', { branchId: userData?.branchId });

  const shiftLogs = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return rawShiftLogs.filter(l => l.date === todayStr);
  }, [rawShiftLogs]);

  // Auto-restore active shift if exists but didn't checkout
  useEffect(() => {
    const myActiveLog = shiftLogs.find(l => l.staffId === user?.uid && !l.checkOutTime);
    if (myActiveLog && state === 'check-in') {
      setActiveShiftLogId(myActiveLog.id as string);
      setCheckInTime(new Date(myActiveLog.checkInTime));
      setSelectedLayout(myActiveLog.layout);
      setSelectedShift(myActiveLog.shift as Shift);
      setState('on-shift');
    }
  }, [shiftLogs, user?.uid, state]);


  const handleCheckIn = async () => {
    if (!user || !userData) return;
    setIsSaving(true);
    
    try {
      const now = new Date();
      // Simple logic for checkInStatus based on time could be added here
      const status = 'On-time'; 
      const todayStr = now.toISOString().split('T')[0];

      const payload = {
        date: todayStr,
        branchId: userData.branchId,
        staffId: user.uid,
        staffName: user.displayName || 'Unknown',
        shift: selectedShift,
        layout: selectedLayout,
        checkInTime: now.toISOString(),
        checkInStatus: status as 'On-time' | 'Late'
      };

      const docRef = await addShiftLog(payload);
      
      setCheckInTime(now);
      setActiveShiftLogId(docRef[0]?.id); // Supabase returns array
      setState('on-shift');
    } catch (error) {
      console.error('Lỗi check-in', error);
      alert('Lỗi check-in');
    } finally {
      setIsSaving(false);
    }
  };

  // Timer logic
  useEffect(() => {
    if (state !== 'on-shift' || !checkInTime) return;

    const interval = setInterval(() => {
      const now = new Date();
      const diff = now.getTime() - checkInTime.getTime();
      
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      
      setElapsedTime(
        `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [state, checkInTime]);

  const handleCheckOut = async () => {
    if (!activeShiftLogId) return;
    setIsSaving(true);
    
    try {
      await updateShiftLog(activeShiftLogId, {
        checkOutTime: new Date().toISOString(),
        checkOutStatus: 'Completed',
        notes: notes
      });

      setState('check-in');
      setCheckInTime(null);
      setActiveShiftLogId(null);
      setElapsedTime('00:00:00');
      setNotes('');
      alert('Giao ca thành công!');
    } catch (error) {
      console.error('Lỗi check-out', error);
      alert('Lỗi check-out');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="w-8 h-8 border-4 border-[#141414] border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      {state === 'check-in' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight">Shift Setup</h2>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-[10px] font-bold uppercase rounded-full">Pre-shift Checklist</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">Ca làm việc</label>
                <select 
                  value={selectedShift}
                  onChange={(e) => setSelectedShift(e.target.value as Shift)}
                  className="w-full p-3 bg-[#F5F5F0] rounded-xl font-medium outline-none border border-transparent focus:border-[#141414]/20"
                >
                  {SHIFTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">Vị trí (Layout)</label>
                <select 
                  value={selectedLayout}
                  onChange={(e) => setSelectedLayout(e.target.value)}
                  className="w-full p-3 bg-[#F5F5F0] rounded-xl font-medium outline-none border border-transparent focus:border-[#141414]/20"
                >
                  {LAYOUTS.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-bold">Required Tasks</h3>
              {[
                "Đồng phục chỉnh tề, tác phong gọn gàng",
                "Khu vực làm việc đáp ứng tiêu chuẩn 5S",
                "Kiểm tra tình trạng hoạt động thiết bị",
                "Đọc kỹ và nắm bắt sổ bàn giao ca trước"
              ].map((task, i) => (
                <label key={i} className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl cursor-pointer group hover:bg-[#141414]/5 transition-colors">
                  <input type="checkbox" className="w-5 h-5 rounded-lg border-2 border-[#141414]/20 checked:bg-[#141414] transition-all" />
                  <span className="font-medium text-sm">{task}</span>
                </label>
              ))}
            </div>

            <button
              onClick={handleCheckIn}
              disabled={isSaving}
              className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:bg-[#141414]/90 transition-all flex items-center justify-center gap-2"
            >
              {isSaving ? <Loader2 size={20} className="animate-spin" /> : null}
              Confirm & Start Check-in
            </button>
          </div>
        </div>
      )}

      {state === 'on-shift' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-[#141414] text-white p-12 rounded-[3rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-bold uppercase tracking-widest opacity-60">Active Shift</span>
                </div>
                <span className="text-xs font-mono opacity-40">ID: {activeShiftLogId?.slice(0, 8)}</span>
              </div>

              <div className="space-y-2">
                <p className="text-sm opacity-60">Time Elapsed</p>
                <h3 className="text-6xl font-bold tracking-tighter tabular-nums">{elapsedTime}</h3>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/10">
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Employee</p>
                  <p className="font-bold">{user?.displayName || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Station</p>
                  <p className="font-bold">{selectedLayout}</p>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setState('check-out')}
            className="w-full py-6 bg-white border-2 border-[#141414] text-[#141414] rounded-[2rem] font-bold text-xl hover:bg-[#141414] hover:text-white transition-all flex items-center justify-center gap-3 group"
          >
            <LogOut size={24} className="group-hover:-translate-x-1 transition-transform" />
            Finish Shift & Handover
          </button>
        </div>
      )}

      {state === 'check-out' && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Shift Handover</h2>
            <ClipboardCheck size={24} className="text-[#141414]/20" />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold">Closing Checklist</h3>
            {[
              "Thu dọn khu vực làm việc",
              "Bàn giao quỹ tiền mặt (nếu có)",
              "Tắt thiết bị và đèn điện không cần thiết",
              "Vứt rác và thay bao rác mới"
            ].map((task, i) => (
              <label key={i} className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl cursor-pointer group hover:bg-[#141414]/5 transition-colors">
                <input type="checkbox" className="w-5 h-5 rounded-lg border-2 border-[#141414]/20 checked:bg-[#141414] transition-all" />
                <span className="font-medium text-sm">{task}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">Handover Notes</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Có sự cố bàn ghế, thiết bị hỏng hay lưu ý gì cho ca sau không?"
              className="w-full p-4 bg-[#F5F5F0] rounded-2xl min-h-[120px] outline-none focus:ring-2 focus:ring-[#141414] transition-all"
            />
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setState('on-shift')}
              className="flex-1 py-4 bg-[#F5F5F0] text-[#141414] rounded-2xl font-bold text-lg hover:bg-[#141414]/5 transition-all"
            >
              Back
            </button>
            <button
              onClick={handleCheckOut}
              disabled={isSaving}
              className="flex-[2] flex items-center justify-center gap-2 py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:bg-[#141414]/90 transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={20} className="animate-spin" /> : null}
              Complete Handover
            </button>
          </div>
        </div>
      )}

      {/* Manager Overview Matrix */}
      <div className="mt-12 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold tracking-tight">Branch Overview (Today)</h3>
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full" />
              <span className="text-[10px] font-bold opacity-40 uppercase">Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full" />
              <span className="text-[10px] font-bold opacity-40 uppercase">In Progress</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-[#141414]/5 shadow-sm overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#141414]/5 bg-[#F5F5F0]/50">
            <div className="p-4 border-r border-[#141414]/5" />
            <div className="p-4 text-center text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 border-r border-[#141414]/5">Ca 1</div>
            <div className="p-4 text-center text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Ca 2</div>
          </div>
          {LAYOUTS.map((layout) => {
            const shift1Log = shiftLogs.find(l => l.layout === layout && l.shift === 'Ca 1');
            const shift2Log = shiftLogs.find(l => l.layout === layout && l.shift === 'Ca 2');

            const getStatus = (log?: ShiftLog) => {
              if (!log) return 'empty';
              if (log.checkOutTime) return 'done';
              return 'active';
            };

            const s1 = getStatus(shift1Log);
            const s2 = getStatus(shift2Log);

            return (
              <div key={layout} className="grid grid-cols-3 border-b border-[#141414]/5 last:border-0">
                <div className="p-4 border-r border-[#141414]/5 text-xs font-bold">{layout}</div>
                <div className="p-4 border-r border-[#141414]/5 flex justify-center">
                  {s1 === 'done' && <div className="w-6 h-6 bg-green-500 rounded-lg group relative"><span className="absolute top-8 w-24 left-1/2 -translate-x-1/2 text-[10px] hidden group-hover:block bg-black text-white p-1 rounded text-center">{shift1Log?.staffName}</span></div>}
                  {s1 === 'active' && <div className="w-6 h-6 bg-orange-500 rounded-lg animate-pulse" />}
                  {s1 === 'empty' && <div className="w-6 h-6 bg-[#F5F5F0] rounded-lg" />}
                </div>
                <div className="p-4 flex justify-center">
                  {s2 === 'done' && <div className="w-6 h-6 bg-green-500 rounded-lg group relative"><span className="absolute top-8 w-24 left-1/2 -translate-x-1/2 text-[10px] hidden group-hover:block bg-black text-white p-1 rounded text-center">{shift2Log?.staffName}</span></div>}
                  {s2 === 'active' && <div className="w-6 h-6 bg-orange-500 rounded-lg animate-pulse" />}
                  {s2 === 'empty' && <div className="w-6 h-6 bg-[#F5F5F0] rounded-lg" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
