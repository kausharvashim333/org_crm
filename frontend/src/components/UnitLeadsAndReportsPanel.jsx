import { useState, useMemo } from 'react';
import {
  Search, Plus, BarChart3, Phone, MessageCircle, ExternalLink, Download, Upload,
  Sparkles, Users, Flame, Clock, AlertTriangle, CalendarCheck, MessageSquarePlus,
  CheckCircle2, TrendingUp, Timer
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid
} from 'recharts';
import {
  updateExcelAdminInquiry,
  addExcelAdminInquiryFollowUp,
  addUnitAdminLeadRemark,
  assignUnitAdminLead,
  bulkAssignUnitAdminLeads,
  importUnitAdminLeads,
} from '../api';
import { buildAdmissionUrlFromLead } from '../utils/leadTracking';
import LeadDetailDrawer, { STAGE_OPTIONS, PRIORITY_META } from './LeadDetailDrawer';
import Modal from './Modal';

function downloadCSV(rows, filename) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatMinutes(min) {
  if (min === null || min === undefined) return '—';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function UnitLeadsAndReportsPanel({
  unit,
  inquiries,
  setInquiries,
  leadTeam,
  leadReports,
  leadReportRange,
  setLeadReportRange,
  loadLeadReports,
  onReloadAll,
  onOpenAddModal,
  onToggleShare,
  ShareBadgeButton,
  showSuccess,
  showError,
}) {
  const [subTab, setSubTab] = useState('leads');
  const [queueFilter, setQueueFilter] = useState('all'); // all | unassigned | today | overdue | hot
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [counsellorFilter, setCounsellorFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [drawerLead, setDrawerLead] = useState(null);
  const [remarkModalLead, setRemarkModalLead] = useState(null);
  const [quickRemark, setQuickRemark] = useState('');
  const [savingRemark, setSavingRemark] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importAssignee, setImportAssignee] = useState('');
  const [importing, setImporting] = useState(false);

  const now = new Date();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const queueCounts = useMemo(() => {
    let unassigned = 0;
    let today = 0;
    let overdue = 0;
    let hot = 0;
    inquiries.forEach((inq) => {
      const closed = ['converted', 'lost'].includes(inq.stage);
      if (!inq.assignedTo && !closed) unassigned += 1;
      if (!closed && inq.nextFollowUpAt) {
        const dt = new Date(inq.nextFollowUpAt);
        if (dt < now) overdue += 1;
        else if (dt >= startOfDay && dt <= endOfDay) today += 1;
      }
      if (!closed && inq.priority === 'hot') hot += 1;
    });
    return { all: inquiries.length, unassigned, today, overdue, hot };
  }, [inquiries]);

  const filteredLeads = useMemo(() => {
    return inquiries.filter((inq) => {
      const closed = ['converted', 'lost'].includes(inq.stage);
      if (queueFilter === 'unassigned' && (inq.assignedTo || closed)) return false;
      if (queueFilter === 'overdue' && (closed || !inq.nextFollowUpAt || new Date(inq.nextFollowUpAt) >= now)) return false;
      if (queueFilter === 'today' && (closed || !inq.nextFollowUpAt || new Date(inq.nextFollowUpAt) < startOfDay || new Date(inq.nextFollowUpAt) > endOfDay)) return false;
      if (queueFilter === 'hot' && (closed || inq.priority !== 'hot')) return false;

      if (stageFilter !== 'all' && (inq.stage || 'new') !== stageFilter) return false;
      if (counsellorFilter === 'unassigned' && inq.assignedTo) return false;
      if (counsellorFilter !== 'all' && counsellorFilter !== 'unassigned' && String(inq.assignedTo?._id || inq.assignedTo || '') !== counsellorFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          inq.name?.toLowerCase().includes(q) ||
          inq.phone?.toLowerCase().includes(q) ||
          inq.email?.toLowerCase().includes(q) ||
          inq.courseInterest?.toLowerCase().includes(q) ||
          inq.latestRemark?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [inquiries, queueFilter, stageFilter, counsellorFilter, search]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLeads.length) setSelectedIds([]);
    else setSelectedIds(filteredLeads.map((l) => l._id));
  };

  const syncUpdatedLead = (updated) => {
    setInquiries((prev) => prev.map((x) => (x._id === updated._id ? updated : x)));
    if (drawerLead?._id === updated._id) setDrawerLead(updated);
  };

  const handleBulkAssign = async (mode = 'single') => {
    if (mode === 'single' && !selectedIds.length) return;
    setBulkBusy(true);
    try {
      const res = await bulkAssignUnitAdminLeads({
        leadIds: selectedIds,
        assignedTo: mode === 'single' ? (bulkAssignee || null) : undefined,
        mode,
      });
      showSuccess(
        mode === 'auto_distribute'
          ? `${res.data.updatedCount} leads evenly distributed across counsellors`
          : `${res.data.updatedCount} lead(s) updated`
      );
      setSelectedIds([]);
      setBulkAssignee('');
      if (onReloadAll) await onReloadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Bulk assignment failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleStageChange = async (leadId, payload) => {
    try {
      const res = await updateExcelAdminInquiry(leadId, payload);
      syncUpdatedLead(res.data.inquiry);
      loadLeadReports();
      showSuccess('Lead updated');
    } catch (err) {
      showError(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAssignOne = async (leadId, userId) => {
    try {
      const res = await assignUnitAdminLead(leadId, userId);
      syncUpdatedLead(res.data.inquiry);
      loadLeadReports();
      showSuccess(userId ? 'Lead assigned' : 'Lead unassigned');
    } catch (err) {
      showError(err.response?.data?.message || 'Assignment failed');
    }
  };

  const handleAddFollowUp = async (leadId, payload) => {
    try {
      const res = await addExcelAdminInquiryFollowUp(leadId, payload);
      syncUpdatedLead(res.data.inquiry);
      loadLeadReports();
      showSuccess('Follow-up saved');
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to log follow-up');
    }
  };

  const handleAddRemark = async (leadId, remark) => {
    try {
      const res = await addUnitAdminLeadRemark(leadId, remark);
      syncUpdatedLead(res.data.inquiry);
      showSuccess('Counsellor remark saved');
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save remark');
    }
  };

  const handleQuickRemarkSubmit = async (e) => {
    e.preventDefault();
    if (!remarkModalLead || !quickRemark.trim()) return;
    setSavingRemark(true);
    try {
      await handleAddRemark(remarkModalLead._id, quickRemark.trim());
      setQuickRemark('');
      setRemarkModalLead(null);
    } finally {
      setSavingRemark(false);
    }
  };

  const handleExportLeadsCSV = () => {
    const rows = filteredLeads.map((l) => ({
      LeadCode: l.leadCode || '',
      Name: l.name,
      Phone: l.phone,
      Email: l.email || '',
      CourseInterest: l.courseInterest || '',
      Source: l.source || '',
      Stage: l.stage || 'new',
      Priority: l.priority || 'warm',
      LostReason: l.lostReason || '',
      AssignedTo: l.assignedTo?.name || 'Unassigned',
      LatestRemark: l.latestRemark || '',
      RemarkBy: l.latestRemarkBy || '',
      Calls: l.callCount || 0,
      NextFollowUp: l.nextFollowUpAt ? new Date(l.nextFollowUpAt).toLocaleString() : '',
      CreatedAt: l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-IN') : '',
    }));
    downloadCSV(rows, `${unit.key}_leads_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleExportReportCSV = () => {
    const rows = (leadReports?.counsellorBreakdown || []).map((c) => ({
      Counsellor: c.name,
      Email: c.email,
      Role: c.role,
      Assigned: c.totalAssigned,
      Open: c.openLeads,
      Converted: c.converted,
      Lost: c.lost,
      CallsLogged: c.callsLogged,
      Overdue: c.overdue,
      AvgResponse: formatMinutes(c.avgResponseMinutes),
      ConversionRate: `${c.conversionRate}%`,
    }));
    if (rows.length === 0) return showError('No counsellor report rows to export');
    downloadCSV(rows, `${unit.key}_counsellor_report_${leadReportRange}.csv`);
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    const lines = importText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    const parsed = lines.map((line, idx) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (idx === 0 && /name/i.test(cols[0]) && /phone/i.test(cols[1] || '')) return null;
      return {
        name: cols[0] || '',
        phone: cols[1] || '',
        email: cols[2] || '',
        courseInterest: cols[3] || '',
        city: cols[4] || '',
        message: cols[5] || '',
      };
    }).filter((r) => r && r.name && r.phone);

    if (parsed.length === 0) return showError('Format: Name, Phone, Email, Course, City, Note');
    setImporting(true);
    try {
      const res = await importUnitAdminLeads({ leads: parsed, assignedTo: importAssignee || '' });
      showSuccess(`Imported: ${res.data.created} new, ${res.data.merged} merged, ${res.data.skipped} skipped`);
      setImportText('');
      setShowImportModal(false);
      if (onReloadAll) await onReloadAll();
    } catch (err) {
      showError(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const stageChartData = useMemo(() => {
    return STAGE_OPTIONS.map((s) => {
      const found = (leadReports?.stageBreakdown || []).find((x) => x.stage === s.value);
      return { name: s.label.split(' ')[0], count: found ? found.count : 0 };
    });
  }, [leadReports]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">{unit.shortName} Leads &amp; Counsellor Reports</h2>
          <p className="text-xs text-slate-500">
            Unassigned + department leads, counsellor remarks, bulk distribution &amp; conversion analytics.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSubTab('leads')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subTab === 'leads' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Department Leads ({inquiries.length})
            </button>
            <button
              type="button"
              onClick={() => { setSubTab('reports'); loadLeadReports(); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                subTab === 'reports' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Lead Reports
            </button>
          </div>
          {subTab === 'leads' && (
            <>
              <button type="button" onClick={() => setShowImportModal(true)} className="btn-secondary text-xs inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Import CSV
              </button>
              <button type="button" onClick={handleExportLeadsCSV} disabled={filteredLeads.length === 0} className="btn-secondary text-xs inline-flex items-center gap-1.5 disabled:opacity-50">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </>
          )}
          <button type="button" onClick={onOpenAddModal} className="btn-primary text-xs inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>
      </div>

      {subTab === 'leads' ? (
        <>
          {/* Quick Queue Pill Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Leads', count: queueCounts.all, icon: Users },
              { id: 'unassigned', label: 'Unassigned', count: queueCounts.unassigned, icon: Sparkles },
              { id: 'today', label: "Today's Follow-ups", count: queueCounts.today, icon: CalendarCheck },
              { id: 'overdue', label: 'Overdue', count: queueCounts.overdue, icon: AlertTriangle },
              { id: 'hot', label: 'Hot Leads', count: queueCounts.hot, icon: Flame },
            ].map((q) => {
              const Icon = q.icon;
              const active = queueFilter === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQueueFilter(q.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{q.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {q.count}
                  </span>
                </button>
              );
            })}

            {queueCounts.unassigned > 0 && (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkAssign('auto_distribute')}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" /> Auto-Distribute Unassigned ({queueCounts.unassigned})
              </button>
            )}
          </div>

          {/* Search & Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name, phone, email, course or remark..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-9 text-xs"
              />
            </div>
            <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="input-field text-xs md:w-44">
              <option value="all">All Stages</option>
              {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={counsellorFilter} onChange={(e) => setCounsellorFilter(e.target.value)} className="input-field text-xs md:w-52">
              <option value="all">All Counsellors</option>
              <option value="unassigned">Unassigned Only</option>
              {leadTeam.map((m) => (
                <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>
              ))}
            </select>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-extrabold text-indigo-900">{selectedIds.length} lead(s) selected</span>
              <select value={bulkAssignee} onChange={(e) => setBulkAssignee(e.target.value)} className="input-field text-xs py-1.5 w-52 bg-white">
                <option value="">Unassign selected</option>
                {leadTeam.map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>
                ))}
              </select>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkAssign('single')}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-50"
              >
                Apply Assignment
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkAssign('auto_distribute')}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 disabled:opacity-50"
              >
                Auto-Distribute Selected
              </button>
              <button type="button" onClick={() => setSelectedIds([])} className="ml-auto text-slate-500 hover:text-slate-800 font-semibold">
                Clear
              </button>
            </div>
          )}

          {/* Leads Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                <tr>
                  <th className="p-3.5 w-8">
                    <input
                      type="checkbox"
                      checked={filteredLeads.length > 0 && selectedIds.length === filteredLeads.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3.5">Lead</th>
                  <th className="p-3.5">Course / Source</th>
                  <th className="p-3.5">Counsellor Remarks</th>
                  <th className="p-3.5">Assigned Counsellor</th>
                  <th className="p-3.5">Stage &amp; Priority</th>
                  <th className="p-3.5">Next Follow-Up</th>
                  <th className="p-3.5">Super Admin</th>
                  <th className="p-3.5 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-slate-400">
                      Is filter me koi lead nahi mili.
                    </td>
                  </tr>
                ) : filteredLeads.map((inq) => {
                  const stg = STAGE_OPTIONS.find((s) => s.value === (inq.stage || 'new')) || STAGE_OPTIONS[0];
                  const prio = PRIORITY_META[inq.priority || 'warm'] || PRIORITY_META.warm;
                  const PIcon = prio.icon;
                  const assignedId = inq.assignedTo?._id || inq.assignedTo || '';
                  const cleanWa = String(inq.phone || '').replace(/\D/g, '');
                  const waPhone = cleanWa.length === 10 ? `91${cleanWa}` : cleanWa;
                  const admUrl = buildAdmissionUrlFromLead(inq);

                  return (
                    <tr key={inq._id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 align-top">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(inq._id)}
                          onChange={() => toggleSelect(inq._id)}
                        />
                      </td>
                      <td className="p-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => setDrawerLead(inq)}
                          className="font-bold text-slate-900 hover:text-indigo-600 text-left"
                        >
                          {inq.name}
                        </button>
                        <p className="text-[11px] text-slate-500">{inq.phone}</p>
                        {inq.email && <p className="text-[11px] text-slate-400">{inq.email}</p>}
                      </td>
                      <td className="p-3.5 align-top">
                        <span className="font-semibold text-slate-700">{inq.courseInterest || 'General Enquiry'}</span>
                        <span className="block text-[10px] text-slate-400 capitalize mt-0.5">
                          {(inq.source || 'website').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-3.5 align-top max-w-[230px]">
                        {inq.latestRemark ? (
                          <div className="bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            <p className="text-[11px] text-slate-800 line-clamp-2 font-medium">{inq.latestRemark}</p>
                            <p className="text-[10px] text-amber-800 mt-0.5">
                              {inq.latestRemarkBy || 'Counsellor'}
                              {inq.latestRemarkAt ? ` • ${new Date(inq.latestRemarkAt).toLocaleDateString('en-IN')}` : ''}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No remarks yet</span>
                        )}
                        <button
                          type="button"
                          onClick={() => { setRemarkModalLead(inq); setQuickRemark(''); }}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline"
                        >
                          <MessageSquarePlus className="w-3 h-3" /> Add Remark
                        </button>
                      </td>
                      <td className="p-3.5 align-top">
                        <select
                          value={assignedId}
                          onChange={(e) => handleAssignOne(inq._id, e.target.value)}
                          className={`text-[11px] font-bold border rounded-lg px-2 py-1.5 max-w-[165px] ${
                            assignedId ? 'bg-indigo-50 text-indigo-800 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          <option value="">Unassigned</option>
                          {leadTeam.map((m) => (
                            <option key={m._id} value={m._id}>{m.name} ({m.staffType || m.role})</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3.5 align-top">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={inq.stage || 'new'}
                            onChange={(e) => handleStageChange(inq._id, { stage: e.target.value })}
                            className={`text-[11px] font-bold border rounded-lg px-2 py-1 ${stg.badge}`}
                          >
                            {STAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                          </select>
                          <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${prio.badge}`}>
                            <PIcon className="w-2.5 h-2.5" /> {prio.label}
                          </span>
                        </div>
                        {inq.stage === 'lost' && inq.lostReason && (
                          <span className="block text-[10px] text-rose-600 font-semibold mt-1">
                            Reason: {inq.lostReason}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 align-top text-[11px] text-slate-500">
                        {inq.nextFollowUpAt
                          ? new Date(inq.nextFollowUpAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                          : `${inq.callCount || 0} calls`}
                      </td>
                      <td className="p-3.5 align-top">
                        <ShareBadgeButton shared={inq.sharedWithSuperAdmin} onToggle={() => onToggleShare('inquiry', inq._id, inq.sharedWithSuperAdmin)} />
                      </td>
                      <td className="p-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={`tel:${inq.phone}`}
                            title="Call Now"
                            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${inq.name}, regarding ${inq.courseInterest || unit.name}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp"
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          {inq.stage !== 'converted' && (
                            <a
                              href={admUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Convert to Admission"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setDrawerLead(inq)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800"
                          >
                            Timeline
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* REPORTS & ANALYTICS SUB-TAB */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-bold text-slate-700">
              {unit.name} — Lead Analytics, SLA &amp; Counsellor Progress
            </p>
            <div className="flex items-center gap-2">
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
              <button type="button" onClick={handleExportReportCSV} className="btn-secondary text-xs inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export Report
              </button>
            </div>
          </div>

          {leadReports?.summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                { label: 'Total Leads', val: leadReports.summary.totalLeads, color: 'text-slate-900' },
                { label: 'Assigned', val: leadReports.summary.assignedLeads, color: 'text-indigo-600' },
                { label: 'Unassigned', val: leadReports.summary.unassignedLeads, color: 'text-amber-600' },
                { label: 'Converted', val: `${leadReports.summary.convertedLeads} (${leadReports.summary.conversionRate}%)`, color: 'text-emerald-600' },
                { label: 'Overdue', val: leadReports.summary.overdueFollowUps, color: 'text-rose-600' },
                { label: 'Calls Logged', val: leadReports.summary.totalCalls, color: 'text-blue-600' },
                { label: 'Avg Response SLA', val: formatMinutes(leadReports.summary.avgResponseMinutes), color: 'text-violet-600' },
              ].map((k, i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-[10px] font-bold uppercase text-slate-400">{k.label}</p>
                  <p className={`text-lg font-black mt-1 ${k.color}`}>{k.val}</p>
                </div>
              ))}
            </div>
          )}

          {/* Charts: Stage Funnel + Daily Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h3 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-600" /> Pipeline Stage Funnel
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h3 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" /> Daily Lead &amp; Conversion Trend
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={leadReports?.dailyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="count" name="Leads" stroke="#4f46e5" fill="#e0e7ff" />
                    <Area type="monotone" dataKey="converted" name="Converted" stroke="#059669" fill="#d1fae5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Counsellor-Wise Assignment & Progress */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">Counsellor-Wise Lead Assignment, SLA &amp; Progress</h3>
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
                  <th className="p-3.5">Avg SLA</th>
                  <th className="p-3.5">Conversion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(!leadReports?.counsellorBreakdown || leadReports.counsellorBreakdown.length === 0) ? (
                  <tr>
                    <td colSpan="10" className="p-6 text-center text-slate-400">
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
                    <td className="p-3.5 font-semibold text-violet-700">
                      <span className="inline-flex items-center gap-1"><Timer className="w-3 h-3" /> {formatMinutes(c.avgResponseMinutes)}</span>
                    </td>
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

          {/* Course Demand, Lead Sources & Lost Reason Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="font-extrabold text-sm text-slate-900">Top Course Demand</h3>
              {(leadReports?.courseBreakdown || []).length === 0 ? (
                <p className="text-xs text-slate-400">No data yet.</p>
              ) : (leadReports.courseBreakdown.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1.5">
                  <span className="font-semibold text-slate-700 truncate pr-2">{item.course}</span>
                  <span className="font-bold text-slate-900 shrink-0">{item.count} ({item.converted} conv)</span>
                </div>
              )))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="font-extrabold text-sm text-slate-900">Lead Sources</h3>
              {(leadReports?.sourceBreakdown || []).length === 0 ? (
                <p className="text-xs text-slate-400">No data yet.</p>
              ) : (leadReports.sourceBreakdown.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1.5">
                  <span className="font-semibold text-slate-700 capitalize">{(item.source || '').replace(/_/g, ' ')}</span>
                  <span className="font-bold text-slate-900">{item.count} ({item.converted} conv)</span>
                </div>
              )))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="font-extrabold text-sm text-slate-900">Lost Reason Analysis</h3>
              {(leadReports?.lostReasonBreakdown || []).length === 0 ? (
                <p className="text-xs text-slate-400">No lost leads recorded yet.</p>
              ) : (leadReports.lostReasonBreakdown.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-1.5">
                  <span className="font-semibold text-rose-700">{item.reason}</span>
                  <span className="font-bold text-slate-900">{item.count}</span>
                </div>
              )))}
            </div>
          </div>
        </div>
      )}

      {/* Full Lead Timeline & Remarks Drawer */}
      {drawerLead && (
        <LeadDetailDrawer
          lead={drawerLead}
          onClose={() => setDrawerLead(null)}
          team={leadTeam.map((m) => ({ ...m, isActive: true }))}
          canAssign={true}
          canHandover={false}
          onStageChange={handleStageChange}
          onAddFollowUp={handleAddFollowUp}
          onAddRemark={handleAddRemark}
          onAssign={handleAssignOne}
        />
      )}

      {/* Quick Counsellor Remark Modal */}
      {remarkModalLead && (
        <Modal isOpen={true} onClose={() => setRemarkModalLead(null)} title={`Counsellor Remark — ${remarkModalLead.name}`} size="md">
          <form onSubmit={handleQuickRemarkSubmit} className="space-y-3 text-xs">
            {Array.isArray(remarkModalLead.counsellorRemarks) && remarkModalLead.counsellorRemarks.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                {[...remarkModalLead.counsellorRemarks].reverse().map((r, i) => (
                  <div key={i} className="bg-white rounded-lg p-2 border border-slate-100">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span className="font-bold text-amber-700">{r.addedByName || 'Counsellor'}</span>
                      <span>{r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</span>
                    </div>
                    <p className="text-slate-800 mt-0.5">{r.remark}</p>
                  </div>
                ))}
              </div>
            )}
            <textarea
              required
              rows={3}
              placeholder="Write remark (e.g., Student asked for weekend batch timing, callback tomorrow 4 PM)..."
              value={quickRemark}
              onChange={(e) => setQuickRemark(e.target.value)}
              className="input-field w-full"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRemarkModalLead(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={savingRemark} className="btn-primary">
                {savingRemark ? 'Saving...' : 'Save Remark'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CSV Import Modal */}
      {showImportModal && (
        <Modal isOpen={true} onClose={() => setShowImportModal(false)} title={`Import Leads to ${unit.shortName}`} size="md">
          <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
            <p className="text-slate-600">
              Paste CSV rows: <code>Name, Phone, Email, Course, City, Note</code> (ek line me ek lead).
            </p>
            <textarea
              required
              rows={6}
              placeholder={'Rahul Kumar, 9876543210, rahul@gmail.com, Computer & IT, Patna, Interested in ADCA'}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="input-field w-full font-mono text-[11px]"
            />
            <select value={importAssignee} onChange={(e) => setImportAssignee(e.target.value)} className="input-field w-full">
              <option value="">Leave Unassigned</option>
              {leadTeam.map((m) => (
                <option key={m._id} value={m._id}>Assign all to: {m.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowImportModal(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={importing} className="btn-primary">
                {importing ? 'Importing...' : 'Import Leads'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
