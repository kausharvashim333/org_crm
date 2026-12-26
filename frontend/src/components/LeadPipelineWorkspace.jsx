import { useState, useEffect, useMemo } from 'react';
import {
  getInquiries,
  updateInquiryStatus,
  addFollowUp,
  addLeadRemark,
  deleteInquiry,
  assignInquiry,
  handoverLead,
  getInquiryStats,
  getLeadSettings,
  updateLeadSettings,
  getLeadTeam,
  createLeadTeamMember,
  updateLeadTeamMember,
  createManualLead,
  importLeadsBulk,
  bulkAssignLeads,
  bulkStageLeads,
  getPublicCourses,
} from '../api';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import Pagination from './Pagination';
import LeadDetailDrawer, { STAGE_OPTIONS, PRIORITY_META } from './LeadDetailDrawer';
import LeadReportsPanel from './LeadReportsPanel';
import {
  Users, Bell, Phone, MessageCircle, Search, Building, BookOpen, Trash2, Download,
  Upload, Plus, LayoutGrid, Table as TableIcon, Flame, Clock, AlertTriangle,
  CalendarCheck, CheckCircle2, RefreshCw, Settings, UserPlus, UserCheck, ShieldCheck,
  TrendingUp, Filter, ArrowRightCircle, ToggleLeft, ToggleRight, Layers, BarChart3, Award, Sparkles
} from 'lucide-react';

const QUEUE_TABS = [
  { id: '', label: 'All Leads', icon: Layers },
  { id: 'unassigned', label: 'Unassigned', icon: Bell },
  { id: 'overdue', label: 'Overdue Calls', icon: AlertTriangle },
  { id: 'today', label: 'Due Today', icon: CalendarCheck },
  { id: 'hot', label: 'Hot Leads', icon: Flame },
  { id: 're_enquired', label: 'Re-Enquired', icon: RefreshCw },
];

