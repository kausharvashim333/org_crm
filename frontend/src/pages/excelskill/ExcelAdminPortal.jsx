import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_UNIT, getUnitByPath } from '../../config/units';
import {
  getExcelAdminDashboard,
  getExcelAdminStudents,
  createExcelAdminStudent,
  deleteExcelAdminStudent,
  getExcelAdminCourses,
  createExcelAdminCourse,
  updateExcelAdminCourse,
  deleteExcelAdminCourse,
  getExcelAdminExams,
  createExcelAdminExam,
  updateExcelAdminExam,
  deleteExcelAdminExam,
  updateExcelExamRegistration,
  approveAllExcelExamRegistrations,
  toggleExcelAdmitCardsPublish,
  saveExcelExamResults,
  resolveExcelExamReEvaluation,
  getExcelAdminFees,
  createExcelAdminFee,
  addExcelAdminFeePayment,
  getExcelAdminCertificates,
  createExcelAdminCertificate,
  getExcelAdminInquiries,
  createExcelAdminInquiry,
  updateExcelAdminInquiry,
  addExcelAdminInquiryFollowUp,
  getUnitAdminLeadTeam,
  assignUnitAdminLead,
  getUnitAdminLeadReports,
  toggleExcelShareWithSuperAdmin,
  bulkExcelShareWithSuperAdmin,
  getUnitAdminHomepage,
  updateUnitAdminHomepage,
  uploadUnitAdminImage,
} from '../../api';
import LeadDetailDrawer, { STAGE_OPTIONS, PRIORITY_META } from '../../components/LeadDetailDrawer';
import {
  LayoutDashboard, Users, BookOpen, ClipboardList, IndianRupee, Award,
  MessageSquare, Share2, LogOut, Plus, Trash2, Printer, CheckCircle2,
  Eye, EyeOff, RefreshCw, Menu, X, Calendar, Clock, MapPin, Save,
  ExternalLink, ShieldCheck, AlertCircle, Lock, Edit, Globe, Upload, Image as ImageIcon, BarChart3, Search
} from 'lucide-react';

