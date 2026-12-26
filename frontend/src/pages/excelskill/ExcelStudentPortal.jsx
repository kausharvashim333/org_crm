import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getExcelStudentDashboard, changePassword } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_UNIT, getUnitByPath } from '../../config/units';
import StudentExamSuite from '../../components/StudentExamSuite';
import {
  BookOpen, ClipboardList, CreditCard, Award, User, LogOut,
  GraduationCap, Calendar, Menu, X, FileText, Lock, RefreshCw
} from 'lucide-react';

export default function ExcelStudentPortal() {
  const unit = getUnitByPath() || DEFAULT_UNIT;
  const { logout } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('exams');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const loadData = () => {
    setLoading(true);
    getExcelStudentDashboard()
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = () => {
    logout();
    navigate(`${unit.pathPrefix}/student-login`);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showError('Passwords do not match');
      return;
    }
    try {
      await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      showSuccess('Password updated!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update password');
    }
  };

  const student = data?.student || {};
  const courses = data?.courses || [];
  const fees = data?.fees || [];
  const certificates = data?.certificates || [];
  const exams = data?.exams || [];
  const attendance = data?.attendance || [];

  const navTabs = [
    { key: 'exams', label: 'Exam Suite & Admit Card', icon: ClipboardList },
    { key: 'courses', label: `My Courses (${courses.length})`, icon: BookOpen },
    { key: 'fees', label: `Fees & Receipts (${fees.length})`, icon: CreditCard },
    { key: 'certificates', label: `Certificates (${certificates.length})`, icon: Award },
    { key: 'attendance', label: `Attendance (${attendance.length})`, icon: Calendar },
    { key: 'profile', label: 'My Profile & Password', icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex font-inter">
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden" />}

      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-50 w-64 bg-[#070b14] text-white flex flex-col justify-between transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } border-r border-slate-800 shrink-0`}
      >
        <div className="p-5 border-b border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Student Portal</p>
                <h2 className="font-extrabold text-sm">{unit.shortName} Center</h2>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs">
            <p className="font-bold text-white truncate">{student.fullName || data?.user?.name || 'Student'}</p>
            <p className="text-[11px] text-cyan-300 font-mono mt-0.5">{student.studentIdNo || `${unit.codePrefix} Student`}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setActiveTab(t.key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active ? 'bg-blue-600 text-white shadow-md' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link to={`/department/${unit.slug}`} className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-bold flex items-center justify-center">
            {unit.shortName} Home
          </Link>
          <button type="button" onClick={handleLogout} className="w-full py-2 px-3 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-extrabold text-sm sm:text-base text-slate-900">
              {unit.name} — Student Portal
            </h1>
          </div>
          <button type="button" onClick={loadData} className="btn-secondary text-xs inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {activeTab === 'exams' && <StudentExamSuite pastResults={exams} />}

          {activeTab === 'courses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
                  No courses assigned yet.
                </div>
              ) : courses.map((c) => (
                <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-blue-600">{c.code || c.category}</span>
                  <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.duration}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                  <tr>
                    <th className="p-3.5">Course</th>
                    <th className="p-3.5">Total Fee</th>
                    <th className="p-3.5">Paid</th>
                    <th className="p-3.5">Pending</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fees.length === 0 ? (
                    <tr><td colSpan="5" className="p-8 text-center text-slate-400">No fee records found.</td></tr>
                  ) : fees.map((f) => (
                    <tr key={f._id}>
                      <td className="p-3.5 font-bold">{f.courseId?.name || 'Tuition Fee'}</td>
                      <td className="p-3.5">₹{f.totalFee}</td>
                      <td className="p-3.5 text-emerald-600 font-bold">₹{f.paidAmount}</td>
                      <td className="p-3.5 text-red-600 font-bold">₹{f.pendingAmount}</td>
                      <td className="p-3.5 uppercase font-bold">{f.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'certificates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
                  No certificates issued yet.
                </div>
              ) : certificates.map((c) => (
                <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-600">{c.certificateNo}</span>
                  <h3 className="font-bold text-slate-900">{c.courseId?.name}</h3>
                  <p className="text-xs text-slate-500">Grade: <strong>{c.grade}</strong> · Verification Code: <strong>{c.verificationCode}</strong></p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-slate-500 text-sm">
              {attendance.length === 0 ? 'No attendance entries recorded yet.' : `${attendance.length} attendance records logged.`}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2 text-xs">
                <h3 className="font-extrabold text-base text-slate-900 mb-3">Student Details</h3>
                <p><strong>Name:</strong> {student.fullName}</p>
                <p><strong>Student ID:</strong> {student.studentIdNo}</p>
                <p><strong>Email:</strong> {student.email}</p>
                <p><strong>Phone:</strong> {student.phone}</p>
                <p><strong>City:</strong> {student.city || '—'}</p>
              </div>
              <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2"><Lock className="w-4 h-4 text-blue-600" /> Change Password</h3>
                <input type="password" required placeholder="Current Password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="input-field text-xs" />
                <input type="password" required placeholder="New Password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="input-field text-xs" />
                <input type="password" required placeholder="Confirm Password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} className="input-field text-xs" />
                <button type="submit" className="btn-primary text-xs px-4 py-2">Update Password</button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
