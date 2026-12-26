import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getOrgHomepagePublic } from '../../api';
import OrgLogo from '../../components/OrgLogo';
import LeadPipelineWorkspace from '../../components/LeadPipelineWorkspace';
import {
  Layers, LogOut, Users, BarChart3, Award, Bell, AlertTriangle,
  CalendarCheck, Flame, RefreshCw, Plus, Upload, Menu, X, PhoneCall,
  ShieldCheck, Sliders
} from 'lucide-react';

export default function LeadAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orgSettings, setOrgSettings] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeSection, setActiveSection] = useState('leads'); // leads | reports | telecaller_progress | team
  const [activeQueue, setActiveQueue] = useState(''); // '' | unassigned | overdue | today | hot | re_enquired
  const [openAddNonce, setOpenAddNonce] = useState(0);
  const [openImportNonce, setOpenImportNonce] = useState(0);
  const [meta, setMeta] = useState({ stats: null, teamCount: 0, autoAssignEnabled: false });

  useEffect(() => {
    getOrgHomepagePublic().then((r) => setOrgSettings(r.data.homepage?.settings)).catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('lead_admin_token');
    localStorage.removeItem('lead_admin_user');
    logout();
    navigate('/lead-admin/login');
  };

  const selectLeadQueue = (q) => {
    setActiveSection('leads');
    setActiveQueue(q);
    setSidebarOpen(false);
  };

  const selectSection = (sec) => {
    setActiveSection(sec);
    setSidebarOpen(false);
  };

  const stats = meta.stats;

  const navGroups = [
    {
      title: 'Lead Operations',
      items: [
        {
          id: 'q-all',
          label: 'All Leads & Pipeline',
          icon: Layers,
          badge: stats?.grandTotal ?? null,
          active: activeSection === 'leads' && activeQueue === '',
          onClick: () => selectLeadQueue(''),
        },
        {
          id: 'q-unassigned',
          label: 'Unassigned Pool',
          icon: Bell,
          badge: stats?.unassignedCount ?? null,
          badgeColor: (stats?.unassignedCount || 0) > 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300',
          active: activeSection === 'leads' && activeQueue === 'unassigned',
          onClick: () => selectLeadQueue('unassigned'),
        },
        {
          id: 'q-overdue',
          label: 'Overdue Calls (SLA)',
          icon: AlertTriangle,
          badge: stats?.overdueFollowUps ?? null,
          badgeColor: (stats?.overdueFollowUps || 0) > 0 ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300',
          active: activeSection === 'leads' && activeQueue === 'overdue',
          onClick: () => selectLeadQueue('overdue'),
        },
        {
          id: 'q-today',
          label: 'Due Today',
          icon: CalendarCheck,
          badge: stats?.todayDueFollowUps ?? null,
          badgeColor: 'bg-indigo-600 text-white',
          active: activeSection === 'leads' && activeQueue === 'today',
          onClick: () => selectLeadQueue('today'),
        },
        {
          id: 'q-hot',
          label: 'Hot Leads',
          icon: Flame,
          badge: stats?.priorities?.hot ?? null,
          active: activeSection === 'leads' && activeQueue === 'hot',
          onClick: () => selectLeadQueue('hot'),
        },
        {
          id: 'q-reenq',
          label: 'Re-Enquired Leads',
          icon: RefreshCw,
          badge: stats?.reEnquiredCount ?? null,
          active: activeSection === 'leads' && activeQueue === 're_enquired',
          onClick: () => selectLeadQueue('re_enquired'),
        },
      ],
    },
    {
      title: 'Reports & Analytics',
      items: [
        {
          id: 'sec-reports',
          label: 'Executive Reports',
          icon: BarChart3,
          active: activeSection === 'reports',
          onClick: () => selectSection('reports'),
        },
        {
          id: 'sec-telecallers',
          label: 'Telecallers & Sales Report',
          icon: Award,
          badge: meta.teamCount || null,
          active: activeSection === 'telecaller_progress',
          onClick: () => selectSection('telecaller_progress'),
        },
      ],
    },
    {
      title: 'Team & Tools',
      items: [
        {
          id: 'sec-team',
          label: 'Team & Routing Rules',
          icon: Sliders,
          badge: meta.autoAssignEnabled ? 'ON' : 'OFF',
          badgeColor: meta.autoAssignEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400',
          active: activeSection === 'team',
          onClick: () => selectSection('team'),
        },
        {
          id: 'act-add',
          label: 'Add Walk-in Lead',
          icon: Plus,
          active: false,
          onClick: () => {
            setOpenAddNonce((n) => n + 1);
            setSidebarOpen(false);
          },
        },
        {
          id: 'act-import',
          label: 'Bulk Import CSV',
          icon: Upload,
          active: false,
          onClick: () => {
            setOpenImportNonce((n) => n + 1);
            setSidebarOpen(false);
          },
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Toggle Lead Admin Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <OrgLogo logo={orgSettings?.logo} fallback={Layers} className="w-8 h-8 bg-indigo-600" iconClass="w-4 h-4 text-white" />
          <span className="font-bold text-sm truncate">
            {orgSettings?.orgName ? `${orgSettings.orgName} Lead Desk` : 'Lead Admin Desk'}
          </span>
        </div>
        <button onClick={handleLogout} className="p-2 rounded-lg bg-rose-600/90 text-white text-xs font-bold">
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`w-64 bg-slate-900 text-white min-h-screen flex flex-col fixed top-0 left-0 bottom-0 z-50 transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <OrgLogo logo={orgSettings?.logo} fallback={Layers} className="w-10 h-10 bg-indigo-600 border border-indigo-400/30" iconClass="w-5 h-5 text-white" />
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-black truncate">{orgSettings?.orgName || 'Organization'}</h1>
              <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider truncate">Lead Admin Desk</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {navGroups.map((grp) => (
            <div key={grp.title} className="space-y-1">
              <p className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-500">
                {grp.title}
              </p>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={item.onClick}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      item.active
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                        item.active
                          ? 'bg-white/20 text-white'
                          : item.badgeColor || 'bg-slate-800 text-slate-300'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Portal Links */}
          <div className="space-y-1 pt-2 border-t border-slate-800">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-500">Portals</p>
            <Link
              to="/staff/login"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
            >
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Telecaller / Staff Login</span>
            </Link>
            {user?.role === 'super_admin' && (
              <Link
                to="/admin/dashboard"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Super Admin Panel</span>
              </Link>
            )}
          </div>
        </nav>

        {/* User Footer */}
        <div className="px-3 py-3 border-t border-slate-800 flex items-center justify-between gap-2 bg-slate-950/40">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name}</p>
            <p className="text-[10px] text-slate-400 capitalize truncate">{(user?.role || '').replace('_', ' ')}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className="flex-1 md:ml-64 p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
        <LeadPipelineWorkspace
          mode="lead_admin"
          user={user}
          controlledSection={activeSection}
          onSectionChange={setActiveSection}
          controlledQueue={activeQueue}
          onQueueChange={setActiveQueue}
          openAddNonce={openAddNonce}
          openImportNonce={openImportNonce}
          onStatsSync={setMeta}
        />
      </main>
    </div>
  );
}
