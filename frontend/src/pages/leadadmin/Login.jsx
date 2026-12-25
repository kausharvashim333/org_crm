import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login, getOrgHomepagePublic } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import OrgLogo from '../../components/OrgLogo';
import { ShieldCheck, Lock, Mail, ArrowLeft, Layers } from 'lucide-react';

export default function LeadAdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const { showError } = useToast();
  const [orgSettings, setOrgSettings] = useState(null);

  useEffect(() => {
    getOrgHomepagePublic().then((res) => setOrgSettings(res.data.homepage?.settings)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login({ email, password });
      const role = res.data?.user?.role;
      if (!['lead_admin', 'super_admin'].includes(role)) {
        showError('Only Lead Assignment Admin or Super Admin accounts can access this panel');
        setLoading(false);
        return;
      }
      if (role === 'lead_admin') {
        authLogin(res.data);
      } else {
        localStorage.setItem('lead_admin_token', res.data.token);
        localStorage.setItem('lead_admin_user', JSON.stringify(res.data.user));
        authLogin(res.data);
      }
      navigate('/lead-admin/dashboard');
    } catch (error) {
      showError(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white font-inter">
      <div className="hidden md:flex md:w-1/2 lg:w-3/5 bg-slate-950 flex-col justify-between p-12 text-white relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600 rounded-full mix-blend-screen filter blur-[120px] opacity-25" />
        <div className="flex items-center gap-3 z-10">
          <OrgLogo logo={orgSettings?.logo} fallback={Layers} className="w-12 h-12 bg-indigo-600/25 border border-indigo-400/40" iconClass="w-6 h-6 text-indigo-300" />
          <span className="font-extrabold text-xl tracking-wide uppercase">
            {orgSettings?.orgName || 'Lili Organization'} — Lead Assignment Desk
          </span>
        </div>
        <div className="z-10 max-w-lg my-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-xs font-bold text-indigo-200">
            <ShieldCheck className="w-4 h-4" /> Dedicated Lead Routing & Assignment Panel
          </div>
          <h1 className="text-4xl font-black leading-tight">
            Assign Leads, Balance Workloads & Track Conversions
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Central hub for Lead Managers to assign incoming enquiries to Telecallers & Sales Executives, monitor overdue follow-ups, import campaign CSVs, and configure Round-Robin auto-assignment.
          </p>
        </div>
        <div className="z-10 text-xs text-slate-400">
          Telecaller / Sales Staff? <Link to="/staff/login" className="text-indigo-400 font-bold hover:underline">Go to Staff Login →</Link>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-6">
              <ArrowLeft className="w-4 h-4" /> Back to Website
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <OrgLogo logo={orgSettings?.logo} fallback={Layers} className="w-11 h-11 bg-slate-900 border border-slate-200" iconClass="w-5 h-5 text-white" />
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{orgSettings?.orgName || 'Lili Organization'}</p>
                <h2 className="text-2xl font-black text-slate-900 leading-tight">Lead Assignment Admin Login</h2>
              </div>
            </div>
            <p className="text-sm text-slate-500">Sign in with your Lead Admin or Super Admin credentials</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10"
                  placeholder="leadadmin@organization.com"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 font-bold">
              {loading ? 'Signing in...' : 'Open Lead Assignment Panel'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
