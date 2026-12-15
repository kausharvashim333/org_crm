import { useState, useEffect } from 'react';
import {
  getExams,
  createExam,
  updateExam,
  deleteExam,
  getCourses,
  getBatches,
  getAdminDepartments,
  getAdminExamRegistrations,
  getAdminExamReEvaluations,
  updateExamRegistration,
  approveAllExamRegistrations,
  toggleAdmitCardsPublish,
  resolveExamReEvaluation,
  getExamAnalytics,
  submitExamResults,
  gradeSubmission,
  getStudents,
} from '../../api';
import { useToast } from '../../context/ToastContext';
import {
  ClipboardList, Plus, Calendar, Clock, MapPin, Users, Award,
  CheckCircle2, XCircle, Printer, BarChart3, Trash2, Edit3,
  RefreshCw, FileCheck2, AlertCircle, X, Save, HelpCircle, Check
} from 'lucide-react';

const emptyExamForm = {
  name: '',
  examCode: '',
  departmentSlug: 'excel-skill-development-center',
  courseId: '',
  batchId: '',
  examType: 'internal',
  date: '',
  maxMarks: 100,
  passingMarks: 40,
  syllabus: '',
  status: 'scheduled',
  schedule: {
    startTime: '10:00 AM',
    endTime: '11:30 AM',
    reportingTime: '09:30 AM',
    shift: 'Morning Shift',
    venue: 'Excel Skill Computer Lab',
    registrationOpen: true,
    autoApproveRegistration: false,
    registrationDeadline: '',
    admitCardPublished: false,
  },
  examSettings: {
    durationMinutes: 60,
    isOnline: true,
    showResultsImmediately: true,
    allowRetake: false,
    negativeMarkingEnabled: false,
    instructions: 'Bring your printed Admit Card and valid photo ID. Read all questions carefully.',
  },
};

