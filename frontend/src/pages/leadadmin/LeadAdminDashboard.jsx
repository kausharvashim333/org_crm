import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getOrgHomepagePublic } from '../../api';
import OrgLogo from '../../components/OrgLogo';
import LeadPipelineWorkspace from '../../components/LeadPipelineWorkspace';
import { Layers, LogOut, Users } from 'lucide-react';

export default function LeadAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orgSettings, setOrgSettings] = useState(null);

  useEffect(() => {
    getOrgHomepagePublic().then((r) => setOrgSettings(r.data.homepage?.settings)).catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('lead_admin_token');
    localStorage.removeItem('lead_admin_user');
    logout();
    navigate('/lead-admin/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OrgLogo logo={orgSettings?.logo} fallback={Layers} className="w-10 h-10 bg-indigo-600" iconClass="w-5 h-5 text-white" />
            <div>
              <h1 className="text-sm font-black tracking-wide">
                {orgSettings?.orgName ? `${orgSettings.orgName} — Lead Admin Desk` : 'Lead Assignment Admin Panel'}
              </h1>
              <p className="text-[11px] text-slate-400">
                Signed in as <span className="text-white font-semibold">{user?.name}</span> ({user?.role})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {user?.role === 'super_admin' && (
              <Link to="/admin/dashboard" className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">
                Super Admin Panel
              </Link>
            )}
            <Link to="/staff/login" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold">
              <Users className="w-3.5 h-3.5" /> Staff Portal
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold">
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        <LeadPipelineWorkspace mode="lead_admin" user={user} />
      </main>
    </div>
  );
}
