import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getNotifications, markAllNotificationsRead, getOrgHomepagePublic } from '../../api';
import OrgLogo from '../../components/OrgLogo';
import LeadPipelineWorkspace from '../../components/LeadPipelineWorkspace';
import { PhoneCall, LogOut, Bell } from 'lucide-react';

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [orgSettings, setOrgSettings] = useState(null);

  useEffect(() => {
    getNotifications().then((r) => setNotifications(r.data.notifications || [])).catch(() => {});
    getOrgHomepagePublic().then((r) => setOrgSettings(r.data.homepage?.settings)).catch(() => {});
  }, []);

  const unread = notifications.filter((n) => !n.isRead).length;

  const handleLogout = () => {
    localStorage.removeItem('staff_token');
    localStorage.removeItem('staff_user');
    logout();
    navigate('/staff/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OrgLogo logo={orgSettings?.logo} fallback={PhoneCall} className="w-10 h-10 bg-emerald-600" iconClass="w-5 h-5 text-white" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-wide">
                  {user?.staffType === 'sales_executive' ? 'Sales Executive Portal' : 'Telecaller Portal'}
                </h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {user?.staffType === 'sales_executive' ? 'Sales Closer' : 'Telecaller'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Logged in as {user?.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              onClick={() => {
                setShowNotifs(!showNotifs);
                if (!showNotifs && unread > 0) {
                  markAllNotificationsRead().catch(() => {});
                  setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                }
              }}
              className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-3 z-50 max-h-80 overflow-y-auto space-y-2">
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

            <button onClick={handleLogout} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold">
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        <LeadPipelineWorkspace mode="staff" user={user} />
      </main>
    </div>
  );
}
