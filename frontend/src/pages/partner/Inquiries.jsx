import { useState, useEffect } from 'react';
import { getInquiries, updateInquiryStatus, addFollowUp, createManualLead, getPublicCourses } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import LeadDetailDrawer, { STAGE_OPTIONS, PRIORITY_META } from '../../components/LeadDetailDrawer';
import { Phone, Search, Plus, Clock, AlertTriangle, Flame, CalendarCheck, RefreshCw } from 'lucide-react';

const ITEMS_PER_PAGE = 10;

export default function PartnerInquiries() {
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLead, setActiveLead] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [queueFilter, setQueueFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [manualForm, setManualForm] = useState({ name: '', phone: '', email: '', courseId: '', priority: 'warm', source: 'walk_in', message: '' });
  const { showSuccess, showError } = useToast();

  const load = () => {
    setLoading(true);
    getInquiries()
      .then((res) => {
        const list = res.data.inquiries || [];
        setInquiries(list);
        if (activeLead) {
          const updated = list.find((l) => l._id === activeLead._id);
          if (updated) setActiveLead(updated);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (user?.partnerId) {
      getPublicCourses({ partnerId: user.partnerId }).then((r) => setCourses(r.data.courses || [])).catch(() => {});
    }
  }, []);

  const handleStageChange = async (id, payload) => {
    try {
      const res = await updateInquiryStatus(id, payload);
      const updated = res.data.inquiry;
      setInquiries((prev) => prev.map((l) => (l._id === id ? updated : l)));
      if (activeLead?._id === id) setActiveLead(updated);
      showSuccess('Lead updated');
    } catch {
      showError('Failed to update lead');
    }
  };

  const handleAddFollowUp = async (id, payload) => {
    try {
      const res = await addFollowUp(id, payload);
      const updated = res.data.inquiry;
      setInquiries((prev) => prev.map((l) => (l._id === id ? updated : l)));
      if (activeLead?._id === id) setActiveLead(updated);
      showSuccess('Follow-up logged');
    } catch {
      showError('Failed to log follow-up');
    }
  };

  const handleManualCreate = async (e) => {
    e.preventDefault();
    try {
      const cObj = courses.find((c) => c._id === manualForm.courseId);
      const res = await createManualLead({
        ...manualForm,
        courseInterest: cObj?.name || '',
      });
      showSuccess(res.data.isDuplicate ? 'Existing phone matched — updated existing lead!' : 'Lead added');
      setShowAddModal(false);
      setManualForm({ name: '', phone: '', email: '', courseId: '', priority: 'warm', source: 'walk_in', message: '' });
      load();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add lead');
    }
  };

  const now = new Date();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const overdueCount = inquiries.filter((i) => i.nextFollowUpAt && !['converted', 'lost'].includes(i.stage) && new Date(i.nextFollowUpAt) < now).length;
  const todayCount = inquiries.filter((i) => i.nextFollowUpAt && !['converted', 'lost'].includes(i.stage) && new Date(i.nextFollowUpAt) >= startOfDay && new Date(i.nextFollowUpAt) <= endOfDay).length;
  const hotCount = inquiries.filter((i) => (i.priority || 'warm') === 'hot' && !['converted', 'lost'].includes(i.stage)).length;

  const filteredInquiries = inquiries.filter((i) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      i.name?.toLowerCase().includes(q) ||
      i.phone?.includes(searchTerm) ||
      i.courseInterest?.toLowerCase().includes(q) ||
      i.courseId?.name?.toLowerCase().includes(q);
    const stg = i.stage || 'new';
    const matchesStage = stageFilter === 'all' || stg === stageFilter;

    if (queueFilter === 'overdue' && (!i.nextFollowUpAt || ['converted', 'lost'].includes(stg) || new Date(i.nextFollowUpAt) >= now)) return false;
    if (queueFilter === 'today' && (!i.nextFollowUpAt || ['converted', 'lost'].includes(stg) || new Date(i.nextFollowUpAt) < startOfDay || new Date(i.nextFollowUpAt) > endOfDay)) return false;
    if (queueFilter === 'hot' && ((i.priority || 'warm') !== 'hot' || ['converted', 'lost'].includes(stg))) return false;

    return matchesSearch && matchesStage;
  });

  const paginatedInquiries = filteredInquiries.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Center Leads & Inquiries</h1>
          <p className="text-sm text-gray-500">Track enquiries, schedule follow-up calls, and convert students to admissions</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowAddModal(true)} className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Walk-in Lead
          </button>
          <button onClick={load} className="btn-secondary text-xs p-2" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Queues */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setQueueFilter('')} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${queueFilter === '' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}>
          All ({inquiries.length})
        </button>
        <button onClick={() => setQueueFilter('overdue')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${queueFilter === 'overdue' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-rose-600 border-rose-200'}`}>
          <AlertTriangle className="w-3.5 h-3.5" /> Overdue ({overdueCount})
        </button>
        <button onClick={() => setQueueFilter('today')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${queueFilter === 'today' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-indigo-600 border-indigo-200'}`}>
          <CalendarCheck className="w-3.5 h-3.5" /> Due Today ({todayCount})
        </button>
        <button onClick={() => setQueueFilter('hot')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${queueFilter === 'hot' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-amber-700 border-amber-200'}`}>
          <Flame className="w-3.5 h-3.5" /> Hot Leads ({hotCount})
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, or course..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="input-field pl-9 text-xs"
          />
        </div>
        <select value={stageFilter} onChange={(e) => { setStageFilter(e.target.value); setCurrentPage(1); }} className="input-field sm:w-48 text-xs">
          <option value="all">All Stages</option>
          {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? <div className="text-center py-8 text-gray-400">Loading...</div> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Stage & Priority</th>
                    <th className="py-3 px-4">Follow-Up</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedInquiries.map((i) => {
                    const stg = STAGE_OPTIONS.find((s) => s.value === (i.stage || 'new')) || STAGE_OPTIONS[0];
                    const prio = PRIORITY_META[i.priority || 'warm'] || PRIORITY_META.warm;
                    const PIcon = prio.icon;
                    const overdue = i.nextFollowUpAt && !['converted', 'lost'].includes(i.stage) && new Date(i.nextFollowUpAt) < now;
                    return (
                      <tr key={i._id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <button onClick={() => setActiveLead(i)} className="font-bold text-slate-900 hover:text-indigo-600 text-left">
                            {i.name}
                          </button>
                          {i.reEnquiryCount > 0 && <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">×{i.reEnquiryCount + 1}</span>}
                        </td>
                        <td className="py-3 px-4">
                          <a href={`tel:${i.phone}`} className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                            <Phone className="w-3 h-3" /> {i.phone}
                          </a>
                        </td>
                        <td className="py-3 px-4">{i.courseId?.name || i.courseInterest || 'N/A'}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={i.stage || 'new'}
                              onChange={(e) => handleStageChange(i._id, { stage: e.target.value })}
                              className={`text-[11px] font-bold border rounded-lg px-2 py-1 ${stg.badge}`}
                            >
                              {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                            <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${prio.badge}`}>
                              <PIcon className="w-2.5 h-2.5" /> {prio.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px]">
                          {i.nextFollowUpAt ? (
                            <span className={overdue ? 'text-rose-600 font-bold' : 'text-slate-700'}>
                              {overdue ? '⚠ ' : ''}{new Date(i.nextFollowUpAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                            </span>
                          ) : (
                            <span className="text-slate-400 inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {i.callCount || 0} logs</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button onClick={() => setActiveLead(i)} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800">
                            Follow Up
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {paginatedInquiries.length === 0 && (
                    <tr><td colSpan="6" className="py-10 text-center text-slate-400">No leads found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-3 border-t border-slate-100">
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(filteredInquiries.length / ITEMS_PER_PAGE)}
                onPageChange={setCurrentPage}
                totalItems={filteredInquiries.length}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            </div>
          </>
        )}
      </div>

      {activeLead && (
        <LeadDetailDrawer
          lead={activeLead}
          onClose={() => setActiveLead(null)}
          canAssign={false}
          canHandover={false}
          partnerSlug={user?.partner?.slug || ''}
          onStageChange={handleStageChange}
          onAddFollowUp={handleAddFollowUp}
        />
      )}

      {showAddModal && (
        <Modal isOpen={true} onClose={() => setShowAddModal(false)} title="Add Center Walk-in Lead" size="md">
          <form onSubmit={handleManualCreate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Student Name *" value={manualForm.name} onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })} className="input-field" />
              <input required placeholder="Phone *" value={manualForm.phone} onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="email" placeholder="Email" value={manualForm.email} onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })} className="input-field" />
              <select value={manualForm.courseId} onChange={(e) => setManualForm({ ...manualForm, courseId: e.target.value })} className="input-field">
                <option value="">Select Course</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <textarea rows="2" placeholder="Remarks..." value={manualForm.message} onChange={(e) => setManualForm({ ...manualForm, message: e.target.value })} className="input-field" />
            <button type="submit" className="btn-primary w-full py-2.5">Save Center Lead</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