export default function AdminExams() {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState('exams');
  const [loading, setLoading] = useState(true);

  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [reEvaluations, setReEvaluations] = useState([]);

  const [unitFilter, setUnitFilter] = useState('all');

  // Create / Edit Exam Modal
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState(emptyExamForm);
  const [savingExam, setSavingExam] = useState(false);

  // Question Builder Modal
  const [questionExam, setQuestionExam] = useState(null);
  const [newQ, setNewQ] = useState({
    type: 'mcq',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctOptionIndex: 0,
    marks: 1,
  });

  // Analytics Modal
  const [analyticsData, setAnalyticsData] = useState(null);

  // Results & Grading Selection
  const [selectedResultExamId, setSelectedResultExamId] = useState('');
  const [resultRows, setResultRows] = useState([]);
  const [savingResults, setSavingResults] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});

  // Re-evaluation Review Modal
  const [reviewReEval, setReviewReEval] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'approved', updatedMarks: '', adminRemarks: '' });
  const [savingReview, setSavingReview] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [exRes, cRes, bRes, dRes, regRes, rvRes, stuRes] = await Promise.all([
        getExams().catch(() => ({ data: { exams: [] } })),
        getCourses().catch(() => ({ data: { courses: [] } })),
        getBatches().catch(() => ({ data: { batches: [] } })),
        getAdminDepartments().catch(() => ({ data: { departments: [] } })),
        getAdminExamRegistrations().catch(() => ({ data: { registrations: [] } })),
        getAdminExamReEvaluations().catch(() => ({ data: { reEvaluations: [] } })),
        getStudents({ limit: 500 }).catch(() => ({ data: { students: [] } })),
      ]);
      const exList = exRes.data?.exams || [];
      setExams(exList);
      setCourses(cRes.data?.courses || []);
      setBatches(bRes.data?.batches || []);
      setDepartments(dRes.data?.departments || []);
      setRegistrations(regRes.data?.registrations || []);
      setReEvaluations(rvRes.data?.reEvaluations || []);
      setStudents(stuRes.data?.students || []);
      if (!selectedResultExamId && exList.length > 0) {
        setSelectedResultExamId(exList[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Sync result editor rows when selectedResultExamId changes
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
    const candidateIds = new Set();
    (ex.registrations || []).forEach((r) => {
      const sid = r.studentId?._id || r.studentId;
      if (sid && r.status === 'approved') candidateIds.add(String(sid));
    });
    (ex.submissions || []).forEach((s) => {
      const sid = s.studentId?._id || s.studentId;
      if (sid) candidateIds.add(String(sid));
    });
    (ex.results || []).forEach((r) => {
      const sid = r.studentId?._id || r.studentId;
      if (sid) candidateIds.add(String(sid));
    });

    // If still empty, include students enrolled in that course
    if (candidateIds.size === 0 && ex.courseId) {
      const cId = String(ex.courseId?._id || ex.courseId);
      students.forEach((st) => {
        if ((st.courseId || []).some((cid) => String(cid?._id || cid) === cId)) {
          candidateIds.add(String(st._id));
        }
      });
    }

    const rows = Array.from(candidateIds).map((sid) => {
      const stu = students.find((s) => String(s._id) === sid);
      const exRes = existingMap.get(sid);
      const sub = (ex.submissions || []).find((s) => String(s.studentId?._id || s.studentId) === sid);
      return {
        studentId: sid,
        fullName: exRes?.studentId?.fullName || stu?.fullName || 'Student',
        studentIdNo: exRes?.studentId?.studentIdNo || stu?.studentIdNo || '',
        marksObtained: exRes?.marksObtained ?? sub?.totalMarksAwarded ?? '',
        remarks: exRes?.remarks || '',
        submission: sub || null,
      };
    });
    setResultRows(rows);
  }, [selectedResultExamId, exams, students]);

  const filteredExams = exams.filter(
    (ex) => unitFilter === 'all' || (ex.departmentSlug || 'excel-skill-development-center') === unitFilter
  );

  const openCreateModal = () => {
    setEditingExamId(null);
    setExamForm({
      ...emptyExamForm,
      courseId: courses[0]?._id || '',
    });
    setShowExamModal(true);
  };

  const openEditModal = (ex) => {
    setEditingExamId(ex._id);
    setExamForm({
      name: ex.name || '',
      examCode: ex.examCode || '',
      departmentSlug: ex.departmentSlug || 'excel-skill-development-center',
      courseId: ex.courseId?._id || ex.courseId || '',
      batchId: ex.batchId?._id || ex.batchId || '',
      examType: ex.examType || 'internal',
      date: ex.date ? new Date(ex.date).toISOString().split('T')[0] : '',
      maxMarks: ex.maxMarks ?? 100,
      passingMarks: ex.passingMarks ?? 40,
      syllabus: ex.syllabus || '',
      status: ex.status || 'scheduled',
      schedule: {
        startTime: ex.schedule?.startTime || '10:00 AM',
        endTime: ex.schedule?.endTime || '11:30 AM',
        reportingTime: ex.schedule?.reportingTime || '09:30 AM',
        shift: ex.schedule?.shift || 'Morning Shift',
        venue: ex.schedule?.venue || 'Excel Skill Computer Lab',
        registrationOpen: ex.schedule?.registrationOpen !== false,
        autoApproveRegistration: Boolean(ex.schedule?.autoApproveRegistration),
        registrationDeadline: ex.schedule?.registrationDeadline
          ? new Date(ex.schedule.registrationDeadline).toISOString().split('T')[0]
          : '',
        admitCardPublished: Boolean(ex.schedule?.admitCardPublished),
      },
      examSettings: {
        durationMinutes: ex.examSettings?.durationMinutes ?? 60,
        isOnline: ex.examSettings?.isOnline !== false,
        showResultsImmediately: ex.examSettings?.showResultsImmediately !== false,
        allowRetake: Boolean(ex.examSettings?.allowRetake),
        negativeMarkingEnabled: Boolean(ex.examSettings?.negativeMarkingEnabled),
        instructions: ex.examSettings?.instructions || '',
      },
    });
    setShowExamModal(true);
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!examForm.name.trim() || !examForm.courseId || !examForm.date) {
      showError('Please fill Exam Name, Course, and Exam Date');
      return;
    }
    setSavingExam(true);
    try {
      const payload = {
        ...examForm,
        maxMarks: Number(examForm.maxMarks || 100),
        passingMarks: Number(examForm.passingMarks || 40),
        batchId: examForm.batchId || undefined,
        schedule: {
          ...examForm.schedule,
          registrationDeadline: examForm.schedule.registrationDeadline || undefined,
        },
        examSettings: {
          ...examForm.examSettings,
          durationMinutes: Number(examForm.examSettings.durationMinutes || 60),
        },
      };
      if (editingExamId) {
        await updateExam(editingExamId, payload);
        showSuccess('Exam updated');
      } else {
        await createExam(payload);
        showSuccess('Exam created and scheduled');
      }
      setShowExamModal(false);
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save exam');
    } finally {
      setSavingExam(false);
    }
  };

  const handleDeleteExam = async (id) => {
    if (!window.confirm('Delete this exam and all its registrations/results?')) return;
    try {
      await deleteExam(id);
      showSuccess('Exam deleted');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleToggleAdmitPublish = async (exam) => {
    try {
      const next = !exam.schedule?.admitCardPublished;
      await toggleAdmitCardsPublish(exam._id, next);
      showSuccess(next ? 'Admit Cards published to approved students!' : 'Admit Cards unpublished');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to toggle admit cards');
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!questionExam || !newQ.questionText.trim()) return;
    const qObj = {
      type: newQ.type,
      questionText: newQ.questionText.trim(),
      options: newQ.type === 'mcq' ? [newQ.opt0, newQ.opt1, newQ.opt2, newQ.opt3].map((s) => s.trim()).filter(Boolean) : [],
      correctOptionIndex: newQ.type === 'subjective' ? -1 : Number(newQ.correctOptionIndex),
      marks: Number(newQ.marks || 1),
    };
    const updatedQuestions = [...(questionExam.questions || []), qObj];
    try {
      const res = await updateExam(questionExam._id, { questions: updatedQuestions });
      setQuestionExam(res.data.exam);
      setNewQ({ type: 'mcq', questionText: '', opt0: '', opt1: '', opt2: '', opt3: '', correctOptionIndex: 0, marks: 1 });
      showSuccess('Question added');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add question');
    }
  };

  const handleRemoveQuestion = async (idx) => {
    if (!questionExam) return;
    const updatedQuestions = [...(questionExam.questions || [])];
    updatedQuestions.splice(idx, 1);
    try {
      const res = await updateExam(questionExam._id, { questions: updatedQuestions });
      setQuestionExam(res.data.exam);
      showSuccess('Question removed');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to remove question');
    }
  };

  const handleRegistrationDecision = async (examId, regId, status) => {
    try {
      await updateExamRegistration(examId, regId, { status });
      showSuccess(`Registration ${status}`);
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update registration');
    }
  };

  const handleApproveAll = async (examId) => {
    try {
      await approveAllExamRegistrations(examId);
      showSuccess('All pending registrations approved & Roll Numbers generated!');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to approve all');
    }
  };

  const handleDeclareResults = async () => {
    if (!selectedResultExamId) return;
    setSavingResults(true);
    try {
      const payload = resultRows
        .filter((r) => r.marksObtained !== '' && r.marksObtained !== null)
        .map((r) => ({
          studentId: r.studentId,
          marksObtained: Number(r.marksObtained),
          remarks: r.remarks,
        }));
      await submitExamResults(selectedResultExamId, payload);
      showSuccess('Results saved and declared!');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save results');
    } finally {
      setSavingResults(false);
    }
  };

  const handleSaveManualGrade = async (e) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    const grades = Object.entries(gradeInputs).map(([questionId, marksAwarded]) => ({
      questionId,
      marksAwarded: Number(marksAwarded || 0),
    }));
    try {
      await gradeSubmission(gradingSubmission.examId, gradingSubmission.studentId, grades);
      showSuccess('Subjective grades updated!');
      setGradingSubmission(null);
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update grades');
    }
  };

  const handleSaveReEvalReview = async (e) => {
    e.preventDefault();
    if (!reviewReEval) return;
    setSavingReview(true);
    try {
      await resolveExamReEvaluation(reviewReEval.examId, reviewReEval._id, {
        status: reviewForm.status,
        updatedMarks: reviewForm.updatedMarks !== '' ? Number(reviewForm.updatedMarks) : undefined,
        adminRemarks: reviewForm.adminRemarks,
      });
      showSuccess('Re-evaluation resolved!');
      setReviewReEval(null);
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to resolve re-evaluation');
    } finally {
      setSavingReview(false);
    }
  };

  const handleOpenAnalytics = async (examId) => {
    try {
      const res = await getExamAnalytics(examId);
      setAnalyticsData(res.data?.analytics || null);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load analytics');
    }
  };

  const pendingRegCount = registrations.filter((r) => r.status === 'pending').length;
  const pendingReEvalCount = reEvaluations.filter((r) => ['pending', 'under_review'].includes(r.status)).length;
  const selectedResultExam = exams.find((e) => e._id === selectedResultExamId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Examination &amp; Assessment Suite</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-0.5">
            Schedule exams, approve student registrations, publish Admit Cards, declare results &amp; handle re-evaluations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadAll} className="btn-secondary text-xs flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-primary text-xs sm:text-sm flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl"
          >
            <Plus className="w-4 h-4" /> Schedule New Exam
          </button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { key: 'exams', label: `Exam Schedule (${filteredExams.length})`, icon: Calendar },
            { key: 'registrations', label: `Registrations & Admit Cards (${pendingRegCount} pending)`, icon: FileCheck2 },
            { key: 'results', label: 'Results & Grading', icon: Award },
            { key: 're-evaluations', label: `Re-evaluation Requests (${pendingReEvalCount} pending)`, icon: AlertCircle },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  activeTab === t.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="input-field text-xs w-full sm:w-56"
        >
          <option value="all">All Units / Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* TAB 1: Exam Schedule & Management */}
      {activeTab === 'exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredExams.length === 0 ? (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-bold text-slate-700">No exams scheduled yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">Click &quot;Schedule New Exam&quot; to create an exam schedule, add questions, and open registrations.</p>
              <button type="button" onClick={openCreateModal} className="btn-primary text-xs px-4 py-2">
                + Schedule New Exam
              </button>
            </div>
          ) : (
            filteredExams.map((ex) => {
              const regCount = ex.registrations?.length || 0;
              const approvedRegs = ex.registrations?.filter((r) => r.status === 'approved').length || 0;
              return (
                <div key={ex._id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                          {ex.examCode || `EXM-${ex._id.slice(-4).toUpperCase()}`}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                          {ex.examType}
                        </span>
                        {ex.schedule?.admitCardPublished && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Admit Card Live
                          </span>
                        )}
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-base mt-1.5">{ex.name}</h3>
                      <p className="text-xs text-slate-500">
                        {ex.courseId?.name || 'Course'} {ex.batchId?.name ? `· ${ex.batchId.name}` : ''}
                      </p>
                    </div>
                    <select
                      value={ex.status}
                      onChange={async (e) => {
                        await updateExam(ex._id, { status: e.target.value });
                        showSuccess('Exam status updated');
                        loadAll();
                      }}
                      className="text-xs font-bold px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 h-8 min-h-0"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="result_declared">Result Declared</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{new Date(ex.date).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{ex.schedule?.startTime || '10:00 AM'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="truncate">{ex.schedule?.venue || 'Lab'}</span>
                    </div>
                    <div className="text-slate-600">
                      Questions: <strong>{ex.questions?.length || 0}</strong>
                    </div>
                    <div className="text-slate-600">
                      Registrations: <strong>{approvedRegs}/{regCount}</strong>
                    </div>
                    <div className="text-slate-600">
                      Marks: <strong>{ex.passingMarks}/{ex.maxMarks}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditModal(ex)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionExam(ex)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> Questions ({ex.questions?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAdmitPublish(ex)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        ex.schedule?.admitCardPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {ex.schedule?.admitCardPublished ? 'Admit Card Published' : 'Publish Admit Cards'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAnalytics(ex._id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <BarChart3 className="w-3.5 h-3.5" /> Analytics
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(ex._id)}
                      className="ml-auto p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete Exam"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Registrations & Admit Cards */}
      {activeTab === 'registrations' && (
        <div className="space-y-5">
          {/* Quick Exam Admit Card & Approve All Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExams.map((ex) => {
              const pending = (ex.registrations || []).filter((r) => r.status === 'pending').length;
              const approved = (ex.registrations || []).filter((r) => r.status === 'approved').length;
              return (
                <div key={ex._id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{ex.name}</h4>
                    <p className="text-xs text-slate-500">
                      Approved: <strong>{approved}</strong> · Pending: <strong className="text-amber-600">{pending}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pending > 0 && (
                      <button
                        type="button"
                        onClick={() => handleApproveAll(ex._id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Approve All ({pending})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleAdmitPublish(ex)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        ex.schedule?.admitCardPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {ex.schedule?.admitCardPublished ? 'Admit Cards Live' : 'Publish Admit Cards'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">All Student Exam Registrations ({registrations.length})</h3>
            </div>
            {registrations.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-sm">No student registrations submitted yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Exam &amp; Course</th>
                      <th className="p-3.5">Roll No / Seat</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.map((reg) => (
                      <tr key={reg._id} className="hover:bg-slate-50">
                        <td className="p-3.5">
                          <p className="font-bold text-slate-900">{reg.studentId?.fullName || 'Student'}</p>
                          <p className="text-[11px] text-slate-500">{reg.studentId?.studentIdNo || reg.studentId?.email}</p>
                        </td>
                        <td className="p-3.5">
                          <p className="font-semibold text-slate-800">{reg.examName}</p>
                          <p className="text-[11px] text-slate-500">{reg.courseName}</p>
                        </td>
                        <td className="p-3.5 font-mono">
                          {reg.rollNumber ? (
                            <>
                              <span className="font-bold text-indigo-700">{reg.rollNumber}</span>
                              <span className="block text-[10px] text-slate-500">Seat: {reg.seatNo} · {reg.admitCardCode}</span>
                            </>
                          ) : (
                            <span className="text-slate-400">Assigned on approval</span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              reg.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : reg.status === 'rejected'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1.5">
                          {reg.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleRegistrationDecision(reg.examId, reg._id, 'approved')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            >
                              Approve
                            </button>
                          )}
                          {reg.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleRegistrationDecision(reg.examId, reg._id, 'rejected')}
                              className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold"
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
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Results & Manual Grading */}
      {activeTab === 'results' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3 flex-1">
              <label className="text-xs font-bold text-slate-600 whitespace-nowrap">Select Exam:</label>
              <select
                value={selectedResultExamId}
                onChange={(e) => setSelectedResultExamId(e.target.value)}
                className="input-field text-xs max-w-md"
              >
                <option value="">-- Choose an Exam --</option>
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>
                    {ex.name} ({ex.courseId?.name || 'Course'})
                  </option>
                ))}
              </select>
            </div>
            {selectedResultExam && resultRows.length > 0 && (
              <button
                type="button"
                disabled={savingResults}
                onClick={handleDeclareResults}
                className="btn-primary text-xs px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> {savingResults ? 'Publishing...' : 'Save & Declare Results'}
              </button>
            )}
          </div>

          {!selectedResultExam ? (
            <p className="text-sm text-slate-400 text-center py-8">Select an exam above to enter marks, manually grade subjective tests, and declare results.</p>
          ) : resultRows.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No approved registrations, online submissions, or enrolled students found for this exam yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Student</th>
                    <th className="p-3">Online Submission</th>
                    <th className="p-3">Marks (Max {selectedResultExam.maxMarks})</th>
                    <th className="p-3">Remarks</th>
                    <th className="p-3 text-right">Manual Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultRows.map((row, idx) => (
                    <tr key={row.studentId} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-bold text-slate-900">{row.fullName}</p>
                        <p className="text-[11px] text-slate-500">{row.studentIdNo}</p>
                      </td>
                      <td className="p-3">
                        {row.submission ? (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                            Submitted ({row.submission.totalMarksAwarded})
                          </span>
                        ) : (
                          <span className="text-slate-400">Offline / Not submitted</span>
                        )}
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="0"
                          max={selectedResultExam.maxMarks}
                          value={row.marksObtained}
                          onChange={(e) => {
                            const copy = [...resultRows];
                            copy[idx].marksObtained = e.target.value;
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
                            copy[idx].remarks = e.target.value;
                            setResultRows(copy);
                          }}
                          placeholder="Optional remarks"
                          className="input-field text-xs"
                        />
                      </td>
                      <td className="p-3 text-right">
                        {row.submission && (
                          <button
                            type="button"
                            onClick={() => {
                              const initialGrades = {};
                              (row.submission.answers || []).forEach((a) => {
                                initialGrades[a.questionId] = a.marksAwarded ?? 0;
                              });
                              setGradeInputs(initialGrades);
                              setGradingSubmission({
                                examId: selectedResultExam._id,
                                studentId: row.studentId,
                                studentName: row.fullName,
                                submission: row.submission,
                                questions: selectedResultExam.questions || [],
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold"
                          >
                            Grade Answers
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Re-evaluation Requests */}
      {activeTab === 're-evaluations' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">Student Re-evaluation Requests ({reEvaluations.length})</h3>
          </div>
          {reEvaluations.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm">No re-evaluation requests submitted yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reEvaluations.map((rv) => (
                <div key={rv._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-900 text-sm">{rv.studentId?.fullName || 'Student'}</h4>
                      <span className="text-xs text-slate-400">({rv.studentId?.studentIdNo || rv.studentId?.email})</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          rv.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : rv.status === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {rv.status}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-indigo-700">
                      {rv.examName} ({rv.courseName}) · Previous Marks: {rv.previousMarks}/{rv.maxMarks}
                      {rv.updatedMarks !== undefined && rv.updatedMarks !== null && (
                        <> → Updated: <strong className="text-emerald-600">{rv.updatedMarks}/{rv.maxMarks}</strong></>
                      )}
                    </p>
                    <p className="text-xs text-slate-600"><strong>Reason:</strong> {rv.reason}</p>
                    {rv.adminRemarks && (
                      <p className="text-xs text-slate-500"><strong>Admin Remarks:</strong> {rv.adminRemarks}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewReEval(rv);
                      setReviewForm({
                        status: rv.status === 'pending' ? 'approved' : rv.status,
                        updatedMarks: rv.updatedMarks ?? rv.previousMarks ?? '',
                        adminRemarks: rv.adminRemarks || '',
                      });
                    }}
                    className="btn-primary text-xs px-4 py-2 shrink-0"
                  >
                    Review &amp; Update
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Exam Modal */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingExamId ? 'Edit Exam & Schedule' : 'Schedule New Exam'}
              </h2>
              <button type="button" onClick={() => setShowExamModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveExam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exam Name *</label>
                  <input
                    type="text"
                    required
                    value={examForm.name}
                    onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
                    placeholder="e.g. ADCA Final Practical & Theory Exam"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exam Code</label>
                  <input
                    type="text"
                    value={examForm.examCode}
                    onChange={(e) => setExamForm({ ...examForm, examCode: e.target.value })}
                    placeholder="e.g. ESDC-2026-01"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department / Unit</label>
                  <select
                    value={examForm.departmentSlug}
                    onChange={(e) => setExamForm({ ...examForm, departmentSlug: e.target.value })}
                    className="input-field text-sm"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d.slug}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Course *</label>
                  <select
                    required
                    value={examForm.courseId}
                    onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="">-- Select Course --</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Batch (Optional)</label>
                  <select
                    value={examForm.batchId}
                    onChange={(e) => setExamForm({ ...examForm, batchId: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="">All Batches / Open Exam</option>
                    {batches.map((b) => (
                      <option key={b._id} value={b._id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exam Date *</label>
                  <input
                    type="date"
                    required
                    value={examForm.date}
                    onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="text"
                    value={examForm.schedule.startTime}
                    onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, startTime: e.target.value } })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="text"
                    value={examForm.schedule.endTime}
                    onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, endTime: e.target.value } })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reporting Time</label>
                  <input
                    type="text"
                    value={examForm.schedule.reportingTime}
                    onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, reportingTime: e.target.value } })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shift</label>
                  <input
                    type="text"
                    value={examForm.schedule.shift}
                    onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, shift: e.target.value } })}
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Venue / Exam Center</label>
                  <input
                    type="text"
                    value={examForm.schedule.venue}
                    onChange={(e) => setExamForm({ ...examForm, schedule: { ...examForm.schedule, venue: e.target.value } })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Marks</label>
                  <input
                    type="number"
                    value={examForm.maxMarks}
                    onChange={(e) => setExamForm({ ...examForm, maxMarks: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Passing Marks</label>
                  <input
                    type="number"
                    value={examForm.passingMarks}
                    onChange={(e) => setExamForm({ ...examForm, passingMarks: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    value={examForm.examSettings.durationMinutes}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        examSettings: { ...examForm.examSettings, durationMinutes: e.target.value },
                      })
                    }
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Registration Deadline</label>
                  <input
                    type="date"
                    value={examForm.schedule.registrationDeadline}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        schedule: { ...examForm.schedule, registrationDeadline: e.target.value },
                      })
                    }
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Instructions (Shown on Admit Card &amp; Exam)</label>
                <textarea
                  rows="2"
                  value={examForm.examSettings.instructions}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      examSettings: { ...examForm.examSettings, instructions: e.target.value },
                    })
                  }
                  className="input-field text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.schedule.registrationOpen}
                    onChange={(e) =>
                      setExamForm({ ...examForm, schedule: { ...examForm.schedule, registrationOpen: e.target.checked } })
                    }
                  />
                  Registration Open
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.schedule.autoApproveRegistration}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        schedule: { ...examForm.schedule, autoApproveRegistration: e.target.checked },
                      })
                    }
                  />
                  Auto-Approve Registrations
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.schedule.admitCardPublished}
                    onChange={(e) =>
                      setExamForm({ ...examForm, schedule: { ...examForm.schedule, admitCardPublished: e.target.checked } })
                    }
                  />
                  Publish Admit Cards
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.examSettings.isOnline}
                    onChange={(e) =>
                      setExamForm({ ...examForm, examSettings: { ...examForm.examSettings, isOnline: e.target.checked } })
                    }
                  />
                  Online Exam Enabled
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowExamModal(false)} className="btn-secondary text-xs px-4 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={savingExam} className="btn-primary text-xs px-5 py-2">
                  {savingExam ? 'Saving...' : editingExamId ? 'Update Exam' : 'Create Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Builder Modal */}
      {questionExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Questions: {questionExam.name}</h2>
                <p className="text-xs text-slate-500">Total Questions: {questionExam.questions?.length || 0}</p>
              </div>
              <button type="button" onClick={() => setQuestionExam(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(questionExam.questions || []).map((q, idx) => (
                <div key={q._id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      Q{idx + 1}. {q.questionText}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Type: {q.type.toUpperCase()} · Marks: {q.marks}
                      {q.options?.length > 0 && ` · Options: ${q.options.join(' | ')} (Ans #${q.correctOptionIndex + 1})`}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleRemoveQuestion(idx)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddQuestion} className="border-t border-slate-100 pt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newQ.type}
                  onChange={(e) => setNewQ({ ...newQ, type: e.target.value })}
                  className="input-field text-xs"
                >
                  <option value="mcq">Multiple Choice (MCQ)</option>
                  <option value="true_false">True / False</option>
                  <option value="subjective">Subjective (Manual Grade)</option>
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Marks"
                  value={newQ.marks}
                  onChange={(e) => setNewQ({ ...newQ, marks: e.target.value })}
                  className="input-field text-xs"
                />
              </div>
              <textarea
                rows="2"
                required
                placeholder="Question text *"
                value={newQ.questionText}
                onChange={(e) => setNewQ({ ...newQ, questionText: e.target.value })}
                className="input-field text-xs"
              />
              {newQ.type === 'mcq' && (
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Option 1 *" value={newQ.opt0} onChange={(e) => setNewQ({ ...newQ, opt0: e.target.value })} className="input-field text-xs" />
                  <input type="text" placeholder="Option 2 *" value={newQ.opt1} onChange={(e) => setNewQ({ ...newQ, opt1: e.target.value })} className="input-field text-xs" />
                  <input type="text" placeholder="Option 3" value={newQ.opt2} onChange={(e) => setNewQ({ ...newQ, opt2: e.target.value })} className="input-field text-xs" />
                  <input type="text" placeholder="Option 4" value={newQ.opt3} onChange={(e) => setNewQ({ ...newQ, opt3: e.target.value })} className="input-field text-xs" />
                </div>
              )}
              {newQ.type !== 'subjective' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Correct Option</label>
                  <select
                    value={newQ.correctOptionIndex}
                    onChange={(e) => setNewQ({ ...newQ, correctOptionIndex: Number(e.target.value) })}
                    className="input-field text-xs"
                  >
                    {newQ.type === 'true_false' ? (
                      <>
                        <option value={0}>True</option>
                        <option value={1}>False</option>
                      </>
                    ) : (
                      <>
                        <option value={0}>Option 1</option>
                        <option value={1}>Option 2</option>
                        <option value={2}>Option 3</option>
                        <option value={3}>Option 4</option>
                      </>
                    )}
                  </select>
                </div>
              )}
              <button type="submit" className="btn-primary text-xs w-full py-2.5 flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" /> Add Question to Exam
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Subjective Manual Grading Modal */}
      {gradingSubmission && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Grade Submission: {gradingSubmission.studentName}</h3>
              <button type="button" onClick={() => setGradingSubmission(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveManualGrade} className="space-y-3">
              {(gradingSubmission.submission.answers || []).map((ans, i) => {
                const q = gradingSubmission.questions.find((qq) => String(qq._id) === String(ans.questionId));
                return (
                  <div key={ans.questionId || i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <p className="font-bold text-slate-900">{q?.questionText || `Question ${i + 1}`}</p>
                    <p className="text-slate-600">
                      Student Answer: <strong>{ans.textAnswer || (ans.selectedOptionIndex >= 0 ? `Option #${ans.selectedOptionIndex + 1}` : 'Skipped')}</strong>
                    </p>
                    <div className="flex items-center gap-2">
                      <label className="font-semibold text-slate-700">Marks Awarded (Max {q?.marks || 1}):</label>
                      <input
                        type="number"
                        value={gradeInputs[ans.questionId] ?? 0}
                        onChange={(e) => setGradeInputs({ ...gradeInputs, [ans.questionId]: e.target.value })}
                        className="input-field text-xs w-24"
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setGradingSubmission(null)} className="btn-secondary text-xs px-4 py-2">Cancel</button>
                <button type="submit" className="btn-primary text-xs px-4 py-2">Save Grades</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Re-evaluation Review Modal */}
      {reviewReEval && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base">Resolve Re-evaluation</h3>
              <button type="button" onClick={() => setReviewReEval(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs bg-slate-50 p-3 rounded-xl space-y-1">
              <p><strong>Student:</strong> {reviewReEval.studentId?.fullName}</p>
              <p><strong>Exam:</strong> {reviewReEval.examName}</p>
              <p><strong>Previous Marks:</strong> {reviewReEval.previousMarks}/{reviewReEval.maxMarks}</p>
              <p><strong>Reason:</strong> {reviewReEval.reason}</p>
            </div>
            <form onSubmit={handleSaveReEvalReview} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Decision Status</label>
                <select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                  className="input-field text-xs"
                >
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved (Marks Updated)</option>
                  <option value="rejected">Rejected (No Change)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Updated Marks (Optional)</label>
                <input
                  type="number"
                  min="0"
                  max={reviewReEval.maxMarks}
                  value={reviewForm.updatedMarks}
                  onChange={(e) => setReviewForm({ ...reviewForm, updatedMarks: e.target.value })}
                  className="input-field text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Remarks</label>
                <textarea
                  rows="2"
                  value={reviewForm.adminRemarks}
                  onChange={(e) => setReviewForm({ ...reviewForm, adminRemarks: e.target.value })}
                  placeholder="Verification summary..."
                  className="input-field text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReviewReEval(null)} className="btn-secondary text-xs px-4 py-2">Cancel</button>
                <button type="submit" disabled={savingReview} className="btn-primary text-xs px-4 py-2">
                  {savingReview ? 'Saving...' : 'Save Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {analyticsData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Analytics: {analyticsData.examName}</h3>
              <button type="button" onClick={() => setAnalyticsData(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xl font-black text-slate-900">{analyticsData.totalSubmissions}</p>
                <p className="text-[11px] text-slate-500 font-semibold">Submissions</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-xl font-black text-emerald-700">{analyticsData.passRate}%</p>
                <p className="text-[11px] text-emerald-700 font-semibold">Pass Rate</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-xl font-black text-indigo-700">{analyticsData.avgScore}</p>
                <p className="text-[11px] text-indigo-700 font-semibold">Avg Score</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-xl font-black text-amber-700">{analyticsData.totalTabSwitches}</p>
                <p className="text-[11px] text-amber-700 font-semibold">Tab Switches</p>
              </div>
            </div>
            {(analyticsData.studentPerformance || []).length > 0 && (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                {analyticsData.studentPerformance.map((sp, i) => (
                  <div key={i} className="py-2 flex items-center justify-between">
                    <span className="font-bold text-slate-800">{sp.studentName}</span>
                    <span>
                      {sp.totalMarksAwarded}/{sp.maxMarks} ({sp.percentage}% · <strong>{sp.grade}</strong>)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
