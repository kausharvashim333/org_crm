import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getStudentAvailableExams,
  registerForExam,
  getExamAdmitCard,
  requestExamReEvaluation,
} from '../api';
import { useToast } from '../context/ToastContext';
import {
  ClipboardList, Calendar, Clock, MapPin, PlayCircle, CheckCircle2,
  Printer, Award, RefreshCw, AlertCircle, FileCheck2, Send, X, QrCode, UserCheck
} from 'lucide-react';

export default function StudentExamSuite({ pastResults = [] }) {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  const [subTab, setSubTab] = useState('schedule');
  const [loading, setLoading] = useState(true);
  const [availableExams, setAvailableExams] = useState([]);
  const [allExams, setAllExams] = useState([]);
  const [reEvaluations, setReEvaluations] = useState([]);

  const [registeringId, setRegisteringId] = useState(null);
  const [admitCardLoadingId, setAdmitCardLoadingId] = useState(null);
  const [admitCardModal, setAdmitCardModal] = useState(null);

  const [reEvalTarget, setReEvalTarget] = useState(null);
  const [reEvalReason, setReEvalReason] = useState('');
  const [reEvalSubmitting, setReEvalSubmitting] = useState(false);

  const loadExamSuite = async () => {
    setLoading(true);
    try {
      const res = await getStudentAvailableExams();
      setAvailableExams(res.data?.exams || []);
      setAllExams(res.data?.allExams || []);
      setReEvaluations(res.data?.reEvaluations || []);
    } catch {
      // Keep graceful empty state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExamSuite();
  }, []);

  const handleRegister = async (examId) => {
    setRegisteringId(examId);
    try {
      const res = await registerForExam(examId);
      showSuccess(res.data?.message || 'Registration submitted!');
      loadExamSuite();
    } catch (err) {
      showError(err.response?.data?.message || 'Registration failed');
    } finally {
      setRegisteringId(null);
    }
  };

  const handleOpenAdmitCard = async (examId) => {
    setAdmitCardLoadingId(examId);
    try {
      const res = await getExamAdmitCard(examId);
      setAdmitCardModal(res.data?.admitCard || null);
    } catch (err) {
      showError(err.response?.data?.message || 'Unable to load admit card');
    } finally {
      setAdmitCardLoadingId(null);
    }
  };

  const handleSubmitReEval = async (e) => {
    e.preventDefault();
    if (!reEvalTarget || !reEvalReason.trim()) return;
    setReEvalSubmitting(true);
    try {
      const res = await requestExamReEvaluation(reEvalTarget._id, reEvalReason.trim());
      showSuccess(res.data?.message || 'Re-evaluation request submitted');
      setReEvalTarget(null);
      setReEvalReason('');
      loadExamSuite();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit re-evaluation');
    } finally {
      setReEvalSubmitting(false);
    }
  };

  // Combine results from allExams and dashboard pastResults without duplicates
  const declaredFromSuite = allExams
    .filter((ex) => ex.result || ex.submission)
    .map((ex) => {
      const marks = ex.result?.marksObtained ?? ex.submission?.totalMarksAwarded ?? 0;
      const status = ex.result?.status ?? ex.submission?.status ?? 'fail';
      const grade = ex.result?.grade ?? ex.submission?.grade ?? 'F';
      return {
        _id: ex._id,
        name: ex.name,
        examCode: ex.examCode,
        courseName: ex.courseName,
        examType: ex.examType,
        date: ex.date,
        maxMarks: ex.maxMarks,
        marksObtained: marks,
        status,
        grade,
        remarks: ex.result?.remarks || '',
        reEvaluation: ex.reEvaluation,
      };
    });

  const mergedResults = [...declaredFromSuite];
  (pastResults || []).forEach((pr) => {
    if (!mergedResults.some((m) => String(m._id) === String(pr._id || pr.examId))) {
      mergedResults.push({
        _id: pr._id || pr.examId,
        name: pr.name,
        courseName: pr.courseName,
        examType: pr.examType,
        date: pr.date,
        maxMarks: pr.maxMarks,
        marksObtained: pr.marksObtained,
        status: pr.status,
        grade: pr.grade,
      });
    }
  });

  const admitReadyExams = allExams.filter((ex) => ex.admitCardReady);
  const registrationExams = allExams.filter(
    (ex) => ['scheduled', 'ongoing'].includes(ex.status) || ex.registration
  );

  const subTabs = [
    { key: 'schedule', label: 'Schedule & Online Test', count: availableExams.length },
    { key: 'registration', label: 'Exam Registration', count: registrationExams.length },
    { key: 'admit-cards', label: 'My Admit Cards', count: admitReadyExams.length },
    { key: 'results', label: 'Results & Scorecard', count: mergedResults.length },
    { key: 're-evaluation', label: 'Re-evaluation', count: reEvaluations.length },
  ];

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-indigo-600" /> Examination &amp; Assessment Portal
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Schedule, Exam Registration, Printable Admit Cards, Online Tests, Results &amp; Re-evaluation
          </p>
        </div>
        <button
          type="button"
          onClick={loadExamSuite}
          className="btn-secondary text-xs inline-flex items-center gap-1.5 px-3 py-2 w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {subTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-2 transition-all ${
              subTab === t.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                subTab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-500">Loading examination records...</p>
        </div>
      ) : null}

      {/* SUBTAB 1: Exam Schedule & Take Exam */}
      {!loading && subTab === 'schedule' && (
        <div className="space-y-4">
          {availableExams.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No upcoming exams scheduled right now</p>
              <p className="text-xs text-slate-400 mt-1">Scheduled tests and online examinations will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableExams.map((ex) => (
                <div
                  key={ex._id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {ex.examCode} • {ex.examType}
                        </span>
                        <h4 className="font-extrabold text-slate-900 text-base mt-1.5">{ex.name}</h4>
                        <p className="text-xs text-slate-500">{ex.courseName} · {ex.batchName}</p>
                      </div>
                      {ex.hasSubmitted ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          SUBMITTED
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          {ex.status?.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{new Date(ex.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{ex.schedule?.startTime} - {ex.schedule?.endTime}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">{ex.schedule?.venue}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                        <ClipboardList className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{ex.questionCount} Qs · {ex.durationMinutes} min</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    {ex.hasSubmitted && ex.submission ? (
                      <>
                        <div className="text-xs">
                          <span className="font-black text-slate-900 text-sm">
                            {ex.submission.totalMarksAwarded}/{ex.maxMarks}
                          </span>{' '}
                          <span className="text-slate-500">({ex.submission.grade})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSubTab('results')}
                          className="text-xs font-bold text-indigo-600 hover:underline"
                        >
                          View Scorecard →
                        </button>
                      </>
                    ) : ex.isOnline && ex.questionCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/student/exam/${ex._id}`)}
                        className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-2"
                      >
                        <PlayCircle className="w-4 h-4" /> Start Online Exam
                      </button>
                    ) : (
                      <div className="w-full flex items-center justify-between text-xs text-slate-500">
                        <span>Shift: <strong>{ex.schedule?.shift}</strong></span>
                        {ex.admitCardReady && (
                          <button
                            type="button"
                            onClick={() => handleOpenAdmitCard(ex._id)}
                            className="text-indigo-600 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" /> Admit Card
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: Exam Registration */}
      {!loading && subTab === 'registration' && (
        <div className="space-y-4">
          {registrationExams.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No exams open for registration</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {registrationExams.map((ex) => {
                const reg = ex.registration;
                return (
                  <div key={ex._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                          {ex.examCode} • {ex.courseName}
                        </span>
                        <h4 className="font-extrabold text-slate-900 text-base mt-0.5">{ex.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Exam Date: {new Date(ex.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {ex.schedule?.registrationDeadline && (
                            <> · Deadline: {new Date(ex.schedule.registrationDeadline).toLocaleDateString('en-IN')}</>
                          )}
                        </p>
                      </div>
                      {reg ? (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                            reg.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : reg.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {reg.status}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                          Not Registered
                        </span>
                      )}
                    </div>

                    {reg ? (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        {reg.status === 'approved' ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Roll No: <strong className="text-slate-900">{reg.rollNumber || 'Assigned'}</strong> · Seat:{' '}
                              <strong className="text-slate-900">{reg.seatNo || 'TBA'}</strong>
                            </span>
                            {ex.admitCardReady ? (
                              <button
                                type="button"
                                onClick={() => handleOpenAdmitCard(ex._id)}
                                className="text-indigo-600 font-bold hover:underline inline-flex items-center gap-1"
                              >
                                <Printer className="w-3.5 h-3.5" /> Print Admit Card
                              </button>
                            ) : (
                              <span className="text-slate-400">Admit card pending release</span>
                            )}
                          </div>
                        ) : reg.status === 'pending' ? (
                          <p className="text-amber-700 font-medium">Your registration is awaiting admin approval.</p>
                        ) : (
                          <p className="text-red-600 font-medium">Remarks: {reg.remarks || 'Rejected by exam cell'}</p>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={registeringId === ex._id || !ex.schedule?.registrationOpen}
                        onClick={() => handleRegister(ex._id)}
                        className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <UserCheck className="w-4 h-4" />
                        {registeringId === ex._id
                          ? 'Registering...'
                          : ex.schedule?.registrationOpen
                          ? 'Register for This Exam'
                          : 'Registration Closed'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: My Admit Cards */}
      {!loading && subTab === 'admit-cards' && (
        <div className="space-y-4">
          {admitReadyExams.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Printer className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No admit cards published yet</p>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Register for an exam under the <strong>Exam Registration</strong> tab. Once approved and published by the Examination Cell, your printable Admit Card appears here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {admitReadyExams.map((ex) => (
                <div key={ex._id} className="bg-white rounded-2xl border border-indigo-200/80 shadow-xs p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase">
                        Admit Card Ready
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-base mt-2">{ex.name}</h4>
                      <p className="text-xs text-slate-500">{ex.courseName} · {ex.examCode}</p>
                    </div>
                    <QrCode className="w-8 h-8 text-indigo-600 shrink-0" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Roll Number</span>
                      <strong className="text-slate-900">{ex.registration?.rollNumber}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Admit Card Code</span>
                      <strong className="text-indigo-700">{ex.registration?.admitCardCode}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Exam Date</span>
                      <strong className="text-slate-800">{new Date(ex.date).toLocaleDateString('en-IN')}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Shift &amp; Seat</span>
                      <strong className="text-slate-800">{ex.schedule?.shift} · {ex.registration?.seatNo}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={admitCardLoadingId === ex._id}
                    onClick={() => handleOpenAdmitCard(ex._id)}
                    className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    {admitCardLoadingId === ex._id ? 'Loading Admit Card...' : 'View & Print Admit Card'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: Results & Scorecard */}
      {!loading && subTab === 'results' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Results</p>
              <p className="text-2xl font-black text-indigo-600">{mergedResults.length}</p>
            </div>
            <div className="bg-emerald-50/30 rounded-2xl p-4 border border-emerald-200/80 shadow-xs text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Passed</p>
              <p className="text-2xl font-black text-emerald-600">
                {mergedResults.filter((e) => e.status === 'pass').length}
              </p>
            </div>
            <div className="bg-red-50/30 rounded-2xl p-4 border border-red-200/80 shadow-xs text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Failed</p>
              <p className="text-2xl font-black text-red-500">
                {mergedResults.filter((e) => e.status === 'fail').length}
              </p>
            </div>
          </div>

          {mergedResults.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500 font-medium">No exam results declared yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mergedResults.map((exam, i) => {
                const percentage = exam.maxMarks > 0 ? ((exam.marksObtained / exam.maxMarks) * 100).toFixed(1) : 0;
                const isPass = exam.status === 'pass';
                return (
                  <div
                    key={exam._id || i}
                    className={`bg-white rounded-2xl p-5 border shadow-xs space-y-3 ${
                      isPass ? 'border-emerald-200/80' : 'border-red-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{exam.name}</h4>
                        <p className="text-[11px] text-slate-500">{exam.courseName} · {exam.examType}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                          isPass
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {exam.status?.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-end justify-between pt-2 border-t border-slate-100">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Marks</p>
                        <p className="text-base font-black text-slate-900">
                          {exam.marksObtained}/{exam.maxMarks}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Grade</p>
                        <p className={`text-xl font-black ${isPass ? 'text-emerald-600' : 'text-red-500'}`}>
                          {exam.grade || 'F'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Percentage</p>
                        <p className="text-base font-black text-indigo-600">{percentage}%</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-400">
                        {exam.date ? new Date(exam.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                      </span>
                      {exam.reEvaluation ? (
                        <span className="font-bold text-amber-600">
                          Re-eval: {exam.reEvaluation.status?.toUpperCase()}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReEvalTarget(exam);
                            setReEvalReason('');
                          }}
                          className="font-bold text-indigo-600 hover:underline"
                        >
                          Request Re-evaluation
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 5: Re-evaluation Requests */}
      {!loading && subTab === 're-evaluation' && (
        <div className="space-y-4">
          {reEvaluations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No re-evaluation requests submitted</p>
              <p className="text-xs text-slate-400 mt-1">
                You can request re-evaluation on any declared exam from the <strong>Results &amp; Scorecard</strong> tab.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reEvaluations.map((rv) => (
                <div key={rv._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{rv.examName}</h4>
                      <p className="text-xs text-slate-500">{rv.courseName}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                        rv.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : rv.status === 'rejected'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {rv.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                    <strong>Your Reason:</strong> {rv.reason}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <span>
                      Previous Marks: <strong>{rv.previousMarks}/{rv.maxMarks}</strong>
                      {rv.updatedMarks !== undefined && rv.updatedMarks !== null && (
                        <> → Revised Marks: <strong className="text-emerald-600">{rv.updatedMarks}/{rv.maxMarks}</strong></>
                      )}
                    </span>
                    {rv.adminRemarks && (
                      <span className="text-slate-500"><strong>Admin Remarks:</strong> {rv.adminRemarks}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Printable Admit Card Modal */}
      {admitCardModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">Official Examination Admit Card</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setAdmitCardModal(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5 border-4 border-double border-slate-200 m-3 rounded-2xl">
              {/* Institute Header */}
              <div className="flex items-center justify-between gap-4 border-b-2 border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  {admitCardModal.institute?.logo ? (
                    <img
                      src={admitCardModal.institute.logo}
                      alt="Logo"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black">
                      E
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-black text-slate-900 uppercase">
                      {admitCardModal.institute?.name}
                    </h2>
                    <p className="text-xs text-slate-500">{admitCardModal.institute?.address}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 rounded-md bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider">
                    ADMIT CARD
                  </span>
                  <p className="text-[11px] font-mono font-bold text-indigo-700 mt-1">
                    {admitCardModal.admitCardCode}
                  </p>
                </div>
              </div>

              {/* Candidate & Photo */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-9 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">Candidate Name</span>
                    <strong className="text-slate-900 text-sm">{admitCardModal.student?.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">Roll Number</span>
                    <strong className="text-indigo-700 text-sm font-mono">{admitCardModal.rollNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">Student ID</span>
                    <strong className="text-slate-800">{admitCardModal.student?.studentIdNo || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">Seat Number</span>
                    <strong className="text-slate-800">{admitCardModal.seatNo || 'TBA'}</strong>
                  </div>
                  {admitCardModal.student?.fatherName && (
                    <div>
                      <span className="text-slate-400 uppercase font-bold block text-[10px]">Father&apos;s Name</span>
                      <strong className="text-slate-800">{admitCardModal.student.fatherName}</strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 uppercase font-bold block text-[10px]">Course</span>
                    <strong className="text-slate-800">{admitCardModal.exam?.courseName}</strong>
                  </div>
                </div>
                <div className="sm:col-span-3 flex justify-center sm:justify-end">
                  <div className="w-24 h-28 rounded-xl border-2 border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center">
                    {admitCardModal.student?.photo ? (
                      <img src={admitCardModal.student.photo} alt="Student" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400 text-center px-2">PASSPORT PHOTO</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Exam Schedule Table */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Examination</span>
                  <strong className="text-slate-900">{admitCardModal.exam?.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Exam Date</span>
                  <strong className="text-slate-900">
                    {new Date(admitCardModal.exam?.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Timing &amp; Shift</span>
                  <strong className="text-slate-900">
                    {admitCardModal.exam?.startTime} ({admitCardModal.exam?.shift})
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Reporting Time</span>
                  <strong className="text-slate-900">{admitCardModal.exam?.reportingTime}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Examination Center / Venue</span>
                  <strong className="text-slate-900">{admitCardModal.exam?.venue}</strong>
                </div>
              </div>

              {/* Instructions & Signature */}
              <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-200 pt-3">
                <p className="font-bold text-slate-800 uppercase">Important Instructions:</p>
                <p>{admitCardModal.exam?.instructions || 'Bring this printed Admit Card along with a valid photo ID to the examination center.'}</p>
              </div>

              <div className="flex items-end justify-between pt-6 text-xs text-slate-500">
                <div className="border-t border-slate-400 pt-1 px-3">Candidate Signature</div>
                <div className="border-t border-slate-400 pt-1 px-3 font-bold text-slate-800">
                  Controller of Examinations
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Re-evaluation Request Modal */}
      {reEvalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base">Request Re-evaluation</h3>
              <button type="button" onClick={() => setReEvalTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Exam: <strong className="text-slate-800">{reEvalTarget.name}</strong> (Scored:{' '}
              <strong>{reEvalTarget.marksObtained}/{reEvalTarget.maxMarks}</strong>)
            </p>
            <form onSubmit={handleSubmitReEval} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Re-evaluation *</label>
                <textarea
                  rows="3"
                  required
                  value={reEvalReason}
                  onChange={(e) => setReEvalReason(e.target.value)}
                  placeholder="Describe which section/questions need re-checking..."
                  className="input-field text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReEvalTarget(null)} className="btn-secondary text-xs px-4 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={reEvalSubmitting} className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> {reEvalSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
