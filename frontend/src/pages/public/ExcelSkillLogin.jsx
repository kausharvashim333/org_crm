import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { DEFAULT_UNIT, getUnitByPath, getUnitByHost } from '../../config/units';
import { excelSkillLogin, forgotPassword, resetPassword, getPublicDepartmentBySlug, getOrgHomepagePublic } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  GraduationCap, Lock, Mail, ArrowLeft, ArrowRight, ShieldCheck,
  ClipboardList, Printer, Award, Calendar, RefreshCw, KeyRound, X, Share2, Home
} from 'lucide-react';

export default function ExcelSkillLogin({ mode = 'student' }) {
  const isStudent = mode === 'student';
  const unit = getUnitByPath() || DEFAULT_UNIT;
  const hostUnit = getUnitByHost();
  const unitHome = hostUnit ? '/' : `/department/${unit.slug}`;
  const mainSiteUrl = hostUnit ? 'https://liliorg.in/' : '/';
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const { showSuccess, showError } = useToast();

  const [deptLogo, setDeptLogo] = useState('');
  const [deptName, setDeptName] = useState(unit.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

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
    let active = true;
    const fixUrl = (url) => {
      if (!url || typeof url !== 'string' || url.trim() === '' || url === 'undefined') return '';
      if (url.startsWith('/uploads/')) return `/api${url}`;
      return url;
    };
    Promise.all([
      getPublicDepartmentBySlug(unit.slug).catch(() => null),
      getOrgHomepagePublic().catch(() => null),
    ]).then(([deptRes, orgRes]) => {
      if (!active) return;
      const dept = deptRes?.data?.department;
      const orgLogo = orgRes?.data?.homepage?.settings?.logo || orgRes?.data?.homepage?.branding?.logo || '/logo.png';
      setDeptLogo(fixUrl(dept?.logo) || fixUrl(orgLogo));
      if (dept?.name) setDeptName(dept.name);
    });
    return () => { active = false; };
  }, [unit.slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await excelSkillLogin({
        email,
        password,
        mode: isStudent ? 'student' : 'admin',
      });
      authLogin(res.data);
      showSuccess(`Welcome, ${res.data?.user?.name || 'User'}!`);
      if (isStudent) {
        navigate(`${unit.pathPrefix}/student/dashboard`);
      } else {
        navigate(`${unit.pathPrefix}/admin/dashboard`);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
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
        { icon: ClipboardList, title: 'Online Tests & Courses', desc: 'Attempt scheduled online assessments and access your courses.' },
        { icon: Award, title: 'Scorecard & Re-evaluation', desc: 'Check declared results, grades, and submit re-evaluation requests.' },
      ]
    : [
        { icon: Share2, title: 'Private + Selective Sharing', desc: `${unit.shortName} data stays private; share only selected records to Super Admin.` },
        { icon: Calendar, title: 'Exam Schedule & Admit Cards', desc: 'Create exams, approve registrations, generate Roll Nos, and publish Admit Cards.' },
        { icon: Award, title: 'Results & Re-evaluation', desc: 'Declare marks, grade papers, and review student re-evaluation requests.' },
        { icon: RefreshCw, title: 'Students, Courses & Fees', desc: `Dedicated portal for ${unit.shortName} students, courses, fees, and certificates.` },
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
          <Link to={unitHome} className="flex items-center gap-3 group">
            {deptLogo ? (
              <div className="w-12 h-12 rounded-2xl bg-white p-1.5 flex items-center justify-center shadow-lg overflow-hidden shrink-0">
                <img
                  src={deptLogo}
                  alt={deptName}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    const img = e.target;
                    if (!img.dataset.retried && deptLogo.includes('/uploads/') && !deptLogo.startsWith('/api/')) {
                      img.dataset.retried = 'true';
                      img.src = `/api${deptLogo.substring(deptLogo.indexOf('/uploads/'))}`;
                    } else {
                      setDeptLogo('');
                    }
                  }}
                />
              </div>
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shrink-0">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">Dedicated Unit Portal</p>
              <h2 className="text-base font-extrabold text-white group-hover:text-cyan-200 transition-colors">
                {deptName}
              </h2>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 my-auto max-w-lg">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-cyan-300" />
            {isStudent ? `${unit.shortName} Student Portal` : `${unit.shortName} Dedicated Admin Panel`}
          </span>

          <h1 className="text-4xl font-black tracking-tight leading-tight">
            {isStudent ? `${unit.shortName} Student Login` : `${unit.shortName} Admin Login`}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {isStudent
              ? `Dedicated portal for ${unit.shortName} students: Courses, Exam Schedule, Online Registration, Printable Admit Cards, Results & Re-evaluation.`
              : `Dedicated isolated Admin Panel for ${unit.name}. Manage unit records privately and share only selected data with the Super Admin Panel.`}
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
          {unit.name} · Isolated Unit Portal
        </p>
      </div>

      {/* Right Login Card */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-3">
              <Link
                to={unitHome}
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-4 h-4" /> {unit.shortName} Page
              </Link>
              <span className="text-slate-300">|</span>
              {hostUnit ? (
                <a
                  href={mainSiteUrl}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
                >
                  <Home className="w-3.5 h-3.5" /> Main Website
                </a>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
                >
                  <Home className="w-3.5 h-3.5" /> Main Website
                </Link>
              )}
            </div>
            <Link
              to={isStudent ? `${unit.pathPrefix}/admin-login` : `${unit.pathPrefix}/student-login`}
              className="text-blue-600 hover:underline"
            >
              Switch to {isStudent ? 'Admin Login' : 'Student Login'} →
            </Link>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3.5">
              {deptLogo ? (
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                  src={deptLogo}
                  alt={deptName}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    const img = e.target;
                    if (!img.dataset.retried && deptLogo.includes('/uploads/') && !deptLogo.startsWith('/api/')) {
                      img.dataset.retried = 'true';
                      img.src = `/api${deptLogo.substring(deptLogo.indexOf('/uploads/'))}`;
                    } else {
                      setDeptLogo('');
                    }
                  }}
                />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
              )}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  {deptName}
                </span>
                <h2 className="text-2xl font-black text-slate-900 leading-tight">
                  {isStudent ? 'Student Sign In' : 'Unit Admin Sign In'}
                </h2>
              </div>
            </div>
            <p className="text-xs text-slate-500 -mt-3">
              {isStudent
                ? `Sign in with your ${unit.shortName} Student ID, Email, or Phone`
                : `Sign in to the dedicated ${unit.shortName} Admin Portal`}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isStudent ? 'Email / Phone / Student ID' : 'Admin Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isStudent ? `${unit.codePrefix}-2026-0001 or email` : unit.adminEmailHint}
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

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl hover:opacity-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-60"
                style={{ backgroundColor: unit.themeColor }}
              >
                <span>
                  {loading
                    ? 'Signing in...'
                    : isStudent
                    ? `Open ${unit.shortName} Student Portal`
                    : `Open ${unit.shortName} Admin Portal`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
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
