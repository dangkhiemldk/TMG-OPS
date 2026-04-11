import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  User,
  Hash,
  Building2,
  Shield,
  ArrowRight,
  Loader2,
  CheckCircle2,
  UserPlus
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

type AuthMode = 'login' | 'register';

interface Branch {
  id: string;
  name: string;
}

const ROLES = [
  { value: 'Staff', label: 'Nhân viên' },
  { value: 'Leader', label: 'Trưởng ca' },
  { value: 'Manager', label: 'Quản lý' },
];

const MEMBER_ID_REGEX = /^TM\d{4}$/;

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');

  // ─── Login state ───
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // ─── Register state ───
  const [regEmail, setRegEmail] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regMemberId, setRegMemberId] = useState('TM');
  const [memberIdError, setMemberIdError] = useState('');
  const [regBranch, setRegBranch] = useState('');
  const [dbBranches, setDbBranches] = useState<Branch[]>([]);
  const [regRole, setRegRole] = useState('Staff');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccess, setRegSuccess] = useState(false);

  // Load remembered email on mount & fetch branches
  useEffect(() => {
    const savedEmail = localStorage.getItem('tmg_remembered_email');
    if (savedEmail) {
      setLoginEmail(savedEmail);
      setRememberMe(true);
    }
    
    // Fetch branches from Supabase
    const fetchBranches = async () => {
      if (!isSupabaseConfigured) return;
      try {
        const { data, error } = await supabase.from('branches').select('id, name');
        if (!error && data && data.length > 0) {
          setDbBranches(data);
          setRegBranch(data[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch branches:', err);
      }
    };
    fetchBranches();
  }, []);

  // Validate member ID format on change
  const handleMemberIdChange = (value: string) => {
    // Allow typing: always starts with TM, then up to 4 digits
    const upper = value.toUpperCase();
    if (upper.length <= 6 && /^TM\d{0,4}$/.test(upper)) {
      setRegMemberId(upper);
      if (upper.length === 6 && MEMBER_ID_REGEX.test(upper)) {
        setMemberIdError('');
      } else if (upper.length > 2) {
        setMemberIdError('Định dạng: TM + 4 chữ số (VD: TM0001)');
      }
    }
  };

  // ─── Login Handler ───
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      });

      if (error) {
        if (error.message.includes('Invalid login')) {
          setLoginError('Email hoặc mật khẩu không đúng.');
        } else {
          setLoginError(error.message);
        }
        return;
      }

      // Remember me
      if (rememberMe) {
        localStorage.setItem('tmg_remembered_email', loginEmail);
      } else {
        localStorage.removeItem('tmg_remembered_email');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Đã xảy ra lỗi.');
    } finally {
      setLoginLoading(false);
    }
  };

  // ─── Register Handler ───
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    // Validate
    if (!regEmail || !regFullName || !regPassword || !regBranch) {
      setRegError('Vui lòng điền đầy đủ thông tin (cần có chi nhánh).');
      return;
    }
    if (!MEMBER_ID_REGEX.test(regMemberId)) {
      setRegError('Mã thành viên phải đúng định dạng TM + 4 chữ số (VD: TM0001).');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setRegLoading(true);
    try {
      // 1. Create auth user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: regEmail,
        password: regPassword,
        options: {
          data: {
            full_name: regFullName,
          }
        }
      });

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          setRegError('Email này đã được đăng ký. Vui lòng đăng nhập.');
        } else if (signUpError.message.includes('rate limit')) {
          setRegError('Hệ thống đang bận. Vui lòng đợi 1 phút rồi thử lại.');
        } else {
          setRegError(signUpError.message);
        }
        return;
      }

      const user = signUpData.user;
      if (!user) {
        setRegError('Không thể tạo tài khoản. Vui lòng thử lại.');
        return;
      }

      // If Supabase requires email confirmation, user.identities may be empty
      // In that case, sign up succeeded but we can't insert staff yet
      // We'll try to insert staff and handle the error gracefully
      if (signUpData.session === null && user.identities && user.identities.length === 0) {
        setRegError('Email này đã được đăng ký. Vui lòng đăng nhập.');
        return;
      }

      // 2. Create staff profile
      const rolePermissions: Record<string, string[]> = {
        'Staff': ['operations'],
        'Leader': ['operations', 'inventory'],
        'Manager': ['revenue', 'inventory', 'operations'],
      };

      const { error: staffError } = await supabase.from('staff').insert({
        id: user.id,
        employee_id: regMemberId,
        name: regFullName,
        branch_id: regBranch,
        role: regRole,
        permissions: rolePermissions[regRole] || ['operations'],
      });

      if (staffError) {
        console.error('Staff insert error:', staffError);
        setRegError('Tạo hồ sơ nhân viên thất bại: ' + staffError.message);
        return;
      }

      setRegSuccess(true);
      setTimeout(() => {
        setMode('login');
        setLoginEmail(regEmail);
        setRegSuccess(false);
        // Reset register form
        setRegEmail('');
        setRegFullName('');
        setRegMemberId('TM');
        setMemberIdError('');
        setRegPassword('');
        setRegConfirmPassword('');
        setRegRole('Staff');
        setRegBranch(dbBranches.length > 0 ? dbBranches[0].id : '');
      }, 2000);

    } catch (err: any) {
      setRegError(err.message || 'Đã xảy ra lỗi.');
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f0f] via-[#1a1a2e] to-[#16213e] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-[30%] left-[20%] w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[80px]" />
      </div>

      <div className="relative w-full max-w-md z-10">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-500/25">
            <span className="text-white font-black text-2xl">T</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">TMG Operations</h1>
          <p className="text-white/40 text-sm mt-1">Hệ thống quản lý vận hành F&B</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          {/* Tabs */}
          <div className="flex bg-white/5 rounded-2xl p-1 mb-8">
            <button
              onClick={() => { setMode('login'); setRegError(''); setRegSuccess(false); }}
              className={cn(
                "flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2",
                mode === 'login'
                  ? "bg-white text-[#141414] shadow-lg"
                  : "text-white/50 hover:text-white/80"
              )}
            >
              <Lock size={16} />
              Đăng nhập
            </button>
            <button
              onClick={() => { setMode('register'); setLoginError(''); }}
              className={cn(
                "flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2",
                mode === 'register'
                  ? "bg-white text-[#141414] shadow-lg"
                  : "text-white/50 hover:text-white/80"
              )}
            >
              <UserPlus size={16} />
              Đăng ký
            </button>
          </div>

          {/* ─── LOGIN FORM ─── */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-5 animate-in fade-in slide-in-from-left-4 duration-300">
              {/* Email */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="email"
                    placeholder="email@company.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Mật khẩu</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  >
                    {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-5 h-5 border-2 border-white/20 rounded-lg peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all flex items-center justify-center">
                      {rememberMe && <CheckCircle2 size={14} className="text-white" />}
                    </div>
                  </div>
                  <span className="text-xs text-white/50 group-hover:text-white/70 transition-colors">Ghi nhớ đăng nhập</span>
                </label>
              </div>

              {/* Error */}
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                  <p className="text-red-400 text-xs font-medium">{loginError}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl font-bold text-base hover:from-blue-600 hover:to-indigo-700 transition-all shadow-xl shadow-blue-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    Đăng nhập
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ─── REGISTER FORM ─── */}
          {mode === 'register' && !regSuccess && (
            <form onSubmit={handleRegister} className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="email"
                    placeholder="email@company.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                  />
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Họ và tên</label>
                <div className="relative">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="text"
                    placeholder="Nguyễn Văn A"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                  />
                </div>
              </div>

              {/* Member ID (manual input, TM + 4 digits) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Mã thành viên</label>
                <div className="relative">
                  <Hash size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="text"
                    value={regMemberId}
                    onChange={(e) => handleMemberIdChange(e.target.value)}
                    placeholder="TM0001"
                    maxLength={6}
                    className={cn(
                      "w-full pl-11 pr-4 py-3.5 bg-white/5 border rounded-xl text-white text-sm font-mono tracking-wider outline-none focus:bg-white/10 transition-all",
                      memberIdError && regMemberId.length > 2
                        ? "border-amber-500/50 focus:border-amber-500"
                        : MEMBER_ID_REGEX.test(regMemberId)
                          ? "border-emerald-500/50 focus:border-emerald-500"
                          : "border-white/10 focus:border-blue-500/50"
                    )}
                    required
                  />
                  {MEMBER_ID_REGEX.test(regMemberId) && (
                    <CheckCircle2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-400" />
                  )}
                </div>
                {memberIdError && regMemberId.length > 2 && !MEMBER_ID_REGEX.test(regMemberId) && (
                  <p className="text-amber-400 text-[10px] font-medium px-1">{memberIdError}</p>
                )}
                <p className="text-white/25 text-[10px] px-1">Định dạng: TM + 4 chữ số (VD: TM0001)</p>
              </div>

              {/* Branch + Role Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Chi nhánh</label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 z-10" />
                    <select
                      value={regBranch}
                      onChange={(e) => setRegBranch(e.target.value)}
                      className="w-full pl-10 pr-3 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-blue-500/50 appearance-none cursor-pointer"
                    >
                      {dbBranches.length === 0 ? (
                        <option value="" disabled className="bg-[#1a1a2e] text-white">Đang tải...</option>
                      ) : (
                        dbBranches.map(b => (
                          <option key={b.id} value={b.id} className="bg-[#1a1a2e] text-white">{b.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Bậc (Level)</label>
                  <div className="relative">
                    <Shield size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 z-10" />
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="w-full pl-10 pr-3 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-blue-500/50 appearance-none cursor-pointer"
                    >
                      {ROLES.map(r => (
                        <option key={r.value} value={r.value} className="bg-[#1a1a2e] text-white">{r.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Mật khẩu</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    placeholder="Tối thiểu 6 ký tự"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full pl-11 pr-12 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  >
                    {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 px-1">Xác nhận mật khẩu</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    placeholder="Nhập lại mật khẩu"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              {/* Error */}
              {regError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                  <p className="text-red-400 text-xs font-medium">{regError}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={regLoading}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl font-bold text-base hover:from-emerald-600 hover:to-teal-700 transition-all shadow-xl shadow-emerald-500/25 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
              >
                {regLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <UserPlus size={18} />
                    Tạo tài khoản
                  </>
                )}
              </button>
            </form>
          )}

          {/* ─── REGISTER SUCCESS ─── */}
          {mode === 'register' && regSuccess && (
            <div className="text-center space-y-4 py-8 animate-in fade-in zoom-in-95 duration-300">
              <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 size={32} className="text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Đăng ký thành công!</h3>
              <p className="text-white/50 text-sm">Đang chuyển sang trang đăng nhập...</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white/20 text-[10px] mt-6 font-bold uppercase tracking-widest">
          TMG Operations System v2.0 · Powered by Supabase
        </p>
      </div>
    </div>
  );
}