function ShareBadgeButton({ shared, onToggle, label = '' }) {
  const unit = getUnitByPath() || DEFAULT_UNIT;
  return (
    <button
      type="button"
      onClick={onToggle}
      title={shared ? 'Visible in Super Admin Panel — click to make private' : `Private to ${unit.shortName} — click to share with Super Admin`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
        shared
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
      }`}
    >
      {shared ? <Eye className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
      <span>{shared ? `Shared${label}` : `Private${label}`}</span>
    </button>
  );
}

export default function ExcelAdminPortal() {
  const unit = getUnitByPath() || DEFAULT_UNIT;
  const { user, logout } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [exams, setExams] = useState([]);
  const [fees, setFees] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [inquiries, setInquiries] = useState([]);

  // Quick Create Modals / Forms
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentForm, setStudentForm] = useState({
    fullName: '', email: '', phone: '', password: '', fatherName: '', city: '', courseIds: [], totalFee: 0, sharedWithSuperAdmin: false,
  });

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const emptyCourseForm = {
    name: '',
    code: '',
    duration: '6 Months',
    fee: '',
    monthlyFee: '',
    feeDisplayType: 'full',
    feeNote: '',
    certificateFee: '',
    registrationFee: '',
    isFree: false,
    category: unit.shortName,
    description: '',
    sharedWithSuperAdmin: true,
  };
  const [courseForm, setCourseForm] = useState(emptyCourseForm);

  const [showExamModal, setShowExamModal] = useState(false);
  const [examForm, setExamForm] = useState({
    name: '', examCode: '', courseId: '', examType: 'internal', date: '', maxMarks: 100, passingMarks: 40,
    sharedWithSuperAdmin: false,
    schedule: { startTime: '10:00 AM', endTime: '11:30 AM', reportingTime: '09:30 AM', shift: 'Morning Shift', venue: unit.labVenue, registrationOpen: true, autoApproveRegistration: false, admitCardPublished: false },
    examSettings: { durationMinutes: 60, isOnline: true, instructions: 'Bring Admit Card and valid photo ID.' },
  });

  const [questionExam, setQuestionExam] = useState(null);
  const [newQ, setNewQ] = useState({ type: 'mcq', questionText: '', opt0: '', opt1: '', opt2: '', opt3: '', correctOptionIndex: 0, marks: 1 });

  const [examSubTab, setExamSubTab] = useState('schedule');
  const [selectedResultExamId, setSelectedResultExamId] = useState('');
  const [resultRows, setResultRows] = useState([]);
  const [reviewReEval, setReviewReEval] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'approved', updatedMarks: '', adminRemarks: '' });

  const [showFeeModal, setShowFeeModal] = useState(false);
  const [feeForm, setFeeForm] = useState({ studentId: '', courseId: '', totalFee: '', paidNow: '', mode: 'cash', remarks: '', sharedWithSuperAdmin: false });
  const [payModalFee, setPayModalFee] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  const [showCertModal, setShowCertModal] = useState(false);
  const [certForm, setCertForm] = useState({ studentId: '', courseId: '', grade: 'A', percentage: 85, sharedWithSuperAdmin: false });

  const [showInqModal, setShowInqModal] = useState(false);
  const [activeInqLead, setActiveInqLead] = useState(null);
  const [inqForm, setInqForm] = useState({ name: '', phone: '', email: '', courseInterest: '', message: '', priority: 'warm', sharedWithSuperAdmin: false });

  // Unit Leads, Counsellor Assignment & Reports State
  const [leadTeam, setLeadTeam] = useState([]);
  const [leadReports, setLeadReports] = useState(null);
  const [leadSubTab, setLeadSubTab] = useState('leads');
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStageFilter, setLeadStageFilter] = useState('all');
  const [leadCounsellorFilter, setLeadCounsellorFilter] = useState('all');
  const [leadReportRange, setLeadReportRange] = useState('30d');

  // Unit Logo & Homepage CMS State
  const [deptConfig, setDeptConfig] = useState(null);
  const [savingHomepage, setSavingHomepage] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const loadLeadReports = async (range = leadReportRange) => {
    try {
      const rRes = await getUnitAdminLeadReports(range);
      if (rRes.data?.success) setLeadReports(rRes.data);
    } catch {}
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dRes, sRes, cRes, eRes, fRes, certRes, iRes, hpRes, teamRes, repRes] = await Promise.all([
        getExcelAdminDashboard().catch(() => ({ data: { stats: null } })),
        getExcelAdminStudents().catch(() => ({ data: { students: [] } })),
        getExcelAdminCourses().catch(() => ({ data: { courses: [] } })),
        getExcelAdminExams().catch(() => ({ data: { exams: [] } })),
        getExcelAdminFees().catch(() => ({ data: { fees: [] } })),
        getExcelAdminCertificates().catch(() => ({ data: { certificates: [] } })),
        getExcelAdminInquiries().catch(() => ({ data: { inquiries: [] } })),
        getUnitAdminHomepage().catch(() => ({ data: { department: null } })),
        getUnitAdminLeadTeam().catch(() => ({ data: { members: [] } })),
        getUnitAdminLeadReports(leadReportRange).catch(() => ({ data: null })),
      ]);
      setStats(dRes.data?.stats || null);
      setStudents(sRes.data?.students || []);
      setCourses(cRes.data?.courses || []);
      const exList = eRes.data?.exams || [];
      setExams(exList);
      setFees(fRes.data?.fees || []);
      setCertificates(certRes.data?.certificates || []);
      setInquiries(iRes.data?.inquiries || []);
      if (hpRes.data?.department) setDeptConfig(hpRes.data.department);
      setLeadTeam(teamRes.data?.members || []);
      if (repRes.data?.success) setLeadReports(repRes.data);
      if (!selectedResultExamId && exList.length > 0) {
        setSelectedResultExamId(exList[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUploadUnitAsset = async (file, onDone) => {
    if (!file) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadUnitAdminImage(fd);
      if (res.data?.url) {
        onDone(res.data.url);
        showSuccess('Image uploaded');
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleSaveHomepage = async (e) => {
    e.preventDefault();
    if (!deptConfig) return;
    setSavingHomepage(true);
    try {
      const res = await updateUnitAdminHomepage(deptConfig);
      if (res.data?.department) setDeptConfig(res.data.department);
      showSuccess(`${unit.shortName} logo & homepage updated!`);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save homepage');
    } finally {
      setSavingHomepage(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const ex = exams.find((e) => e._id === selectedResultExamId);
    if (!ex) {
      setResultRows([]);
      return;
    }
    const existingMap = new Map();
    (ex.results || []).forEach((r) => {
      const sid = r.studentId?._id || r.studentId;
      if (sid) existingMap.set(String(sid), r);
    });
    const rows = students.map((st) => {
      const exR = existingMap.get(String(st._id));
      const sub = (ex.submissions || []).find((s) => String(s.studentId?._id || s.studentId) === String(st._id));
      return {
        studentId: st._id,
        fullName: st.fullName,
        studentIdNo: st.studentIdNo,
        marksObtained: exR?.marksObtained ?? sub?.totalMarksAwarded ?? '',
        remarks: exR?.remarks || '',
      };
    });
    setResultRows(rows);
  }, [selectedResultExamId, exams, students]);

  const handleToggleShare = async (model, id, currentShared) => {
    try {
      const res = await toggleExcelShareWithSuperAdmin(model, id, !currentShared);
      showSuccess(res.data?.message || 'Sharing status updated');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update sharing status');
    }
  };

  const handleBulkShare = async (model, shared) => {
    try {
      const res = await bulkExcelShareWithSuperAdmin(model, [], shared);
      showSuccess(res.data?.message || 'Bulk sharing updated');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Bulk update failed');
    }
  };

  const handleLogout = () => {
    logout();
    navigate(`${unit.pathPrefix}/admin-login`);
  };

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'students', label: `Students (${students.length})`, icon: Users },
    { key: 'courses', label: `Courses (${courses.length})`, icon: BookOpen },
    { key: 'exams', label: `Exam Suite (${exams.length})`, icon: ClipboardList },
    { key: 'fees', label: `Fees & Receipts (${fees.length})`, icon: IndianRupee },
    { key: 'certificates', label: `Certificates (${certificates.length})`, icon: Award },
    { key: 'inquiries', label: `Leads & Reports (${inquiries.length})`, icon: MessageSquare },
    { key: 'homepage', label: 'Logo & Homepage', icon: Globe },
    { key: 'sharing', label: 'Super Admin Sharing', icon: Share2 },
  ];

  // Derived registrations & re-evaluations
  const allRegistrations = [];
  const allReEvals = [];
  exams.forEach((ex) => {
    (ex.registrations || []).forEach((r) => allRegistrations.push({ ...r, examId: ex._id, examName: ex.name, courseName: ex.courseId?.name }));
    (ex.reEvaluations || []).forEach((rv) => allReEvals.push({ ...rv, examId: ex._id, examName: ex.name, maxMarks: ex.maxMarks }));
  });

  return (
    <div className="min-h-screen bg-slate-50 flex font-inter">
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden" />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-[#070b14] text-white flex flex-col justify-between transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } border-r border-slate-800 shrink-0`}
      >
        <div className="p-5 border-b border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {deptConfig?.logo ? (
                <img
                  src={deptConfig.logo.startsWith('/uploads/') ? `/api${deptConfig.logo}` : deptConfig.logo}
                  alt={unit.shortName}
                  className="w-10 h-10 rounded-xl object-contain bg-white p-0.5 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center font-black">
                  {unit.codePrefix.slice(0, 2)}
                </div>
              )}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Unit Admin Panel</p>
                <h2 className="font-extrabold text-sm leading-tight">{deptConfig?.shortLabel || unit.shortName} Center</h2>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs">
            <p className="font-bold text-white">{user?.name || `${unit.shortName} Admin`}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active ? 'bg-blue-600 text-white shadow-md' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            to={`/department/${unit.slug}`}
            target="_blank"
            className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-bold flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Public Unit Page
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base text-slate-900">
                {unit.name} — Admin Portal
              </h1>
              <p className="text-[11px] text-slate-500">
                Private unit workspace · Only records marked &quot;Shared&quot; appear in Super Admin Panel
              </p>
            </div>
          </div>
          <button type="button" onClick={loadAll} className="btn-secondary text-xs inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-950">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Data Privacy &amp; Selective Super Admin Sharing Active</p>
                    <p className="text-blue-800 mt-0.5">
                      Sabhi naye {unit.shortName} records default me <strong>Private</strong> rehte hain. Aap jis record ko chahein <strong>Share</strong> toggle se Super Admin Panel me bhej sakte hain.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('sharing')}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shrink-0"
                >
                  Manage Shared Data ({stats?.sharedSummary?.totalShared || 0})
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: `${unit.shortName} Students`, val: stats?.totalStudents ?? students.length, color: 'text-blue-600' },
                  { label: 'Unit Courses', val: stats?.totalCourses ?? courses.length, color: 'text-indigo-600' },
                  { label: 'Scheduled Exams', val: stats?.totalExams ?? exams.length, color: 'text-purple-600' },
                  { label: 'Fees Collected', val: `₹${(stats?.totalFeeCollected || 0).toLocaleString('en-IN')}`, color: 'text-emerald-600' },
                  { label: 'Pending Exam Regs', val: stats?.pendingRegistrations ?? 0, color: 'text-amber-600' },
                  { label: 'Pending Re-evals', val: stats?.pendingReEvaluations ?? 0, color: 'text-rose-600' },
                  { label: 'Certificates Issued', val: stats?.totalCertificates ?? certificates.length, color: 'text-cyan-600' },
                  { label: 'Shared to Super Admin', val: stats?.sharedSummary?.totalShared ?? 0, color: 'text-emerald-700' },
                ].map((kpi, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{kpi.label}</p>
                    <p className={`text-2xl font-black mt-1 ${kpi.color}`}>{kpi.val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STUDENTS */}
          {activeTab === 'students' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Students ({students.length})</h2>
                <button
                  type="button"
                  onClick={() => setShowStudentModal(true)}
                  className="btn-primary text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add {unit.shortName} Student
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="p-3.5">Student ID &amp; Name</th>
                      <th className="p-3.5">Contact</th>
                      <th className="p-3.5">Courses</th>
                      <th className="p-3.5">Super Admin Visibility</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.length === 0 ? (
                      <tr><td colSpan="5" className="p-8 text-center text-slate-400">No {unit.shortName} students added yet.</td></tr>
                    ) : students.map((st) => (
                      <tr key={st._id} className="hover:bg-slate-50">
                        <td className="p-3.5">
                          <p className="font-bold text-slate-900">{st.fullName}</p>
                          <p className="text-[11px] font-mono text-blue-600">{st.studentIdNo}</p>
                        </td>
                        <td className="p-3.5">
                          <p>{st.email}</p>
                          <p className="text-slate-500">{st.phone}</p>
                        </td>
                        <td className="p-3.5">
                          {(st.courseId || []).map((c) => c.name).join(', ') || '—'}
                        </td>
                        <td className="p-3.5">
                          <ShareBadgeButton
                            shared={st.sharedWithSuperAdmin}
                            onToggle={() => handleToggleShare('student', st._id, st.sharedWithSuperAdmin)}
                          />
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete student ${st.fullName}?`)) return;
                              await deleteExcelAdminStudent(st._id);
                              showSuccess('Student deleted');
                              loadAll();
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COURSES */}
          {activeTab === 'courses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Courses &amp; Fees ({courses.length})</h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourseId(null);
                    setCourseForm(emptyCourseForm);
                    setShowCourseModal(true);
                  }}
                  className="btn-primary text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Course &amp; Fee
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.length === 0 ? (
                  <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                    No {unit.shortName} courses created yet.
                  </div>
                ) : courses.map((c) => (
                  <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-blue-600">{c.code || c.category || unit.shortName}</span>
                          <h3 className="font-bold text-slate-900 text-base leading-snug">{c.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">{c.duration || 'Flexible'}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title="Edit Course & Fee"
                            onClick={() => {
                              setEditingCourseId(c._id);
                              setCourseForm({
                                name: c.name || '',
                                code: c.code || '',
                                duration: c.duration || '6 Months',
                                fee: c.fee ?? c.studentFee ?? '',
                                monthlyFee: c.monthlyFee || '',
                                feeDisplayType: c.feeDisplayType || 'full',
                                feeNote: c.feeNote || '',
                                certificateFee: c.certificateFee || '',
                                registrationFee: c.registrationFee || '',
                                isFree: Boolean(c.isFree),
                                category: c.category || unit.shortName,
                                description: c.description || '',
                                sharedWithSuperAdmin: c.sharedWithSuperAdmin !== false,
                              });
                              setShowCourseModal(true);
                            }}
                            className="text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-lg"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete Course"
                            onClick={async () => {
                              if (!window.confirm('Delete course?')) return;
                              await deleteExcelAdminCourse(c._id);
                              showSuccess('Course deleted');
                              loadAll();
                            }}
                            className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-semibold">Course Fee:</span>
                          <span className="font-extrabold text-slate-900">
                            {c.isFree ? 'Free Course' : `₹${Number(c.studentFee || c.fee || 0).toLocaleString('en-IN')}`}
                          </span>
                        </div>
                        {!c.isFree && Number(c.monthlyFee || 0) > 0 && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Monthly Fee:</span>
                            <span className="font-bold text-emerald-700">₹{Number(c.monthlyFee).toLocaleString('en-IN')}/mo</span>
                          </div>
                        )}
                        {!c.isFree && Number(c.certificateFee || 0) > 0 && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Certificate Fee:</span>
                            <span className="font-bold text-slate-700">₹{Number(c.certificateFee).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {!c.isFree && Number(c.registrationFee || 0) > 0 && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Registration Fee:</span>
                            <span className="font-bold text-slate-700">₹{Number(c.registrationFee).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Users className="w-3 h-3" /> {c.enrolledCount || 0} Enrolled
                      </span>
                      <ShareBadgeButton
                        shared={c.sharedWithSuperAdmin}
                        onToggle={() => handleToggleShare('course', c._id, c.sharedWithSuperAdmin)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXAM SUITE */}
          {activeTab === 'exams' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex gap-2 overflow-x-auto">
                  {[
                    { key: 'schedule', label: `Schedule (${exams.length})` },
                    { key: 'registrations', label: `Registrations & Admit Cards (${allRegistrations.length})` },
                    { key: 'results', label: 'Results & Grading' },
                    { key: 're-evaluations', label: `Re-evaluations (${allReEvals.length})` },
                  ].map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setExamSubTab(t.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                        examSubTab === t.key ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExamForm({ ...examForm, courseId: courses[0]?._id || '' });
                    setShowExamModal(true);
                  }}
                  className="btn-primary text-xs inline-flex items-center gap-1.5 w-fit"
                >
                  <Plus className="w-4 h-4" /> Schedule Exam
                </button>
              </div>

              {examSubTab === 'schedule' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {exams.map((ex) => (
                    <div key={ex._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-black uppercase text-blue-600">{ex.examCode || 'EXM'} · {ex.examType}</span>
                          <h3 className="font-extrabold text-slate-900 text-base">{ex.name}</h3>
                          <p className="text-xs text-slate-500">{ex.courseId?.name} · {new Date(ex.date).toLocaleDateString('en-IN')}</p>
                        </div>
                        <ShareBadgeButton
                          shared={ex.sharedWithSuperAdmin}
                          onToggle={() => handleToggleShare('exam', ex._id, ex.sharedWithSuperAdmin)}
                        />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setQuestionExam(ex)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold"
                        >
                          Questions ({ex.questions?.length || 0})
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleExcelAdmitCardsPublish(ex._id, !ex.schedule?.admitCardPublished);
                            showSuccess('Admit card visibility updated');
                            loadAll();
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                            ex.schedule?.admitCardPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          <Printer className="w-3.5 h-3.5" />
                          {ex.schedule?.admitCardPublished ? 'Admit Cards Live' : 'Publish Admit Cards'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Delete exam?')) return;
                            await deleteExcelAdminExam(ex._id);
                            showSuccess('Exam deleted');
                            loadAll();
                          }}
                          className="ml-auto p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {examSubTab === 'registrations' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {exams.map((ex) => {
                      const pending = (ex.registrations || []).filter((r) => r.status === 'pending').length;
                      return (
                        <div key={ex._id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-xs text-slate-900">{ex.name}</p>
                            <p className="text-[11px] text-slate-500">{pending} pending</p>
                          </div>
                          {pending > 0 && (
                            <button
                              type="button"
                              onClick={async () => {
                                await approveAllExcelExamRegistrations(ex._id);
                                showSuccess('All pending approved!');
                                loadAll();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                            >
                              Approve All
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                        <tr>
                          <th className="p-3">Student</th>
                          <th className="p-3">Exam</th>
                          <th className="p-3">Roll / Seat</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {allRegistrations.map((reg) => (
                          <tr key={reg._id}>
                            <td className="p-3 font-bold">{reg.studentId?.fullName || 'Student'}</td>
                            <td className="p-3">{reg.examName}</td>
                            <td className="p-3 font-mono">{reg.rollNumber ? `${reg.rollNumber} (${reg.seatNo})` : '—'}</td>
                            <td className="p-3 uppercase font-bold">{reg.status}</td>
                            <td className="p-3 text-right space-x-1">
                              {reg.status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateExcelExamRegistration(reg.examId, reg._id, { status: 'approved' });
                                    showSuccess('Approved');
                                    loadAll();
                                  }}
                                  className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold"
                                >
                                  Approve
                                </button>
                              )}
                              {reg.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateExcelExamRegistration(reg.examId, reg._id, { status: 'rejected' });
                                    showSuccess('Rejected');
                                    loadAll();
                                  }}
                                  className="px-2.5 py-1 rounded bg-red-50 text-red-700 font-bold"
                                >
                                  Reject
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {examSubTab === 'results' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <select
                      value={selectedResultExamId}
                      onChange={(e) => setSelectedResultExamId(e.target.value)}
                      className="input-field text-xs max-w-sm"
                    >
                      <option value="">-- Select Exam --</option>
                      {exams.map((ex) => (
                        <option key={ex._id} value={ex._id}>{ex.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const payload = resultRows.filter((r) => r.marksObtained !== '').map((r) => ({
                          studentId: r.studentId,
                          marksObtained: Number(r.marksObtained),
                          remarks: r.remarks,
                        }));
                        await saveExcelExamResults(selectedResultExamId, payload);
                        showSuccess('Results declared!');
                        loadAll();
                      }}
                      className="btn-primary text-xs px-4 py-2 bg-emerald-600 hover:bg-emerald-700"
                    >
                      <Save className="w-3.5 h-3.5 inline mr-1" /> Save &amp; Declare Results
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                        <tr>
                          <th className="p-3">Student</th>
                          <th className="p-3">Marks</th>
                          <th className="p-3">Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {resultRows.map((row, i) => (
                          <tr key={row.studentId}>
                            <td className="p-3 font-bold">{row.fullName} <span className="text-slate-400 font-normal">({row.studentIdNo})</span></td>
                            <td className="p-3">
                              <input
                                type="number"
                                value={row.marksObtained}
                                onChange={(e) => {
                                  const copy = [...resultRows];
                                  copy[i].marksObtained = e.target.value;
                                  setResultRows(copy);
                                }}
                                className="input-field text-xs w-28"
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="text"
                                value={row.remarks}
                                onChange={(e) => {
                                  const copy = [...resultRows];
                                  copy[i].remarks = e.target.value;
                                  setResultRows(copy);
                                }}
                                className="input-field text-xs"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {examSubTab === 're-evaluations' && (
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  {allReEvals.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-sm">No re-evaluation requests yet.</div>
                  ) : allReEvals.map((rv) => (
                    <div key={rv._id} className="p-4 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{rv.studentId?.fullName || 'Student'} · {rv.examName}</p>
                        <p className="text-slate-600">{rv.reason}</p>
                        <p className="text-slate-500">Previous: {rv.previousMarks}/{rv.maxMarks} · Status: <strong>{rv.status}</strong></p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewReEval(rv);
                          setReviewForm({ status: 'approved', updatedMarks: rv.previousMarks ?? '', adminRemarks: rv.adminRemarks || '' });
                        }}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* FEES */}
          {activeTab === 'fees' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Fee Ledger</h2>
                <button type="button" onClick={() => setShowFeeModal(true)} className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Collect / Add Fee
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Total / Paid / Pending</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Super Admin Visibility</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fees.map((f) => (
                      <tr key={f._id}>
                        <td className="p-3.5 font-bold">{f.studentId?.fullName} <span className="text-slate-400 font-normal">({f.courseId?.name || 'Tuition'})</span></td>
                        <td className="p-3.5">₹{f.totalFee} / <strong className="text-emerald-600">₹{f.paidAmount}</strong> / <strong className="text-red-600">₹{f.pendingAmount}</strong></td>
                        <td className="p-3.5 uppercase font-bold">{f.status}</td>
                        <td className="p-3.5">
                          <ShareBadgeButton shared={f.sharedWithSuperAdmin} onToggle={() => handleToggleShare('fee', f._id, f.sharedWithSuperAdmin)} />
                        </td>
                        <td className="p-3.5 text-right">
                          {f.pendingAmount > 0 && (
                            <button type="button" onClick={() => { setPayModalFee(f); setPayAmount(String(f.pendingAmount)); }} className="px-3 py-1 rounded bg-blue-600 text-white font-bold">
                              Add Payment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CERTIFICATES */}
          {activeTab === 'certificates' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Certificates</h2>
                <button type="button" onClick={() => setShowCertModal(true)} className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Issue Certificate
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="p-3.5">Cert No &amp; Code</th>
                      <th className="p-3.5">Student &amp; Course</th>
                      <th className="p-3.5">Grade / %</th>
                      <th className="p-3.5">Super Admin Visibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {certificates.map((c) => (
                      <tr key={c._id}>
                        <td className="p-3.5 font-mono font-bold text-indigo-700">{c.certificateNo} <span className="text-slate-400">({c.verificationCode})</span></td>
                        <td className="p-3.5 font-bold">{c.studentId?.fullName} — <span className="font-normal text-slate-500">{c.courseId?.name}</span></td>
                        <td className="p-3.5 font-bold">{c.grade} ({c.percentage}%)</td>
                        <td className="p-3.5">
                          <ShareBadgeButton shared={c.sharedWithSuperAdmin} onToggle={() => handleToggleShare('certificate', c._id, c.sharedWithSuperAdmin)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INQUIRIES / LEADS & REPORTS */}
          {activeTab === 'inquiries' && (() => {
            const filteredLeads = inquiries.filter((inq) => {
              if (leadStageFilter !== 'all' && (inq.stage || 'new') !== leadStageFilter) return false;
              if (leadCounsellorFilter === 'unassigned' && inq.assignedTo) return false;
              if (leadCounsellorFilter !== 'all' && leadCounsellorFilter !== 'unassigned' && String(inq.assignedTo?._id || inq.assignedTo || '') !== leadCounsellorFilter) return false;
              if (leadSearch.trim()) {
                const q = leadSearch.toLowerCase();
                return (
                  inq.name?.toLowerCase().includes(q) ||
                  inq.phone?.toLowerCase().includes(q) ||
                  inq.email?.toLowerCase().includes(q) ||
                  inq.courseInterest?.toLowerCase().includes(q)
                );
              }
              return true;
            });

            return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Leads &amp; Counsellor Reports</h2>
                  <p className="text-xs text-slate-500">Sirf {unit.name} se related leads, counsellor assignment aur conversion reports.</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setLeadSubTab('leads')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        leadSubTab === 'leads' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Department Leads ({inquiries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => { setLeadSubTab('reports'); loadLeadReports(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                        leadSubTab === 'reports' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" /> Lead Reports
                    </button>
                  </div>
                  <button type="button" onClick={() => setShowInqModal(true)} className="btn-primary text-xs inline-flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Add Lead
                  </button>
                </div>
              </div>

              {leadSubTab === 'leads' ? (
                <>
                  {/* Filters */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col md:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search lead by name, phone, email or course..."
                        value={leadSearch}
                        onChange={(e) => setLeadSearch(e.target.value)}
                        className="input-field pl-9 text-xs"
                      />
                    </div>
                    <select value={leadStageFilter} onChange={(e) => setLeadStageFilter(e.target.value)} className="input-field text-xs md:w-44">
                      <option value="all">All Stages</option>
                      {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                    <select value={leadCounsellorFilter} onChange={(e) => setLeadCounsellorFilter(e.target.value)} className="input-field text-xs md:w-52">
                      <option value="all">All Counsellors</option>
                      <option value="unassigned">Unassigned Leads</option>
                      {leadTeam.map((m) => (
                        <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                        <tr>
                          <th className="p-3.5">Lead</th>
                          <th className="p-3.5">Interest &amp; Message</th>
                          <th className="p-3.5">Assigned Counsellor</th>
                          <th className="p-3.5">Stage &amp; Priority</th>
                          <th className="p-3.5">Follow-Up</th>
                          <th className="p-3.5">Super Admin Visibility</th>
                          <th className="p-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredLeads.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="p-8 text-center text-slate-400">
                              No {unit.shortName} leads match your filter.
                            </td>
                          </tr>
                        ) : filteredLeads.map((inq) => {
                          const stg = STAGE_OPTIONS.find((s) => s.value === (inq.stage || 'new')) || STAGE_OPTIONS[0];
                          const prio = PRIORITY_META[inq.priority || 'warm'] || PRIORITY_META.warm;
                          const PIcon = prio.icon;
                          const assignedId = String(inq.assignedTo?._id || inq.assignedTo || '');
                          return (
                          <tr key={inq._id}>
                            <td className="p-3.5 font-bold">
                              <button type="button" onClick={() => setActiveInqLead(inq)} className="hover:text-indigo-600 text-left">
                                {inq.name}
                              </button>
                              <span className="block text-slate-500 font-normal">{inq.phone}</span>
                              {inq.source && <span className="inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">{inq.source}</span>}
                            </td>
                            <td className="p-3.5">
                              <span className="font-semibold text-slate-800">{inq.courseInterest || 'General'}</span>
                              <span className="block text-slate-500 line-clamp-2 max-w-xs">{inq.message}</span>
                            </td>
                            <td className="p-3.5">
                              <select
                                value={assignedId}
                                onChange={async (e) => {
                                  try {
                                    const res = await assignUnitAdminLead(inq._id, e.target.value || null);
                                    setInquiries((prev) => prev.map((x) => (x._id === inq._id ? res.data.inquiry : x)));
                                    loadLeadReports();
                                    showSuccess(e.target.value ? 'Lead assigned to counsellor' : 'Lead unassigned');
                                  } catch (err) {
                                    showError(err.response?.data?.message || 'Assignment failed');
                                  }
                                }}
                                className={`text-[11px] font-bold border rounded-lg px-2 py-1.5 max-w-[175px] ${
                                  assignedId ? 'bg-indigo-50 text-indigo-800 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                <option value="">Unassigned</option>
                                {leadTeam.map((m) => (
                                  <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>
                                ))}
                              </select>
                              {inq.assignedAt && (
                                <span className="block text-[10px] text-slate-400 mt-1">
                                  {new Date(inq.assignedAt).toLocaleDateString('en-IN')}
                                </span>
                              )}
                            </td>
                            <td className="p-3.5">
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={inq.stage || 'new'}
                                  onChange={async (e) => {
                                    const res = await updateExcelAdminInquiry(inq._id, { stage: e.target.value });
                                    setInquiries((prev) => prev.map((x) => (x._id === inq._id ? res.data.inquiry : x)));
                                    loadLeadReports();
                                    showSuccess('Stage updated');
                                  }}
                                  className={`text-[11px] font-bold border rounded-lg px-2 py-1 ${stg.badge}`}
                                >
                                  {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                                </select>
                                <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${prio.badge}`}>
                                  <PIcon className="w-2.5 h-2.5" /> {prio.label}
                                </span>
                              </div>
                            </td>
                            <td className="p-3.5 text-[11px] text-slate-500">
                              {inq.nextFollowUpAt ? new Date(inq.nextFollowUpAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : `${inq.callCount || 0} calls`}
                            </td>
                            <td className="p-3.5">
                              <ShareBadgeButton shared={inq.sharedWithSuperAdmin} onToggle={() => handleToggleShare('inquiry', inq._id, inq.sharedWithSuperAdmin)} />
                            </td>
                            <td className="p-3.5 text-right">
                              <button type="button" onClick={() => setActiveInqLead(inq)} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800">
                                Follow Up
                              </button>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                /* UNIT LEAD & COUNSELLOR PROGRESS REPORTS */
                <div className="space-y-5">
                  <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs font-bold text-slate-700">
                      {unit.name} — Lead Analytics &amp; Counsellor Progress
                    </p>
                    <select
                      value={leadReportRange}
                      onChange={(e) => {
                        setLeadReportRange(e.target.value);
                        loadLeadReports(e.target.value);
                      }}
                      className="input-field text-xs w-40"
                    >
                      <option value="7d">Last 7 Days</option>
                      <option value="30d">Last 30 Days</option>
                      <option value="90d">Last 90 Days</option>
                      <option value="all">All Time</option>
                    </select>
                  </div>

                  {leadReports?.summary && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      {[
                        { label: 'Total Leads', val: leadReports.summary.totalLeads, color: 'text-slate-900' },
                        { label: 'Assigned', val: leadReports.summary.assignedLeads, color: 'text-indigo-600' },
                        { label: 'Unassigned', val: leadReports.summary.unassignedLeads, color: 'text-amber-600' },
                        { label: 'Converted', val: `${leadReports.summary.convertedLeads} (${leadReports.summary.conversionRate}%)`, color: 'text-emerald-600' },
                        { label: 'Overdue Follow-ups', val: leadReports.summary.overdueFollowUps, color: 'text-rose-600' },
                        { label: 'Calls Logged', val: leadReports.summary.totalCalls, color: 'text-blue-600' },
                      ].map((k, i) => (
                        <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4">
                          <p className="text-[11px] font-bold uppercase text-slate-400">{k.label}</p>
                          <p className={`text-xl font-black mt-1 ${k.color}`}>{k.val}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Counsellor-wise Assignment & Conversion Progress */}
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-extrabold text-sm text-slate-900">Counsellor-Wise Lead Assignment &amp; Progress</h3>
                      <span className="text-xs font-semibold text-slate-500">
                        Unassigned: <strong>{leadReports?.summary?.unassignedLeads ?? 0}</strong>
                      </span>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                        <tr>
                          <th className="p-3.5">Counsellor / Staff</th>
                          <th className="p-3.5">Role</th>
                          <th className="p-3.5">Assigned</th>
                          <th className="p-3.5">Open</th>
                          <th className="p-3.5">Converted</th>
                          <th className="p-3.5">Lost</th>
                          <th className="p-3.5">Calls</th>
                          <th className="p-3.5">Overdue</th>
                          <th className="p-3.5">Conversion %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(!leadReports?.counsellorBreakdown || leadReports.counsellorBreakdown.length === 0) ? (
                          <tr>
                            <td colSpan="9" className="p-6 text-center text-slate-400">
                              Abhi kisi counsellor ko leads assign nahi ki gayi hain.
                            </td>
                          </tr>
                        ) : leadReports.counsellorBreakdown.map((c) => (
                          <tr key={c._id}>
                            <td className="p-3.5 font-bold text-slate-900">
                              {c.name}
                              <span className="block text-[11px] font-normal text-slate-400">{c.email}</span>
                            </td>
                            <td className="p-3.5 capitalize">{c.role}</td>
                            <td className="p-3.5 font-extrabold text-indigo-700">{c.totalAssigned}</td>
                            <td className="p-3.5 font-semibold text-slate-700">{c.openLeads}</td>
                            <td className="p-3.5 font-extrabold text-emerald-600">{c.converted}</td>
                            <td className="p-3.5 font-semibold text-rose-600">{c.lost}</td>
                            <td className="p-3.5">{c.callsLogged}</td>
                            <td className="p-3.5 font-bold text-amber-600">{c.overdue}</td>
                            <td className="p-3.5">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold">
                                {c.conversionRate}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Course Interest & Sources Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                      <h3 className="font-extrabold text-sm text-slate-900">Top Course Interests</h3>
                      {(leadReports?.courseBreakdown || []).length === 0 ? (
                        <p className="text-xs text-slate-400">No data yet.</p>
                      ) : (leadReports.courseBreakdown.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1.5">
                          <span className="font-semibold text-slate-700 truncate pr-2">{item.course}</span>
                          <span className="font-bold text-slate-900 shrink-0">{item.count} leads ({item.converted} conv)</span>
                        </div>
                      )))}
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                      <h3 className="font-extrabold text-sm text-slate-900">Lead Sources</h3>
                      {(leadReports?.sourceBreakdown || []).length === 0 ? (
                        <p className="text-xs text-slate-400">No data yet.</p>
                      ) : (leadReports.sourceBreakdown.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1.5">
                          <span className="font-semibold text-slate-700">{item.source}</span>
                          <span className="font-bold text-slate-900">{item.count} leads ({item.converted} conv)</span>
                        </div>
                      )))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          {/* SUPER ADMIN SHARING CONTROL CENTER */}
          {activeTab === 'sharing' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Super Admin Data Sharing Control Center</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sirf wahi data Super Admin Panel me dikhega jise aap yaha ya har section me &quot;Shared&quot; mark karenge.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { model: 'student', title: 'Students', total: students.length, shared: students.filter((x) => x.sharedWithSuperAdmin).length },
                  { model: 'course', title: 'Courses', total: courses.length, shared: courses.filter((x) => x.sharedWithSuperAdmin).length },
                  { model: 'exam', title: 'Exams & Results', total: exams.length, shared: exams.filter((x) => x.sharedWithSuperAdmin).length },
                  { model: 'fee', title: 'Fee Records', total: fees.length, shared: fees.filter((x) => x.sharedWithSuperAdmin).length },
                  { model: 'certificate', title: 'Certificates', total: certificates.length, shared: certificates.filter((x) => x.sharedWithSuperAdmin).length },
                  { model: 'inquiry', title: 'Inquiries / Leads', total: inquiries.length, shared: inquiries.filter((x) => x.sharedWithSuperAdmin).length },
                ].map((mod) => (
                  <div key={mod.model} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">{mod.title}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black">
                        {mod.shared} / {mod.total} Shared
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleBulkShare(mod.model, true)}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Share All
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkShare(mod.model, false)}
                        className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                      >
                        Make All Private
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* UNIT LOGO & HOMEPAGE CMS */}
          {activeTab === 'homepage' && deptConfig && (
            <form onSubmit={handleSaveHomepage} className="space-y-6 max-w-5xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-5">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{unit.name} — Logo &amp; Homepage Content</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Customize your unit logo, hero section, stats, about, circulars, gallery, and contact info.</p>
                </div>
                <button
                  type="submit"
                  disabled={savingHomepage || uploadingAsset}
                  className="btn-primary text-xs inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {savingHomepage ? 'Saving...' : 'Save Logo & Homepage'}
                </button>
              </div>

              {/* 1. Brand Logo & Theme */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">1. Department Logo &amp; Brand</h3>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-4 flex items-center gap-3">
                    <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {deptConfig.logo ? (
                        <img
                          src={deptConfig.logo.startsWith('/uploads/') ? `/api${deptConfig.logo}` : deptConfig.logo}
                          alt="Unit Logo"
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-slate-300" />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> {uploadingAsset ? 'Uploading...' : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadUnitAsset(e.target.files?.[0], (url) => setDeptConfig({ ...deptConfig, logo: url }))}
                        />
                      </label>
                      {deptConfig.logo && (
                        <button
                          type="button"
                          onClick={() => setDeptConfig({ ...deptConfig, logo: '' })}
                          className="block text-[11px] font-bold text-red-600 hover:underline"
                        >
                          Remove Logo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Display Name</label>
                      <input type="text" value={deptConfig.name || ''} onChange={(e) => setDeptConfig({ ...deptConfig, name: e.target.value })} className="input-field text-sm" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Short Label</label>
                      <input type="text" value={deptConfig.shortLabel || ''} onChange={(e) => setDeptConfig({ ...deptConfig, shortLabel: e.target.value })} className="input-field text-sm" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Brand Color</label>
                      <div className="flex items-center gap-2">
                        <input type="color" value={deptConfig.themeColor || unit.themeColor} onChange={(e) => setDeptConfig({ ...deptConfig, themeColor: e.target.value })} className="h-10 w-12 rounded-lg border border-slate-200 cursor-pointer" />
                        <input type="text" value={deptConfig.themeColor || ''} onChange={(e) => setDeptConfig({ ...deptConfig, themeColor: e.target.value })} className="input-field text-xs flex-1" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Hero Content & Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">2. Hero Section &amp; Banner</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Hero Badge</label>
                    <input type="text" value={deptConfig.hero?.badge || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), badge: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Main Heading</label>
                    <input type="text" value={deptConfig.hero?.heading || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), heading: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Subheading / Tagline</label>
                    <input type="text" value={deptConfig.hero?.subheading || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), subheading: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Hero Description</label>
                    <textarea rows="2" value={deptConfig.hero?.description || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), description: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Primary Button Text</label>
                    <input type="text" value={deptConfig.hero?.ctaPrimaryText || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), ctaPrimaryText: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Secondary Button Text</label>
                    <input type="text" value={deptConfig.hero?.ctaSecondaryText || ''} onChange={(e) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), ctaSecondaryText: e.target.value } })} className="input-field text-sm" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="btn-secondary text-xs px-3 py-2 inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> {deptConfig.hero?.bannerImage ? 'Change Hero Banner' : 'Upload Hero Banner'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadUnitAsset(e.target.files?.[0], (url) => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), bannerImage: url } }))}
                    />
                  </label>
                  {deptConfig.hero?.bannerImage && (
                    <>
                      <img
                        src={deptConfig.hero.bannerImage.startsWith('/uploads/') ? `/api${deptConfig.hero.bannerImage}` : deptConfig.hero.bannerImage}
                        alt="Hero Banner"
                        className="h-12 w-24 rounded-lg object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setDeptConfig({ ...deptConfig, hero: { ...(deptConfig.hero || {}), bannerImage: '' } })}
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        Remove Banner
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 3. About, Mission & Vision */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">3. About, Mission &amp; Vision</h3>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">About Title</label>
                  <input type="text" value={deptConfig.about?.title || ''} onChange={(e) => setDeptConfig({ ...deptConfig, about: { ...(deptConfig.about || {}), title: e.target.value } })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">About Description</label>
                  <textarea rows="3" value={deptConfig.about?.description || ''} onChange={(e) => setDeptConfig({ ...deptConfig, about: { ...(deptConfig.about || {}), description: e.target.value } })} className="input-field text-sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Mission</label>
                    <textarea rows="2" value={deptConfig.about?.mission || ''} onChange={(e) => setDeptConfig({ ...deptConfig, about: { ...(deptConfig.about || {}), mission: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Vision</label>
                    <textarea rows="2" value={deptConfig.about?.vision || ''} onChange={(e) => setDeptConfig({ ...deptConfig, about: { ...(deptConfig.about || {}), vision: e.target.value } })} className="input-field text-sm" />
                  </div>
                </div>
              </div>

              {/* 4. Stats & KPIs */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-extrabold text-sm text-slate-900">4. Highlight Stats ({(deptConfig.stats || []).length})</h3>
                  <button
                    type="button"
                    onClick={() => setDeptConfig({ ...deptConfig, stats: [...(deptConfig.stats || []), { value: '', label: '', icon: 'award' }] })}
                    className="btn-secondary text-xs px-3 py-1 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Stat
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(deptConfig.stats || []).map((st, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <input
                        type="text"
                        placeholder="Value (e.g. 2,500+)"
                        value={st.value || ''}
                        onChange={(e) => {
                          const next = [...(deptConfig.stats || [])];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setDeptConfig({ ...deptConfig, stats: next });
                        }}
                        className="input-field text-xs w-28"
                      />
                      <input
                        type="text"
                        placeholder="Label (e.g. Alumni)"
                        value={st.label || ''}
                        onChange={(e) => {
                          const next = [...(deptConfig.stats || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setDeptConfig({ ...deptConfig, stats: next });
                        }}
                        className="input-field text-xs flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setDeptConfig({ ...deptConfig, stats: (deptConfig.stats || []).filter((_, i) => i !== idx) })}
                        className="text-red-500 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Circulars / Notices & Gallery */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="font-extrabold text-sm text-slate-900">5. Notices &amp; Circulars ({(deptConfig.notices || []).length})</h3>
                    <button
                      type="button"
                      onClick={() => setDeptConfig({ ...deptConfig, notices: [{ title: '', description: '', category: 'General', badge: 'New' }, ...(deptConfig.notices || [])] })}
                      className="btn-secondary text-xs px-3 py-1 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Notice
                    </button>
                  </div>
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {(deptConfig.notices || []).map((n, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Notice Title"
                            value={n.title || ''}
                            onChange={(e) => {
                              const next = [...(deptConfig.notices || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setDeptConfig({ ...deptConfig, notices: next });
                            }}
                            className="input-field text-xs flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => setDeptConfig({ ...deptConfig, notices: (deptConfig.notices || []).filter((_, i) => i !== idx) })}
                            className="text-red-500 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Short description..."
                          value={n.description || ''}
                          onChange={(e) => {
                            const next = [...(deptConfig.notices || [])];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setDeptConfig({ ...deptConfig, notices: next });
                          }}
                          className="input-field text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="font-extrabold text-sm text-slate-900">6. Photo Gallery ({(deptConfig.gallery || []).length})</h3>
                    <label className="btn-secondary text-xs px-3 py-1 inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Add Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadUnitAsset(e.target.files?.[0], (url) => setDeptConfig({ ...deptConfig, gallery: [...(deptConfig.gallery || []), { url, caption: '' }] }))}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
                    {(deptConfig.gallery || []).map((g, idx) => (
                      <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 relative">
                        <img
                          src={g.url?.startsWith('/uploads/') ? `/api${g.url}` : g.url}
                          alt="Gallery"
                          className="w-full h-20 object-cover rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Caption"
                          value={g.caption || ''}
                          onChange={(e) => {
                            const next = [...(deptConfig.gallery || [])];
                            next[idx] = { ...next[idx], caption: e.target.value };
                            setDeptConfig({ ...deptConfig, gallery: next });
                          }}
                          className="input-field text-[11px] py-1"
                        />
                        <button
                          type="button"
                          onClick={() => setDeptConfig({ ...deptConfig, gallery: (deptConfig.gallery || []).filter((_, i) => i !== idx) })}
                          className="absolute top-3 right-3 bg-white/90 text-red-600 rounded-full p-1 shadow"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 7. Contact & Coordinator */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">7. Contact &amp; Coordinator Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Coordinator Name</label>
                    <input type="text" value={deptConfig.contact?.headName || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), headName: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Role / Designation</label>
                    <input type="text" value={deptConfig.contact?.headRole || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), headRole: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Phone Number</label>
                    <input type="text" value={deptConfig.contact?.phone || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), phone: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Email Address</label>
                    <input type="email" value={deptConfig.contact?.email || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), email: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Office Hours</label>
                    <input type="text" value={deptConfig.contact?.officeHours || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), officeHours: e.target.value } })} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Address</label>
                    <input type="text" value={deptConfig.contact?.address || ''} onChange={(e) => setDeptConfig({ ...deptConfig, contact: { ...(deptConfig.contact || {}), address: e.target.value } })} className="input-field text-sm" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingHomepage || uploadingAsset}
                  className="btn-primary px-6 py-3 text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {savingHomepage ? 'Saving...' : 'Save Logo & Homepage'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Add Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Add {unit.shortName} Student</h3>
              <button type="button" onClick={() => setShowStudentModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await createExcelAdminStudent(studentForm);
                showSuccess(`${unit.shortName} student created`);
                setShowStudentModal(false);
                setStudentForm({ fullName: '', email: '', phone: '', password: '', fatherName: '', city: '', courseIds: [], totalFee: 0, sharedWithSuperAdmin: false });
                loadAll();
              }}
              className="space-y-3"
            >
              <input type="text" required placeholder="Full Name *" value={studentForm.fullName} onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })} className="input-field text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="email" required placeholder="Email *" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} className="input-field text-sm" />
                <input type="tel" required placeholder="Phone *" value={studentForm.phone} onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} className="input-field text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="password" placeholder="Login Password (default: Student@123)" value={studentForm.password} onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} className="input-field text-sm" />
                <input type="text" placeholder="City" value={studentForm.city} onChange={(e) => setStudentForm({ ...studentForm, city: e.target.value })} className="input-field text-sm" />
              </div>
              <select value={studentForm.courseIds[0] || ''} onChange={(e) => setStudentForm({ ...studentForm, courseIds: e.target.value ? [e.target.value] : [] })} className="input-field text-sm">
                <option value="">-- Assign Course (Optional) --</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={studentForm.sharedWithSuperAdmin} onChange={(e) => setStudentForm({ ...studentForm, sharedWithSuperAdmin: e.target.checked })} />
                Share this student with Super Admin Panel immediately
              </label>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Create Student</button>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Course & Fee Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">
                {editingCourseId ? `Edit ${unit.shortName} Course & Fee` : `Add ${unit.shortName} Course & Fee`}
              </h3>
              <button type="button" onClick={() => { setShowCourseModal(false); setEditingCourseId(null); }}><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  if (editingCourseId) {
                    await updateExcelAdminCourse(editingCourseId, courseForm);
                    showSuccess('Course & fee updated');
                  } else {
                    await createExcelAdminCourse(courseForm);
                    showSuccess('Course created');
                  }
                  setShowCourseModal(false);
                  setEditingCourseId(null);
                  setCourseForm(emptyCourseForm);
                  loadAll();
                } catch (err) {
                  showError(err.response?.data?.message || 'Failed to save course');
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Course Name *</label>
                <input type="text" required placeholder="Course Name *" value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} className="input-field text-sm" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Code</label>
                  <input type="text" placeholder={`e.g. ${unit.codePrefix}-01`} value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Duration</label>
                  <input type="text" placeholder="e.g. 6 Months" value={courseForm.duration} onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Category</label>
                  <input type="text" placeholder="Category" value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} className="input-field text-sm" />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
                <input type="checkbox" checked={courseForm.isFree} onChange={(e) => setCourseForm({ ...courseForm, isFree: e.target.checked })} />
                Free Course (₹0 Fee)
              </label>

              {!courseForm.isFree && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">Course Fee Structure</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Student Fee (₹) *</label>
                      <input type="number" min="0" required placeholder="e.g. 6500" value={courseForm.fee} onChange={(e) => setCourseForm({ ...courseForm, fee: e.target.value })} className="input-field text-sm" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Monthly Fee (₹)</label>
                      <input type="number" min="0" placeholder="Optional" value={courseForm.monthlyFee} onChange={(e) => setCourseForm({ ...courseForm, monthlyFee: e.target.value })} className="input-field text-sm" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Certificate Fee (₹)</label>
                      <input type="number" min="0" placeholder="Optional" value={courseForm.certificateFee} onChange={(e) => setCourseForm({ ...courseForm, certificateFee: e.target.value })} className="input-field text-sm" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Registration Fee (₹)</label>
                      <input type="number" min="0" placeholder="Optional" value={courseForm.registrationFee} onChange={(e) => setCourseForm({ ...courseForm, registrationFee: e.target.value })} className="input-field text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fee Display Mode</label>
                      <select value={courseForm.feeDisplayType} onChange={(e) => setCourseForm({ ...courseForm, feeDisplayType: e.target.value })} className="input-field text-sm">
                        <option value="full">Full Course Fee</option>
                        <option value="monthly">Monthly Installment</option>
                        <option value="both">Both (Full + Monthly)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fee Note</label>
                      <input type="text" placeholder="e.g. Exam fee included" value={courseForm.feeNote} onChange={(e) => setCourseForm({ ...courseForm, feeNote: e.target.value })} className="input-field text-sm" />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Description</label>
                <textarea rows="2" placeholder="Course details & outcomes..." value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="input-field text-sm" />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={courseForm.sharedWithSuperAdmin} onChange={(e) => setCourseForm({ ...courseForm, sharedWithSuperAdmin: e.target.checked })} />
                Share &amp; Show in Super Admin Panel
              </label>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">
                {editingCourseId ? 'Update Course & Fee' : 'Save Course & Fee'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Exam Modal */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Schedule {unit.shortName} Exam</h3>
              <button type="button" onClick={() => setShowExamModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await createExcelAdminExam(examForm);
                showSuccess('Exam scheduled');
                setShowExamModal(false);
                loadAll();
              }}
              className="space-y-3"
            >
              <input type="text" required placeholder="Exam Name *" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} className="input-field text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder={`Exam Code (e.g. ${unit.codePrefix}-01)`} value={examForm.examCode} onChange={(e) => setExamForm({ ...examForm, examCode: e.target.value })} className="input-field text-sm" />
                <input type="date" required value={examForm.date} onChange={(e) => setExamForm({ ...examForm, date: e.target.value })} className="input-field text-sm" />
              </div>
              <select required value={examForm.courseId} onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })} className="input-field text-sm">
                <option value="">-- Select Course * --</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Venue" value={examForm.schedule.venue} onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, venue: e.target.value } })} className="input-field text-xs" />
                <input type="text" placeholder="Shift" value={examForm.schedule.shift} onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, shift: e.target.value } })} className="input-field text-xs" />
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={examForm.schedule.registrationOpen} onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, registrationOpen: e.target.checked } })} /> Registration Open</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={examForm.schedule.admitCardPublished} onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, admitCardPublished: e.target.checked } })} /> Publish Admit Cards</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={examForm.sharedWithSuperAdmin} onChange={(e) => setExamForm({ ...examForm, sharedWithSuperAdmin: e.target.checked })} /> Share with Super Admin</label>
              </div>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Create Exam</button>
            </form>
          </div>
        </div>
      )}

      {/* Question Builder Modal */}
      {questionExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Questions: {questionExam.name}</h3>
              <button type="button" onClick={() => setQuestionExam(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {(questionExam.questions || []).map((q, idx) => (
                <div key={idx} className="p-2.5 bg-slate-50 rounded-xl text-xs flex justify-between">
                  <span><strong>Q{idx + 1}.</strong> {q.questionText}</span>
                  <button type="button" onClick={async () => {
                    const qs = [...questionExam.questions];
                    qs.splice(idx, 1);
                    const res = await updateExcelAdminExam(questionExam._id, { questions: qs });
                    setQuestionExam(res.data.exam);
                    loadAll();
                  }} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const qObj = {
                  type: newQ.type,
                  questionText: newQ.questionText,
                  options: newQ.type === 'mcq' ? [newQ.opt0, newQ.opt1, newQ.opt2, newQ.opt3].filter(Boolean) : [],
                  correctOptionIndex: newQ.type === 'subjective' ? -1 : Number(newQ.correctOptionIndex),
                  marks: Number(newQ.marks || 1),
                };
                const res = await updateExcelAdminExam(questionExam._id, { questions: [...(questionExam.questions || []), qObj] });
                setQuestionExam(res.data.exam);
                setNewQ({ type: 'mcq', questionText: '', opt0: '', opt1: '', opt2: '', opt3: '', correctOptionIndex: 0, marks: 1 });
                showSuccess('Question added');
                loadAll();
              }}
              className="space-y-2 border-t pt-3"
            >
              <textarea required rows="2" placeholder="Question text *" value={newQ.questionText} onChange={(e) => setNewQ({ ...newQ, questionText: e.target.value })} className="input-field text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Option 1 *" value={newQ.opt0} onChange={(e) => setNewQ({ ...newQ, opt0: e.target.value })} className="input-field text-xs" />
                <input type="text" placeholder="Option 2 *" value={newQ.opt1} onChange={(e) => setNewQ({ ...newQ, opt1: e.target.value })} className="input-field text-xs" />
                <input type="text" placeholder="Option 3" value={newQ.opt2} onChange={(e) => setNewQ({ ...newQ, opt2: e.target.value })} className="input-field text-xs" />
                <input type="text" placeholder="Option 4" value={newQ.opt3} onChange={(e) => setNewQ({ ...newQ, opt3: e.target.value })} className="input-field text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={newQ.correctOptionIndex} onChange={(e) => setNewQ({ ...newQ, correctOptionIndex: Number(e.target.value) })} className="input-field text-xs">
                  <option value={0}>Correct: Option 1</option>
                  <option value={1}>Correct: Option 2</option>
                  <option value={2}>Correct: Option 3</option>
                  <option value={3}>Correct: Option 4</option>
                </select>
                <input type="number" min="1" placeholder="Marks" value={newQ.marks} onChange={(e) => setNewQ({ ...newQ, marks: e.target.value })} className="input-field text-xs" />
              </div>
              <button type="submit" className="btn-primary w-full text-xs py-2">Add Question</button>
            </form>
          </div>
        </div>
      )}

      {/* Re-eval Modal */}
      {reviewReEval && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Resolve Re-evaluation</h3>
              <button type="button" onClick={() => setReviewReEval(null)}><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await resolveExcelExamReEvaluation(reviewReEval.examId, reviewReEval._id, reviewForm);
                showSuccess('Re-evaluation updated');
                setReviewReEval(null);
                loadAll();
              }}
              className="space-y-3"
            >
              <select value={reviewForm.status} onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })} className="input-field text-xs">
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="under_review">Under Review</option>
              </select>
              <input type="number" placeholder="Updated Marks" value={reviewForm.updatedMarks} onChange={(e) => setReviewForm({ ...reviewForm, updatedMarks: e.target.value })} className="input-field text-xs" />
              <textarea rows="2" placeholder="Remarks" value={reviewForm.adminRemarks} onChange={(e) => setReviewForm({ ...reviewForm, adminRemarks: e.target.value })} className="input-field text-xs" />
              <button type="submit" className="btn-primary w-full text-xs py-2">Save Decision</button>
            </form>
          </div>
        </div>
      )}

      {/* Add Fee Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Create Fee Record</h3>
              <button type="button" onClick={() => setShowFeeModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); await createExcelAdminFee(feeForm); showSuccess('Fee created'); setShowFeeModal(false); loadAll(); }} className="space-y-3">
              <select required value={feeForm.studentId} onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })} className="input-field text-xs">
                <option value="">-- Select Student * --</option>
                {students.map((s) => <option key={s._id} value={s._id}>{s.fullName} ({s.studentIdNo})</option>)}
              </select>
              <select value={feeForm.courseId} onChange={(e) => setFeeForm({ ...feeForm, courseId: e.target.value })} className="input-field text-xs">
                <option value="">-- Course (Optional) --</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" required placeholder="Total Fee (₹)" value={feeForm.totalFee} onChange={(e) => setFeeForm({ ...feeForm, totalFee: e.target.value })} className="input-field text-xs" />
                <input type="number" placeholder="Paid Now (₹)" value={feeForm.paidNow} onChange={(e) => setFeeForm({ ...feeForm, paidNow: e.target.value })} className="input-field text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={feeForm.sharedWithSuperAdmin} onChange={(e) => setFeeForm({ ...feeForm, sharedWithSuperAdmin: e.target.checked })} /> Share with Super Admin</label>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Save Fee</button>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {payModalFee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Record Payment</h3>
              <button type="button" onClick={() => setPayModalFee(null)}><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); await addExcelAdminFeePayment(payModalFee._id, { amount: payAmount, mode: 'cash' }); showSuccess('Payment recorded'); setPayModalFee(null); loadAll(); }} className="space-y-3">
              <input type="number" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="input-field text-sm" />
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Confirm Payment</button>
            </form>
          </div>
        </div>
      )}

      {/* Issue Certificate Modal */}
      {showCertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Issue {unit.shortName} Certificate</h3>
              <button type="button" onClick={() => setShowCertModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); await createExcelAdminCertificate(certForm); showSuccess('Certificate issued'); setShowCertModal(false); loadAll(); }} className="space-y-3">
              <select required value={certForm.studentId} onChange={(e) => setCertForm({ ...certForm, studentId: e.target.value })} className="input-field text-xs">
                <option value="">-- Select Student * --</option>
                {students.map((s) => <option key={s._id} value={s._id}>{s.fullName}</option>)}
              </select>
              <select required value={certForm.courseId} onChange={(e) => setCertForm({ ...certForm, courseId: e.target.value })} className="input-field text-xs">
                <option value="">-- Select Course * --</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Grade (e.g. A+)" value={certForm.grade} onChange={(e) => setCertForm({ ...certForm, grade: e.target.value })} className="input-field text-xs" />
                <input type="number" placeholder="Percentage" value={certForm.percentage} onChange={(e) => setCertForm({ ...certForm, percentage: e.target.value })} className="input-field text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={certForm.sharedWithSuperAdmin} onChange={(e) => setCertForm({ ...certForm, sharedWithSuperAdmin: e.target.checked })} /> Share with Super Admin</label>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Issue Certificate</button>
            </form>
          </div>
        </div>
      )}

      {/* Add Inquiry Modal */}
      {showInqModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Add {unit.shortName} Inquiry</h3>
              <button type="button" onClick={() => setShowInqModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); await createExcelAdminInquiry(inqForm); showSuccess('Inquiry added'); setShowInqModal(false); loadAll(); }} className="space-y-3">
              <input type="text" required placeholder="Name *" value={inqForm.name} onChange={(e) => setInqForm({ ...inqForm, name: e.target.value })} className="input-field text-xs" />
              <input type="tel" required placeholder="Phone *" value={inqForm.phone} onChange={(e) => setInqForm({ ...inqForm, phone: e.target.value })} className="input-field text-xs" />
              <input type="text" placeholder="Course Interest" value={inqForm.courseInterest} onChange={(e) => setInqForm({ ...inqForm, courseInterest: e.target.value })} className="input-field text-xs" />
              <textarea rows="2" placeholder="Message" value={inqForm.message} onChange={(e) => setInqForm({ ...inqForm, message: e.target.value })} className="input-field text-xs" />
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={inqForm.sharedWithSuperAdmin} onChange={(e) => setInqForm({ ...inqForm, sharedWithSuperAdmin: e.target.checked })} /> Share with Super Admin</label>
              <button type="submit" className="btn-primary w-full text-xs py-2.5">Save Inquiry</button>
            </form>
          </div>
        </div>
      )}

      {activeInqLead && (
        <LeadDetailDrawer
          lead={activeInqLead}
          onClose={() => setActiveInqLead(null)}
          canAssign={false}
          canHandover={false}
          onStageChange={async (id, payload) => {
            const res = await updateExcelAdminInquiry(id, payload);
            setInquiries((prev) => prev.map((x) => (x._id === id ? res.data.inquiry : x)));
            setActiveInqLead(res.data.inquiry);
            showSuccess('Lead updated');
          }}
          onAddFollowUp={async (id, payload) => {
            const res = await addExcelAdminInquiryFollowUp(id, payload);
            setInquiries((prev) => prev.map((x) => (x._id === id ? res.data.inquiry : x)));
            setActiveInqLead(res.data.inquiry);
            showSuccess('Follow-up logged');
          }}
        />
      )}
    </div>
  );
}
