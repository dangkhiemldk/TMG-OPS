import React, { useState } from 'react';
import { 
  User as UserIcon, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ArrowRight,
  LogOut,
  ClipboardCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { auth } from '../firebase';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { useAuth } from '../contexts/AuthContext';

type ShiftState = 'login' | 'check-in' | 'on-shift' | 'check-out';

export default function ShiftManager() {
  const { user, loading } = useAuth();
  const [state, setState] = useState<ShiftState>(user ? 'check-in' : 'login');
  const [employeeId, setEmployeeId] = useState('');
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setState('check-in');
    } catch (err) {
      setError('Failed to login with Google');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setState('login');
  };

  if (loading) return <div className="flex items-center justify-center p-12"><div className="w-8 h-8 border-4 border-[#141414] border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      {state === 'login' && (
        <div className="bg-white p-12 rounded-[2.5rem] border border-[#141414]/5 shadow-2xl space-y-8 text-center">
          <div className="space-y-2">
            <div className="w-16 h-16 bg-[#141414] text-white rounded-2xl flex items-center justify-center mx-auto mb-6">
              <UserIcon size={32} />
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-[#141414]/40 text-sm">Sign in with your Google account to start your shift</p>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full py-4 bg-white border-2 border-[#141414] text-[#141414] rounded-2xl font-bold text-lg hover:bg-[#141414] hover:text-white transition-all flex items-center justify-center gap-3"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" referrerPolicy="no-referrer" />
            Sign in with Google
          </button>
          
          {error && (
            <div className="flex items-center justify-center gap-2 text-red-500 text-xs font-bold">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}

      {state === 'check-in' && (
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight">Shift Setup</h2>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-[10px] font-bold uppercase rounded-full">Pre-shift Checklist</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">Branch</label>
                <select className="w-full p-3 bg-[#F5F5F0] rounded-xl font-medium outline-none">
                  <option>District 1 - Flagship</option>
                  <option>District 3 - QSR</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">Layout</label>
                <select className="w-full p-3 bg-[#F5F5F0] rounded-xl font-medium outline-none">
                  <option>Front of House</option>
                  <option>Kitchen</option>
                  <option>Cashier</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-bold">Required Tasks</h3>
              {[
                "Uniform & Grooming check",
                "Station 5S (Cleanliness)",
                "Equipment functional check",
                "Handover notes reviewed"
              ].map((task, i) => (
                <label key={i} className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl cursor-pointer group hover:bg-[#141414]/5 transition-colors">
                  <input type="checkbox" className="w-5 h-5 rounded-lg border-2 border-[#141414]/20 checked:bg-[#141414] transition-all" />
                  <span className="font-medium text-sm">{task}</span>
                </label>
              ))}
            </div>

            <button
              onClick={() => setState('on-shift')}
              className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:bg-[#141414]/90 transition-all"
            >
              Confirm & Start
            </button>
          </div>
        </div>
      )}

      {state === 'on-shift' && (
        <div className="space-y-8">
          <div className="bg-[#141414] text-white p-12 rounded-[3rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-bold uppercase tracking-widest opacity-60">Active Shift</span>
                </div>
                <span className="text-xs font-mono opacity-40">ID: SH-2024-001</span>
              </div>

              <div className="space-y-2">
                <p className="text-sm opacity-60">Time Elapsed</p>
                <h3 className="text-6xl font-bold tracking-tighter tabular-nums">04:22:15</h3>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/10">
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Employee</p>
                  <p className="font-bold">{user?.displayName || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Station</p>
                  <p className="font-bold">Cashier - D1</p>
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
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#141414]/5 shadow-xl space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Shift Handover</h2>
            <ClipboardCheck size={24} className="text-[#141414]/20" />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold">Closing Checklist</h3>
            {[
              "Cash drawer reconciled",
              "Station cleaned & 5S",
              "Supplies restocked",
              "Equipment powered off"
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
              placeholder="Any issues or notes for the next shift?"
              className="w-full p-4 bg-[#F5F5F0] rounded-2xl min-h-[120px] outline-none focus:ring-2 focus:ring-[#141414] transition-all"
            />
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleLogout}
              className="flex-1 py-4 bg-[#F5F5F0] text-[#141414] rounded-2xl font-bold text-lg hover:bg-[#141414]/5 transition-all"
            >
              Logout
            </button>
            <button
              onClick={() => setState('login')}
              className="flex-[2] py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:bg-[#141414]/90 transition-all"
            >
              Complete Handover
            </button>
          </div>
        </div>
      )}

      {/* Manager Overview Matrix */}
      <div className="mt-12 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold tracking-tight">Branch Overview</h3>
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
            <div className="p-4 text-center text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 border-r border-[#141414]/5">Shift 1</div>
            <div className="p-4 text-center text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Shift 2</div>
          </div>
          {[
            { name: 'Front of House', s1: 'done', s2: 'active' },
            { name: 'Kitchen', s1: 'done', s2: 'empty' },
            { name: 'Cashier', s1: 'done', s2: 'active' },
          ].map((row) => (
            <div key={row.name} className="grid grid-cols-3 border-b border-[#141414]/5 last:border-0">
              <div className="p-4 border-r border-[#141414]/5 text-xs font-bold">{row.name}</div>
              <div className="p-4 border-r border-[#141414]/5 flex justify-center">
                {row.s1 === 'done' && <div className="w-6 h-6 bg-green-500 rounded-lg" />}
              </div>
              <div className="p-4 flex justify-center">
                {row.s2 === 'active' && <div className="w-6 h-6 bg-orange-500 rounded-lg animate-pulse" />}
                {row.s2 === 'empty' && <div className="w-6 h-6 bg-[#F5F5F0] rounded-lg" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
