import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getNotifications, markAllNotificationsRead, getOrgHomepagePublic } from '../../api';
import OrgLogo from '../../components/OrgLogo';
import LeadPipelineWorkspace from '../../components/LeadPipelineWorkspace';
import {
  PhoneCall, LogOut, Bell, Layers, AlertTriangle, CalendarCheck,
  Flame, RefreshCw, Plus, Menu, X
} from 'lucide-react';

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [orgSettings, setOrgSettings] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeQueue, setActiveQueue] = useState('');
  const [openAddNonce, setOpenAddNonce] = useState(0);
  const [meta, setMeta] = useState({ stats: null });

  useEffect(() => {
    getNotifications().then((r) => setNotifications(r.data.notifications || [])).catch(() => {});
    getOrgHomepagePublic().then((r) => setOrgSettings(r.data.homepage?.settings)).catch(() => {});
  }, []);

  const unread = notifications.filter((n) => !n.isRead).length;
  const stats = meta.stats;
  const isSalesExec = user?.staffType === 'sales_executive';

  const handleLogout = () => {
    localStorage.removeItem('staff_token');
    localStorage.removeItem('staff_user');
    logout();
    navigate('/staff/login');
  };

  const selectQueue = (q) => {
    setActiveQueue(q);
    setSidebarOpen(false);
  };

  const navItems = [
    { id: 'all', label: 'My Assigned Leads', icon: Layers, queue: '', badge: stats?.grandTotal ?? null },
    { id: 'overdue', label: 'Overdue Calls', icon: AlertTriangle, queue: 'overdue', badge: stats?.overdueFollowUps ?? null, badgeColor: (stats?.overdueFollowUps || 0) > 0 ? 'bg-rose-500 text-white' : undefined },
    { id: 'today', label: 'Due Today', icon: CalendarCheck, queue: 'today', badge: stats?.todayDueFollowUps ?? null, badgeColor: 'bg-indigo-600 text-white' },
    { id: 'hot', label: 'Hot Leads', icon: Flame, queue: 'hot', badge: stats?.priorities?.hot ?? null },
    { id: 'reenq', label: 'Re-Enquired', icon: RefreshCw, queue: 're_enquired', badge: stats?.reEnquiredCount ?? null },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Toggle Staff Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <OrgLogo logo={orgSettings?.logo} fallback={PhoneCall} className="w-8 h-8 bg-emerald-600" iconClass="w-4 h-4 text-white" />
          <span className="font-bold text-sm truncate">
            {isSalesExec ? 'Sales Executive' : 'Telecaller'} Desk
          </span>
        </div>
        <button onClick={handleLogout} className="p-2 rounded-lg bg-rose-600/90 text-white text-xs font-bold">
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Sidebar */}
      <aside
        className={`w-64 bg-slate-900 text-white min-h-screen flex flex-col fixed top-0 left-0 bottom-0 z-50 transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <OrgLogo logo={orgSettings?.logo} fallback={PhoneCall} className="w-10 h-10 bg-emerald-600 border border-emerald-400/30" iconClass="w-5 h-5 text-white" />
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-black truncate">{orgSettings?.orgName || 'Organization'}</h1>
              <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider truncate">
                {isSalesExec ? 'Sales Closer Desk' : 'Telecaller Desk'}
              </p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-500">Work Queues</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeQueue === item.queue;
              return (
                <button
                  key={item.id}
                  onClick={() => selectQueue(item.queue)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== null && item.badge !== undefined && (
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-800 text-slate-300'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-500">Quick Actions</p>
            <button
              onClick={() => {
                setOpenAddNonce((n) => n + 1);
                setSidebarOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add Walk-in / Call Lead</span>
            </button>
          </div>
        </nav>

        {/* Notifications + User Footer */}
        <div className="px-3 py-3 border-t border-slate-800 flex items-center gap-2 relative bg-slate-950/40">
          <button
            onClick={() => {
              setShowNotifs(!showNotifs);
              if (!showNotifs && unread > 0) {
                markAllNotificationsRead().catch(() => {});
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
              }
            }}
            className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center text-white">
                {unread}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute bottom-full left-2 mb-2 w-72 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-3 z-50 max-h-80 overflow-y-auto space-y-2">
              <p className="text-xs font-black uppercase text-slate-500 px-1">Lead Notifications</p>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No notifications</p>
              ) : (
                notifications.slice(0, 12).map((n) => (
                  <div key={n._id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <p className="font-bold text-slate-900">{n.title}</p>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name}</p>
            <p className="text-[10px] text-slate-400 truncate">{isSalesExec ? 'Sales Executive' : 'Telecaller'}</p>
          </div>
          <button onClick={handleLogout} className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
        <LeadPipelineWorkspace
          mode="staff"
          user={user}
          controlledQueue={activeQueue}
          onQueueChange={setActiveQueue}
          openAddNonce={openAddNonce}
          onStatsSync={setMeta}
        />
      </main>
    </div>
  );
}