export default function LeadPipelineWorkspace({
  mode = 'lead_admin',
  user,
  controlledSection,
  onSectionChange,
  controlledQueue,
  onQueueChange,
  openAddNonce = 0,
  openImportNonce = 0,
  onStatsSync,
}) {
  // mode: 'lead_admin' | 'super_admin' | 'staff'
  const isManager = mode === 'lead_admin' || mode === 'super_admin';
  const isTelecaller = user?.staffType === 'telecaller';
  const { showSuccess, showError } = useToast();

  const [internalSectionTab, setInternalSectionTab] = useState('leads'); // leads | reports | telecaller_progress | team
  const sectionTab = controlledSection !== undefined ? controlledSection : internalSectionTab;
  const setSectionTab = (next) => {
    setInternalSectionTab(next);
    if (onSectionChange) onSectionChange(next);
  };

  const [viewMode, setViewMode] = useState('table'); // table | kanban
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);
  const [team, setTeam] = useState([]);
  const [settings, setSettings] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [leadTypeTab, setLeadTypeTab] = useState(isManager ? 'student' : 'all'); // student | partner | all
  const [internalQueueFilter, setInternalQueueFilter] = useState('');
  const queueFilter = controlledQueue !== undefined ? controlledQueue : internalQueueFilter;
  const setQueueFilter = (next) => {
    setInternalQueueFilter(next);
    if (onQueueChange) onQueueChange(next);
  };
  const [stageFilter, setStageFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkStage, setBulkStage] = useState('');
  const [activeLead, setActiveLead] = useState(null);

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    name: '', phone: '', email: '', city: '', courseInterest: '', courseId: '',
    source: 'walk_in', priority: 'warm', assignedTo: '', message: '',
  });

  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importAssignee, setImportAssignee] = useState('');

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '', email: '', phone: '', password: '', role: 'staff',
    staffType: 'telecaller', autoAssignLeads: true, dailyLeadCap: 0,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [leadsRes, statsRes, teamRes, settingsRes] = await Promise.all([
        getInquiries(),
        getInquiryStats().catch(() => ({ data: { stats: null } })),
        getLeadTeam().catch(() => ({ data: { team: [] } })),
        getLeadSettings().catch(() => ({ data: { settings: null } })),
      ]);
      const fetchedLeads = leadsRes.data.inquiries || [];
      setLeads(fetchedLeads);
      setStats(statsRes.data.stats);
      setTeam(teamRes.data.team || []);
      setSettings(settingsRes.data.settings);
      if (onStatsSync) {
        onStatsSync({
          stats: statsRes.data.stats,
          teamCount: (teamRes.data.team || []).length,
          autoAssignEnabled: Boolean(settingsRes.data.settings?.autoAssignEnabled),
        });
      }
      if (activeLead) {
        const refreshed = fetchedLeads.find((l) => l._id === activeLead._id);
        if (refreshed) setActiveLead(refreshed);
      }
    } catch {
      showError('Failed to load leads workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    getPublicCourses().then((r) => setCourses(r.data.courses || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (openAddNonce > 0) setShowManualModal(true);
  }, [openAddNonce]);

  useEffect(() => {
    if (openImportNonce > 0) setShowImportModal(true);
  }, [openImportNonce]);

  const filteredLeads = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return leads.filter((item) => {
      if (leadTypeTab !== 'all' && item.type !== leadTypeTab) return false;
      const stg = item.stage || 'new';
      if (stageFilter && stg !== stageFilter) return false;
      if (priorityFilter && (item.priority || 'warm') !== priorityFilter) return false;

      if (assigneeFilter === 'unassigned' && item.assignedTo) return false;
      else if (assigneeFilter && assigneeFilter !== 'unassigned' && String(item.assignedTo?._id || item.assignedTo) !== assigneeFilter) return false;

      if (queueFilter === 'unassigned' && (item.assignedTo || ['converted', 'lost'].includes(stg))) return false;
      if (queueFilter === 'overdue' && (!item.nextFollowUpAt || ['converted', 'lost'].includes(stg) || new Date(item.nextFollowUpAt) >= now)) return false;
      if (queueFilter === 'today' && (!item.nextFollowUpAt || ['converted', 'lost'].includes(stg) || new Date(item.nextFollowUpAt) < startOfDay || new Date(item.nextFollowUpAt) > endOfDay)) return false;
      if (queueFilter === 'hot' && ((item.priority || 'warm') !== 'hot' || ['converted', 'lost'].includes(stg))) return false;
      if (queueFilter === 're_enquired' && !(item.reEnquiryCount > 0)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          item.name, item.phone, item.email, item.leadCode,
          item.courseInterest, item.courseId?.name, item.instituteName,
          item.city, item.location, item.assignedTo?.name,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, leadTypeTab, stageFilter, priorityFilter, assigneeFilter, queueFilter, search]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [leadTypeTab, stageFilter, priorityFilter, assigneeFilter, queueFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / itemsPerPage));
  const paginated = filteredLeads.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPage = () => {
    const pageIds = paginated.map((l) => l._id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleStageChange = async (id, payload) => {
    try {
      const res = await updateInquiryStatus(id, payload);
      const updated = res.data.inquiry;
      setLeads((prev) => prev.map((l) => (l._id === id ? updated : l)));
      if (activeLead?._id === id) setActiveLead(updated);
      showSuccess('Lead updated');
      getInquiryStats().then((r) => setStats(r.data.stats)).catch(() => {});
    } catch {
      showError('Failed to update lead');
    }
  };

  const handleAddFollowUp = async (id, payload) => {
    try {
      const res = await addFollowUp(id, payload);
      const updated = res.data.inquiry;
      setLeads((prev) => prev.map((l) => (l._id === id ? updated : l)));
      if (activeLead?._id === id) setActiveLead(updated);
      showSuccess('Activity logged');
      getInquiryStats().then((r) => setStats(r.data.stats)).catch(() => {});
    } catch {
      showError('Failed to log activity');
    }
  };

  const handleAddRemark = async (leadId, remark) => {
    try {
      const res = await addLeadRemark(leadId, remark);
      const updated = res.data.inquiry;
      setLeads((prev) => prev.map((l) => (l._id === leadId ? updated : l)));
      if (activeLead?._id === leadId) setActiveLead(updated);
      showSuccess('Remark saved');
    } catch {
      showError('Failed to save remark');
    }
  };

  const handleAssignOne = async (leadId, userId) => {
    try {
      const res = await assignInquiry(leadId, userId);
      const updated = res.data.inquiry;
      setLeads((prev) => prev.map((l) => (l._id === leadId ? updated : l)));
      if (activeLead?._id === leadId) setActiveLead(updated);
      showSuccess(userId ? 'Lead assigned successfully' : 'Lead unassigned');
      loadAll();
    } catch {
      showError('Assignment failed');
    }
  };

  const handleHandover = async (leadId, payload) => {
    try {
      const res = await handoverLead(leadId, payload);
      const updated = res.data.inquiry;
      setLeads((prev) => prev.map((l) => (l._id === leadId ? updated : l)));
      if (activeLead?._id === leadId) setActiveLead(updated);
      showSuccess('Lead handed over to Sales Executive!');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Handover failed');
    }
  };

  const handleBulkAssignSubmit = async () => {
    if (!selectedIds.length) return;
    try {
      await bulkAssignLeads({ leadIds: selectedIds, assignedTo: bulkAssignee || null });
      showSuccess(`${selectedIds.length} lead(s) ${bulkAssignee ? 'assigned' : 'unassigned'}`);
      setSelectedIds([]);
      setBulkAssignee('');
      loadAll();
    } catch {
      showError('Bulk assign failed');
    }
  };

  const handleBulkStageSubmit = async () => {
    if (!selectedIds.length || !bulkStage) return;
    try {
      await bulkStageLeads({ leadIds: selectedIds, stage: bulkStage });
      showSuccess(`${selectedIds.length} lead(s) moved to ${bulkStage}`);
      setSelectedIds([]);
      setBulkStage('');
      loadAll();
    } catch {
      showError('Bulk stage update failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this lead permanently?')) return;
    try {
      await deleteInquiry(id);
      showSuccess('Lead deleted');
      if (activeLead?._id === id) setActiveLead(null);
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete');
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      const courseObj = courses.find((c) => c._id === manualForm.courseId);
      const res = await createManualLead({
        ...manualForm,
        courseInterest: manualForm.courseInterest || courseObj?.name || '',
      });
      showSuccess(res.data.isDuplicate ? 'Existing phone matched — updated existing lead!' : 'Lead created successfully!');
      setShowManualModal(false);
      setManualForm({ name: '', phone: '', email: '', city: '', courseInterest: '', courseId: '', source: 'walk_in', priority: 'warm', assignedTo: '', message: '' });
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add lead');
    }
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 1) return showError('Paste CSV rows first');
    const firstCols = lines[0].toLowerCase().split(',').map((s) => s.trim());
    const hasHeader = firstCols.includes('name') || firstCols.includes('phone');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const parsed = dataLines.map((line) => {
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      if (hasHeader) {
        const obj = {};
        firstCols.forEach((h, i) => { obj[h] = cols[i] || ''; });
        return {
          name: obj.name || obj.fullname || '',
          phone: obj.phone || obj.mobile || '',
          email: obj.email || '',
          courseInterest: obj.course || obj.courseinterest || '',
          city: obj.city || obj.location || '',
          source: obj.source || 'csv_import',
        };
      }
      return { name: cols[0] || '', phone: cols[1] || '', email: cols[2] || '', courseInterest: cols[3] || '', city: cols[4] || '' };
    }).filter((r) => r.name && r.phone);

    if (!parsed.length) return showError('No valid Name + Phone rows found');
    try {
      const res = await importLeadsBulk({ leads: parsed, assignedTo: importAssignee || undefined });
      showSuccess(res.data.message);
      setShowImportModal(false);
      setCsvText('');
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Import failed');
    }
  };

  const handleSaveTeamMember = async (e) => {
    e.preventDefault();
    try {
      if (editMember) {
        const upd = { ...memberForm };
        if (!upd.password) delete upd.password;
        await updateLeadTeamMember(editMember._id, upd);
        showSuccess('Team member updated');
      } else {
        await createLeadTeamMember(memberForm);
        showSuccess('Team member created');
      }
      setShowTeamModal(false);
      setEditMember(null);
      setMemberForm({ name: '', email: '', phone: '', password: '', role: 'staff', staffType: 'telecaller', autoAssignLeads: true, dailyLeadCap: 0 });
      loadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save member');
    }
  };

  const handleToggleSetting = async (patch) => {
    try {
      const res = await updateLeadSettings(patch);
      setSettings(res.data.settings);
      showSuccess('Routing setting updated');
    } catch {
      showError('Failed to update setting');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Lead Code', 'Name', 'Phone', 'Email', 'Course', 'City', 'Stage', 'Priority', 'Source', 'Assigned To', 'Next Follow-up', 'Created'];
    const rows = filteredLeads.map((l) => [
      l.leadCode || '', l.name || '', l.phone || '', l.email || '',
      l.courseId?.name || l.courseInterest || '', l.city || l.location || '',
      l.stage || 'new', l.priority || 'warm', l.source || '',
      l.assignedTo?.name || 'Unassigned',
      l.nextFollowUpAt ? new Date(l.nextFollowUpAt).toLocaleString() : '',
      new Date(l.createdAt).toLocaleDateString(),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const assignableStaff = team.filter((m) => m.isActive && ['staff', 'lead_admin', 'counsellor'].includes(m.role));

  return (
    <div className="space-y-6">
      {/* Executive Command Header (Managers) or Staff Header */}
      {isManager ? (
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 shadow-xl border border-indigo-500/20 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-bold text-indigo-200">
                <Sparkles className="w-3.5 h-3.5" />
                {mode === 'lead_admin' ? 'Lead Assignment Control Center' : 'Central Lead CRM & Routing Command'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {mode === 'lead_admin' ? 'Lead Assignment Admin Desk' : 'Leads, Routing & Sales Desk'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <button
                  onClick={() => { setQueueFilter('unassigned'); setSectionTab('leads'); }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-all ${
                    (stats?.unassignedCount || 0) > 0
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" /> {stats?.unassignedCount || 0} Unassigned Leads
                </button>
                <button
                  onClick={() => { setQueueFilter('overdue'); setSectionTab('leads'); }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-all ${
                    (stats?.overdueFollowUps || 0) > 0
                      ? 'bg-rose-500/20 border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> {stats?.overdueFollowUps || 0} Overdue SLA
                </button>
                <button
                  onClick={() => handleToggleSetting({ autoAssignEnabled: !settings?.autoAssignEnabled })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-all ${
                    settings?.autoAssignEnabled
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                  title="Click to toggle Round-Robin Auto Assignment"
                >
                  Round-Robin: {settings?.autoAssignEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setShowManualModal(true)} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md">
                <Plus className="w-4 h-4" /> Add Lead
              </button>
              <button onClick={() => setShowImportModal(true)} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 border border-white/15">
                <Upload className="w-4 h-4" /> Import CSV
              </button>
              <button onClick={() => setSectionTab('telecaller_progress')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Telecaller Progress
              </button>
              <button onClick={loadAll} className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15" title="Refresh">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
            {[
              { id: 'leads', label: 'Pipeline & Assignment', icon: Layers },
              { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
              { id: 'telecaller_progress', label: 'Telecaller Progress Report', icon: Award },
              { id: 'team', label: `Team & Routing (${team.length})`, icon: Users },
            ].map((t) => {
              const Icon = t.icon;
              const active = sectionTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSectionTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-white text-slate-950 shadow-md'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">
              {isTelecaller ? 'Telecaller Lead Workspace' : 'Sales Executive Lead Workspace'}
            </h1>
            <p className="text-sm text-slate-500">
              Manage your assigned leads, log calls, schedule follow-ups, and drive admissions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowManualModal(true)} className="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Lead
            </button>
            <button onClick={loadAll} className="btn-secondary text-xs p-2" title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive KPI Cards (shown on leads tab & staff workspace) */}
      {stats && (sectionTab === 'leads' || !isManager) && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <button onClick={() => { setQueueFilter(''); setStageFilter(''); }} className="card p-3.5 text-left hover:border-indigo-300 transition-all">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Total Leads</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{stats.grandTotal}</p>
          </button>
          {isManager && (
            <button onClick={() => setQueueFilter('unassigned')} className="card p-3.5 text-left border-l-4 border-l-amber-500 hover:bg-amber-50/40 transition-all">
              <p className="text-[10px] font-bold text-amber-600 uppercase">Unassigned</p>
              <p className="text-xl font-black text-amber-600 mt-0.5">{stats.unassignedCount || 0}</p>
            </button>
          )}
          <button onClick={() => setQueueFilter('overdue')} className="card p-3.5 text-left border-l-4 border-l-rose-500 hover:bg-rose-50/40 transition-all">
            <p className="text-[10px] font-bold text-rose-600 uppercase">Overdue Calls</p>
            <p className="text-xl font-black text-rose-600 mt-0.5">{stats.overdueFollowUps || 0}</p>
          </button>
          <button onClick={() => setQueueFilter('today')} className="card p-3.5 text-left border-l-4 border-l-indigo-500 hover:bg-indigo-50/40 transition-all">
            <p className="text-[10px] font-bold text-indigo-600 uppercase">Due Today</p>
            <p className="text-xl font-black text-indigo-600 mt-0.5">{stats.todayDueFollowUps || 0}</p>
          </button>
          <div className="card p-3.5">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Today&apos;s New</p>
            <p className="text-xl font-black text-cyan-600 mt-0.5">{stats.todayLeads || 0}</p>
          </div>
          <button onClick={() => setQueueFilter('re_enquired')} className="card p-3.5 text-left hover:bg-orange-50/40 transition-all">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Re-Enquired</p>
            <p className="text-xl font-black text-orange-600 mt-0.5">{stats.reEnquiredCount || 0}</p>
          </button>
          <button onClick={() => { setQueueFilter(''); setStageFilter('converted'); }} className="card p-3.5 text-left border-l-4 border-l-emerald-500 hover:bg-emerald-50/40 transition-all">
            <p className="text-[10px] font-bold text-emerald-600 uppercase">Converted ({stats.conversionRate}%)</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{stats.stages?.converted || 0}</p>
          </button>
        </div>
      )}

      {/* TAB 1: LEADS PIPELINE & ASSIGNMENT */}
      {sectionTab === 'leads' && (
        <div className="space-y-4">
          {/* Type & Queue Pills */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUEUE_TABS.filter((q) => isManager || q.id !== 'unassigned').map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.id}
                    onClick={() => setQueueFilter(q.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      queueFilter === q.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {q.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {isManager && (
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    onClick={() => setLeadTypeTab('student')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${leadTypeTab === 'student' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Student
                  </button>
                  <button
                    onClick={() => setLeadTypeTab('partner')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${leadTypeTab === 'partner' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    <Building className="w-3.5 h-3.5" /> Partner
                  </button>
                  <button
                    onClick={() => setLeadTypeTab('all')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${leadTypeTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    All
                  </button>
                </div>
              )}

              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg ${viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  title="Table View"
                >
                  <TableIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`p-1.5 rounded-lg ${viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  title="Kanban Pipeline View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, code, course, staff..."
                className="input-field pl-10 text-xs"
              />
            </div>
            <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="input-field text-xs">
              <option value="">All Stages</option>
              {STAGE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="input-field text-xs">
              <option value="">All Priorities</option>
              <option value="hot">Hot</option>
              <option value="warm">Warm</option>
              <option value="cold">Cold</option>
            </select>
            {isManager && (
              <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="input-field text-xs">
                <option value="">All Team Members</option>
                <option value="unassigned">Unassigned Only</option>
                {assignableStaff.map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.staffType === 'sales_executive' ? 'Sales' : m.staffType || m.role})</option>
                ))}
              </select>
            )}
            <button onClick={handleExportCsv} disabled={!filteredLeads.length} className="btn-secondary text-xs flex items-center justify-center gap-1.5 disabled:opacity-50">
              <Download className="w-3.5 h-3.5" /> Export CSV ({filteredLeads.length})
            </button>
          </div>

          {/* Bulk Action Bar (Managers) */}
          {isManager && selectedIds.length > 0 && (
            <div className="bg-indigo-950 text-white rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <span className="text-xs font-bold">{selectedIds.length} lead(s) selected</span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkAssignee}
                  onChange={(e) => setBulkAssignee(e.target.value)}
                  className="bg-white text-slate-900 text-xs font-semibold rounded-xl px-3 py-1.5"
                >
                  <option value="">-- Assign to Staff / Unassign --</option>
                  {assignableStaff.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.staffType === 'sales_executive' ? 'Sales Exec' : m.staffType === 'telecaller' ? 'Telecaller' : m.role})
                    </option>
                  ))}
                </select>
                <button onClick={handleBulkAssignSubmit} className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-bold">
                  Apply Assignment
                </button>
                <select
                  value={bulkStage}
                  onChange={(e) => setBulkStage(e.target.value)}
                  className="bg-white text-slate-900 text-xs font-semibold rounded-xl px-3 py-1.5"
                >
                  <option value="">-- Move Stage --</option>
                  {STAGE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <button onClick={handleBulkStageSubmit} disabled={!bulkStage} className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold disabled:opacity-50">
                  Move
                </button>
                <button onClick={() => setSelectedIds([])} className="text-xs text-slate-300 hover:text-white px-2">
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Main Content */}
          {loading ? (
            <div className="card py-16 flex justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
            </div>
          ) : viewMode === 'kanban' ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {STAGE_OPTIONS.map((stg) => {
                const colLeads = filteredLeads.filter((l) => (l.stage || 'new') === stg.value);
                return (
                  <div key={stg.value} className="w-72 shrink-0 bg-slate-100/80 border border-slate-200 rounded-2xl p-3 flex flex-col max-h-[70vh]">
                    <div className="flex items-center justify-between mb-3 px-1">
                      <span className={`text-xs font-black px-2.5 py-0.5 rounded-lg border ${stg.badge}`}>{stg.label}</span>
                      <span className="text-xs font-bold text-slate-500">{colLeads.length}</span>
                    </div>
                    <div className="space-y-2.5 overflow-y-auto flex-1 pr-0.5">
                      {colLeads.map((l) => {
                        const prio = PRIORITY_META[l.priority || 'warm'] || PRIORITY_META.warm;
                        const PIcon = prio.icon;
                        const overdue = l.nextFollowUpAt && !['converted', 'lost'].includes(l.stage) && new Date(l.nextFollowUpAt) < new Date();
                        return (
                          <div
                            key={l._id}
                            onClick={() => setActiveLead(l)}
                            className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs hover:border-indigo-400 cursor-pointer space-y-2 transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-slate-900 truncate">{l.name}</p>
                                <p className="text-[11px] text-indigo-600 font-semibold">{l.phone}</p>
                              </div>
                              <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${prio.badge}`}>
                                <PIcon className="w-2.5 h-2.5" /> {prio.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 truncate">
                              {l.courseId?.name || l.courseInterest || l.instituteName || 'General Enquiry'}
                            </p>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                              <span className="truncate font-semibold">{l.assignedTo?.name || 'Unassigned'}</span>
                              {overdue ? (
                                <span className="text-rose-600 font-bold">Overdue</span>
                              ) : l.reEnquiryCount > 0 ? (
                                <span className="text-amber-600 font-bold">Re-enquired</span>
                              ) : (
                                <span>{new Date(l.createdAt).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {colLeads.length === 0 && (
                        <p className="text-center text-xs text-slate-400 py-8">No leads</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card overflow-hidden">
              {filteredLeads.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-sm">
                  No leads match the current filters.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                          {isManager && (
                            <th className="py-3 px-3 w-8">
                              <input
                                type="checkbox"
                                checked={paginated.length > 0 && paginated.every((l) => selectedIds.includes(l._id))}
                                onChange={toggleSelectAllPage}
                              />
                            </th>
                          )}
                          <th className="py-3 px-3">Lead</th>
                          <th className="py-3 px-3">Course / Unit</th>
                          <th className="py-3 px-3">Stage & Priority</th>
                          <th className="py-3 px-3">Assigned Owner</th>
                          <th className="py-3 px-3">Follow-Up</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginated.map((l) => {
                          const stg = STAGE_OPTIONS.find((s) => s.value === (l.stage || 'new')) || STAGE_OPTIONS[0];
                          const prio = PRIORITY_META[l.priority || 'warm'] || PRIORITY_META.warm;
                          const PIcon = prio.icon;
                          const overdue = l.nextFollowUpAt && !['converted', 'lost'].includes(l.stage) && new Date(l.nextFollowUpAt) < new Date();
                          return (
                            <tr key={l._id} className="hover:bg-slate-50/80 transition-colors">
                              {isManager && (
                                <td className="py-3 px-3">
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.includes(l._id)}
                                    onChange={() => toggleSelect(l._id)}
                                  />
                                </td>
                              )}
                              <td className="py-3 px-3">
                                <button onClick={() => setActiveLead(l)} className="text-left group">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-900 group-hover:text-indigo-600">{l.name}</span>
                                    {l.reEnquiryCount > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                                        ×{l.reEnquiryCount + 1}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                    <span className="text-indigo-600 font-semibold">{l.phone}</span>
                                    {l.leadCode && <span className="font-mono text-[10px] text-slate-400">{l.leadCode}</span>}
                                  </div>
                                </button>
                              </td>
                              <td className="py-3 px-3 max-w-[200px]">
                                <p className="font-semibold text-slate-700 truncate">
                                  {l.courseId?.name || l.courseInterest || l.instituteName || 'General Enquiry'}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate capitalize">
                                  {(l.source || 'website').replace(/_/g, ' ')} {l.city ? `• ${l.city}` : ''}
                                </p>
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <select
                                    value={l.stage || 'new'}
                                    onChange={(e) => handleStageChange(l._id, { stage: e.target.value })}
                                    className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${stg.badge}`}
                                  >
                                    {STAGE_OPTIONS.map((s) => (
                                      <option key={s.value} value={s.value}>{s.label}</option>
                                    ))}
                                  </select>
                                  <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${prio.badge}`}>
                                    <PIcon className="w-2.5 h-2.5" /> {prio.label}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                {isManager ? (
                                  <select
                                    value={l.assignedTo?._id || l.assignedTo || ''}
                                    onChange={(e) => handleAssignOne(l._id, e.target.value)}
                                    className={`input-field text-[11px] py-1.5 px-2 max-w-[170px] ${!l.assignedTo ? 'border-amber-300 bg-amber-50/50 text-amber-800 font-semibold' : ''}`}
                                  >
                                    <option value="">-- Unassigned --</option>
                                    {assignableStaff.map((m) => (
                                      <option key={m._id} value={m._id}>
                                        {m.name} ({m.staffType === 'sales_executive' ? 'Sales' : m.staffType === 'telecaller' ? 'Telecaller' : m.role})
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="font-semibold text-slate-700">{l.assignedTo?.name || 'Unassigned'}</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-[11px]">
                                {l.nextFollowUpAt ? (
                                  <span className={`font-semibold ${overdue ? 'text-rose-600' : 'text-slate-700'}`}>
                                    {overdue ? '⚠ Overdue ' : ''}{new Date(l.nextFollowUpAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">{l.callCount || 0} calls logged</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <a href={`tel:${l.phone}`} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100" title="Call">
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                  <button onClick={() => setActiveLead(l)} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800">
                                    Open
                                  </button>
                                  {isManager && (
                                    <button onClick={() => handleDelete(l._id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="p-3 border-t border-slate-100">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                      totalItems={filteredLeads.length}
                      itemsPerPage={itemsPerPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXECUTIVE REPORTS & ANALYTICS */}
      {isManager && sectionTab === 'reports' && (
        <LeadReportsPanel view="reports" />
      )}

      {/* TAB 3: TELECALLER & SALES PROGRESS REPORT */}
      {isManager && sectionTab === 'telecaller_progress' && (
        <LeadReportsPanel
          view="telecallers"
          onInspectMemberLeads={(memberId) => {
            setAssigneeFilter(memberId);
            setQueueFilter('');
            setStageFilter('');
            setSectionTab('leads');
          }}
        />
      )}

      {/* TAB 4: TELECALLER & SALES TEAM + ROUTING SETTINGS */}
      {isManager && sectionTab === 'team' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900">Telecallers, Sales Executives & Lead Admins</h2>
              <p className="text-xs text-slate-500">Staff login at <code className="bg-slate-100 px-1.5 py-0.5 rounded">/staff/login</code> • Lead Assignment Admin login at <code className="bg-slate-100 px-1.5 py-0.5 rounded">/lead-admin/login</code></p>
            </div>
            <button
              onClick={() => {
                setEditMember(null);
                setMemberForm({ name: '', email: '', phone: '', password: '', role: 'staff', staffType: 'telecaller', autoAssignLeads: true, dailyLeadCap: 0 });
                setShowTeamModal(true);
              }}
              className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Add Telecaller / Sales Staff
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {team.map((m) => (
              <div key={m._id} className={`card p-4 space-y-3 border ${!m.isActive ? 'opacity-60 bg-slate-50' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900">{m.name}</h3>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        m.role === 'lead_admin'
                          ? 'bg-purple-100 text-purple-700'
                          : m.staffType === 'sales_executive'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-sky-100 text-sky-700'
                      }`}>
                        {m.role === 'lead_admin' ? 'Lead Admin' : m.staffType === 'sales_executive' ? 'Sales Exec' : m.staffType || m.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{m.email}</p>
                    {m.phone && <p className="text-xs text-slate-500">{m.phone}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setAssigneeFilter(m._id);
                        setQueueFilter('');
                        setSectionTab('leads');
                      }}
                      className="text-[11px] font-bold text-slate-600 hover:text-indigo-600"
                    >
                      Leads
                    </button>
                    <button
                      onClick={() => {
                        setEditMember(m);
                        setMemberForm({
                          name: m.name,
                          email: m.email,
                          phone: m.phone || '',
                          password: '',
                          role: m.role,
                          staffType: m.staffType || 'telecaller',
                          autoAssignLeads: m.autoAssignLeads !== false,
                          dailyLeadCap: m.dailyLeadCap || 0,
                        });
                        setShowTeamModal(true);
                      }}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                {m.metrics && (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold">Assigned</p>
                      <p className="text-sm font-black text-slate-800">{m.metrics.totalAssigned}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold">Calls Today</p>
                      <p className="text-sm font-black text-cyan-600">{m.metrics.todayCalls || 0}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-rose-400 font-bold">Overdue</p>
                      <p className="text-sm font-black text-rose-600">{m.metrics.overdueFollowUps}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-emerald-500 font-bold">Conv ({m.metrics.conversionRate}%)</p>
                      <p className="text-sm font-black text-emerald-600">{m.metrics.convertedLeads}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-500">
                    Auto-Assign: <strong>{m.autoAssignLeads !== false ? 'ON' : 'OFF'}</strong>
                    {m.dailyLeadCap > 0 ? ` • Cap ${m.dailyLeadCap}/day` : ''}
                  </span>
                  <span className={`font-bold ${m.isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Routing Settings embedded cleanly below team */}
          {settings && (
            <div className="card p-5 space-y-4">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Settings className="w-4 h-4 text-indigo-600" /> Lead Routing &amp; Deduplication Rules
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs items-center">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-bold text-slate-900">Round-Robin Auto Assignment</p>
                    <p className="text-[11px] text-slate-500">Auto-distribute new central leads</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting({ autoAssignEnabled: !settings.autoAssignEnabled })}
                    className="text-indigo-600"
                  >
                    {settings.autoAssignEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8 text-slate-400" />}
                  </button>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Auto-Assign Target Group</label>
                  <select
                    value={settings.autoAssignTarget || 'telecaller'}
                    onChange={(e) => handleToggleSetting({ autoAssignTarget: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="telecaller">Telecallers Only (2-tier funnel)</option>
                    <option value="sales_executive">Sales Executives Only</option>
                    <option value="both">Both Telecallers &amp; Sales Executives</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Duplicate Phone Number Rule</label>
                  <select
                    value={settings.duplicatePhoneAction || 'update_existing'}
                    onChange={(e) => handleToggleSetting({ duplicatePhoneAction: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="update_existing">Merge &amp; Log Re-Enquiry (Recommended)</option>
                    <option value="create_new">Always Create Separate Lead</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Drawer */}
      {activeLead && (
        <LeadDetailDrawer
          lead={activeLead}
          onClose={() => setActiveLead(null)}
          team={team}
          whatsappTemplates={settings?.whatsappTemplates || []}
          canAssign={isManager}
          canHandover={!isTelecaller || isManager || isTelecaller}
          onStageChange={handleStageChange}
          onAddFollowUp={handleAddFollowUp}
          onAddRemark={handleAddRemark}
          onAssign={handleAssignOne}
          onHandover={handleHandover}
        />
      )}

      {/* Add Manual Lead Modal */}
      {showManualModal && (
        <Modal isOpen={true} onClose={() => setShowManualModal(false)} title="Add Walk-in / Phone Lead" size="md">
          <form onSubmit={handleManualSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Student Name *" value={manualForm.name} onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })} className="input-field" />
              <input required placeholder="Phone Number *" value={manualForm.phone} onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="email" placeholder="Email (optional)" value={manualForm.email} onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })} className="input-field" />
              <input placeholder="City / Location" value={manualForm.city} onChange={(e) => setManualForm({ ...manualForm, city: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={manualForm.courseId} onChange={(e) => setManualForm({ ...manualForm, courseId: e.target.value })} className="input-field">
                <option value="">Select Course (Optional)</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <select value={manualForm.source} onChange={(e) => setManualForm({ ...manualForm, source: e.target.value })} className="input-field">
                <option value="walk_in">Walk-in Visit</option>
                <option value="phone_call">Inbound Phone Call</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="referral">Referral</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={manualForm.priority} onChange={(e) => setManualForm({ ...manualForm, priority: e.target.value })} className="input-field">
                <option value="hot">Hot</option>
                <option value="warm">Warm</option>
                <option value="cold">Cold</option>
              </select>
              {isManager && (
                <select value={manualForm.assignedTo} onChange={(e) => setManualForm({ ...manualForm, assignedTo: e.target.value })} className="input-field">
                  <option value="">Auto / Unassigned</option>
                  {assignableStaff.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>)}
                </select>
              )}
            </div>
            <textarea rows="2" placeholder="Initial notes..." value={manualForm.message} onChange={(e) => setManualForm({ ...manualForm, message: e.target.value })} className="input-field" />
            <button type="submit" className="btn-primary w-full py-2.5">Save Lead</button>
          </form>
        </Modal>
      )}

      {/* CSV Import Modal */}
      {isManager && showImportModal && (
        <Modal isOpen={true} onClose={() => setShowImportModal(false)} title="Bulk Import Leads (CSV)" size="md">
          <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
            <p className="text-slate-500">Upload a CSV file or paste rows (`name,phone,email,course,city`). Existing phones automatically merge.</p>
            <input type="file" accept=".csv,.txt" onChange={handleCsvFileUpload} className="input-field" />
            <textarea
              rows="6"
              required
              placeholder={'name,phone,email,course,city\nRahul Sharma,9876543210,rahul@example.com,ADCA,Raipur'}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="input-field font-mono"
            />
            <select value={importAssignee} onChange={(e) => setImportAssignee(e.target.value)} className="input-field">
              <option value="">Leave Unassigned (or Auto-Route)</option>
              {assignableStaff.map((m) => <option key={m._id} value={m._id}>Assign All to: {m.name}</option>)}
            </select>
            <button type="submit" className="btn-primary w-full py-2.5">Import Leads</button>
          </form>
        </Modal>
      )}

      {/* Team Member Modal */}
      {isManager && showTeamModal && (
        <Modal isOpen={true} onClose={() => setShowTeamModal(false)} title={editMember ? 'Edit Team Member' : 'Add Telecaller / Sales / Lead Admin'} size="md">
          <form onSubmit={handleSaveTeamMember} className="space-y-3 text-xs">
            <input required placeholder="Full Name *" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} className="input-field" />
            <div className="grid grid-cols-2 gap-3">
              <input required type="email" disabled={Boolean(editMember)} placeholder="Login Email *" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} className="input-field disabled:bg-slate-100" />
              <input placeholder="Phone Number" value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} className="input-field" />
            </div>
            <input
              type="password"
              required={!editMember}
              minLength={6}
              placeholder={editMember ? 'New Password (leave blank to keep current)' : 'Login Password (min 6 chars) *'}
              value={memberForm.password}
              onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-3">
              {user?.role === 'super_admin' && !editMember && (
                <select value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })} className="input-field">
                  <option value="staff">Telecaller / Sales Staff (/staff/login)</option>
                  <option value="lead_admin">Lead Assignment Admin (/lead-admin/login)</option>
                </select>
              )}
              {memberForm.role !== 'lead_admin' && (
                <select value={memberForm.staffType} onChange={(e) => setMemberForm({ ...memberForm, staffType: e.target.value })} className="input-field">
                  <option value="telecaller">Telecaller</option>
                  <option value="sales_executive">Sales Executive</option>
                </select>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={memberForm.autoAssignLeads} onChange={(e) => setMemberForm({ ...memberForm, autoAssignLeads: e.target.checked })} />
                Include in Round-Robin Auto-Assign
              </label>
              <input
                type="number"
                min="0"
                placeholder="Daily Lead Cap (0 = unlimited)"
                value={memberForm.dailyLeadCap}
                onChange={(e) => setMemberForm({ ...memberForm, dailyLeadCap: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-primary w-full py-2.5">{editMember ? 'Update Member' : 'Create Account'}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
