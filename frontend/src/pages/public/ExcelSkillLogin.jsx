import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login, googleLogin, forgotPassword, resetPassword } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  GraduationCap, Lock, Mail, ArrowLeft, ArrowRight, ShieldCheck,
  ClipboardList, Printer, Award, Calendar, RefreshCw, KeyRound, X
} from 'lucide-react';

export default function ExcelSkillLogin({ mode = 'student' }) {
  const isStudent = mode === 'student';
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const { showSuccess, showError } = useToast();

  const [adminRole, setAdminRole] = useState('super_admin'); // 'super_admin' | 'partner'
  const [adminLanding, setAdminLanding] = useState('/admin/exams');
  const [studentLanding, setStudentLanding] = useState('/student/dashboard?tab=exams');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Password Reset modal (for Student)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [generatedCodeMsg, setGeneratedCodeMsg] = useState('');

  useEffect(() => {
    if (!isStudent) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [isStudent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const roleToSend = isStudent ? 'student' : adminRole;
      const res = await login({ email, password, role: roleToSend });
      authLogin(res.data);
      const userRole = res.data?.user?.role;
      showSuccess(`Welcome back, ${res.data?.user?.name || 'User'}!`);
      if (userRole === 'super_admin') {
        navigate(adminLanding);
      } else if (userRole === 'partner') {
        navigate('/partner/exams');
      } else if (userRole === 'student') {
        navigate(studentLanding);
      } else {
        navigate('/');
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setGoogleLoading(true);
    const clientId =
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      '826700849642-02q8vigu4m827qpfquefqkv36miv96l4.apps.googleusercontent.com';

    if (!window.google?.accounts?.oauth2) {
      showError('Google Sign-In is initializing. Please try again in a moment.');
      setGoogleLoading(false);
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setGoogleLoading(false);
            return;
          }
          if (tokenResponse.access_token) {
            try {
              const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              const userInfo = await userInfoRes.json();
              if (userInfo.email) {
                const res = await googleLogin({ email: userInfo.email, name: userInfo.name, role: 'student' });
                authLogin(res.data);
                showSuccess(`Welcome back, ${res.data.user.name || userInfo.name}!`);
                navigate(studentLanding);
              } else {
                showError('Could not retrieve Google email.');
              }
            } catch (err) {
              showError(err.response?.data?.message || 'No registered student account found for this Google email.');
            } finally {
              setGoogleLoading(false);
            }
          } else {
            setGoogleLoading(false);
          }
        },
        error_callback: () => setGoogleLoading(false),
      });
      client.requestAccessToken();
    } catch {
      showError('Google Sign-In failed');
      setGoogleLoading(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const res = await forgotPassword({ email: resetEmail });
      setGeneratedCodeMsg(res.data?.resetCode ? `Verification Code: ${res.data.resetCode}` : 'Verification code sent.');
      setResetStep(2);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to request reset code');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showError('Passwords do not match');
      return;
    }
    setResetLoading(true);
    try {
      await resetPassword({ email: resetEmail, code: resetCode, newPassword });
      showSuccess('Password reset successful! You can now sign in.');
      setShowResetModal(false);
    } catch (err) {
      showError(err.response?.data?.message || 'Reset failed');
    } finally {
      setResetLoading(false);
    }
  };

  const portalHighlights = isStudent
    ? [
        { icon: Calendar, title: 'Exam Schedule & Registration', desc: 'View upcoming exam dates, shifts, and register online in 1 click.' },
        { icon: Printer, title: 'Printable Admit Cards', desc: 'Download & print your official Admit Card with Roll No & Seat No.' },
        { icon: ClipboardList, title: 'Online Tests & History', desc: 'Attempt scheduled online assessments and review submission records.' },
        { icon: Award, title: 'Scorecard & Re-evaluation', desc: 'Check declared results, grades, and submit re-evaluation requests.' },
      ]
    : [
        { icon: Calendar, title: 'Schedule & Question Bank', desc: 'Create exams, set shifts/venues, and add MCQ/Subjective questions.' },
        { icon: Printer, title: 'Registration & Admit Cards', desc: 'Approve student registrations, generate Roll Nos, and publish Admit Cards.' },
        { icon: Award, title: 'Results & Manual Grading', desc: 'Grade subjective papers and declare marks & grades.' },
        { icon: RefreshCw, title: 'Re-evaluation Control', desc: 'Review student re-evaluation requests and update final scores.' },
      ];

  return (
    <div className="min-h-screen flex bg-slate-50 font-inter">
      {/* Left Branded Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#070b14] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/30 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-96 h-96 bg-cyan-500/20 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/department/excel-skill-development-center" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">Organization Unit</p>
              <h2 className="text-base font-extrabold text-white group-hover:text-cyan-200 transition-colors">
                Excel Skill Development Center
              </h2>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 my-auto max-w-lg">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-cyan-300" />
            {isStudent ? 'Student Examination & LMS Portal' : 'Admin & Examination Controller'}
          </span>

          <h1 className="text-4xl font-black tracking-tight leading-tight">
            {isStudent ? 'Student Portal Login' : 'Excel Skill Admin Login'}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {isStudent
              ? 'Access your enrolled courses, exam schedule, online registration, printable admit cards, results, and re-evaluation status.'
              : 'Manage Excel Skill Development Center operations, exam schedules, student registrations, admit cards, results, and re-evaluations.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {portalHighlights.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 space-y-1.5">
                  <Icon className="w-4 h-4 text-cyan-300" />
                  <h3 className="text-xs font-bold text-white">{item.title}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500 font-semibold">
          Synced with Organization CRM Database · Excel Skill Development Center
        </p>
      </div>

      {/* Right Login Card */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between text-xs font-bold">
            <Link
              to="/department/excel-skill-development-center"
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Excel Skill
            </Link>
            <Link
              to={
                isStudent
                  ? '/department/excel-skill-development-center/admin-login'
                  : '/department/excel-skill-development-center/student-login'
              }
              className="text-blue-600 hover:underline"
            >
              Switch to {isStudent ? 'Admin Login' : 'Student Login'} →
            </Link>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                Excel Skill Development Center
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-1">
                {isStudent ? 'Student Sign In' : 'Admin Sign In'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Use your registered CRM account credentials
              </p>
            </div>

            {!isStudent && (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setAdminRole('super_admin')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    adminRole === 'super_admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => setAdminRole('partner')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    adminRole === 'partner' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Center / Partner Admin
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isStudent ? 'Registered Email / Phone' : 'Admin Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isStudent ? 'student@example.com' : 'admin@liliorg.in'}
                    className="input-field pl-10 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                  {isStudent && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setResetStep(1);
                        setShowResetModal(true);
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10 text-sm"
                  />
                </div>
              </div>

              {isStudent ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Open After Login</label>
                  <select
                    value={studentLanding}
                    onChange={(e) => setStudentLanding(e.target.value)}
                    className="input-field text-xs"
                  >
                    <option value="/student/dashboard?tab=exams">Exam Suite (Schedule, Admit Card, Results)</option>
                    <option value="/student/dashboard">Full Student Dashboard (Courses, Attendance, Fees)</option>
                  </select>
                </div>
              ) : adminRole === 'super_admin' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Open After Login</label>
                  <select
                    value={adminLanding}
                    onChange={(e) => setAdminLanding(e.target.value)}
                    className="input-field text-xs"
                  >
                    <option value="/admin/exams">Examination Suite (Schedule, Admit Cards, Results)</option>
                    <option value="/admin/departments">Excel Skill Department Manager</option>
                    <option value="/admin/dashboard">Super Admin Executive Dashboard</option>
                  </select>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : isStudent ? 'Sign In to Student Portal' : 'Sign In to Admin Panel'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {isStudent && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="px-3 text-[11px] font-bold text-slate-400 uppercase">OR</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google Account'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-600" /> Reset Student Password
              </h3>
              <button type="button" onClick={() => setShowResetModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            {resetStep === 1 ? (
              <form onSubmit={handleRequestResetCode} className="space-y-3">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter registered email"
                  className="input-field text-sm"
                />
                <button type="submit" disabled={resetLoading} className="btn-primary w-full text-xs py-2.5">
                  {resetLoading ? 'Sending...' : 'Send Reset Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-3">
                {generatedCodeMsg && <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2 rounded-lg">{generatedCodeMsg}</p>}
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter verification code"
                  className="input-field text-sm"
                />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  className="input-field text-sm"
                />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="input-field text-sm"
                />
                <button type="submit" disabled={resetLoading} className="btn-primary w-full text-xs py-2.5">
                  {resetLoading ? 'Resetting...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
