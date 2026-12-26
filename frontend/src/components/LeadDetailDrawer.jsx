import { useState } from 'react';
import {
  X, Phone, MessageCircle, Mail, Calendar, Clock, Flame, Thermometer, Snowflake,
  ArrowRightCircle, CheckCircle2, UserCheck, ExternalLink, MapPin, Building, Send, RefreshCw, History
} from 'lucide-react';
import { buildAdmissionUrlFromLead } from '../utils/leadTracking';

export const STAGE_OPTIONS = [
  { value: 'new', label: 'New', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'contacted', label: 'Contacted', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'qualified', label: 'Qualified', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'handed_over', label: 'Handed Over to Sales', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'counselling_scheduled', label: 'Demo / Counselling', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { value: 'application_sent', label: 'Admission Sent', badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  { value: 'converted', label: 'Converted', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'lost', label: 'Lost / Closed', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export const PRIORITY_META = {
  hot: { label: 'Hot', icon: Flame, badge: 'bg-rose-50 text-rose-600 border-rose-200' },
  warm: { label: 'Warm', icon: Thermometer, badge: 'bg-amber-50 text-amber-600 border-amber-200' },
  cold: { label: 'Cold', icon: Snowflake, badge: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const OUTCOME_OPTIONS = [
  { value: 'connected', label: 'Call Connected' },
  { value: 'interested', label: 'Interested / Hot' },
  { value: 'callback_requested', label: 'Callback Requested' },
  { value: 'no_answer', label: 'No Answer / Ringing' },
  { value: 'busy', label: 'Busy' },
  { value: 'switched_off', label: 'Switched Off / Not Reachable' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'wrong_number', label: 'Wrong Number' },
];

export default function LeadDetailDrawer({
  lead,
  onClose,
  team = [],
  whatsappTemplates = [],
  canAssign = false,
  canHandover = false,
  partnerSlug = '',
  onStageChange,
  onAddFollowUp,
  onAddRemark,
  onAssign,
  onHandover,
}) {
  const [followUpForm, setFollowUpForm] = useState({
    followUpType: 'call',
    outcome: 'connected',
    note: '',
    nextFollowUpAt: '',
    priority: lead?.priority || 'warm',
  });
  const [remarkText, setRemarkText] = useState('');
  const [savingRemark, setSavingRemark] = useState(false);
  const [handoverExecId, setHandoverExecId] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!lead) return null;

  const salesExecs = team.filter((m) => m.isActive && (m.staffType === 'sales_executive' || m.role === 'lead_admin'));
  const assignableStaff = team.filter((m) => m.isActive && ['staff', 'lead_admin', 'counsellor'].includes(m.role));

  const stageObj = STAGE_OPTIONS.find((s) => s.value === (lead.stage || 'new')) || STAGE_OPTIONS[0];
  const prioObj = PRIORITY_META[lead.priority || 'warm'] || PRIORITY_META.warm;
  const PrioIcon = prioObj.icon;

  const cleanWaPhone = (lead.phone || '').replace(/\D/g, '');
  const waPhone = cleanWaPhone.length === 10 ? `91${cleanWaPhone}` : cleanWaPhone;
  const admissionPath = buildAdmissionUrlFromLead(lead, partnerSlug);
  const fullAdmissionUrl = `${window.location.origin}${admissionPath}`;

  const formatTemplate = (tplMsg) => {
    return (tplMsg || '')
      .replace(/\{\{name\}\}/g, lead.name || 'Student')
      .replace(/\{\{course\}\}/g, lead.courseId?.name || lead.courseInterest || 'our course')
      .replace(/\{\{admissionLink\}\}/g, fullAdmissionUrl);
  };

  const handleOpenWhatsApp = async (template) => {
    const text = formatTemplate(
      template?.message ||
        `Hi ${lead.name}, thank you for contacting us regarding ${lead.courseInterest || 'admissions'}. Complete your admission here: ${fullAdmissionUrl}`
    );
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    if (onAddFollowUp) {
      await onAddFollowUp(lead._id, {
        followUpType: 'whatsapp',
        outcome: 'connected',
        note: `Sent WhatsApp${template?.name ? ` (${template.name})` : ''}`,
      });
    }
  };

  const handleFollowUpSubmit = async (e) => {
    e.preventDefault();
    if (!followUpForm.note.trim() && !followUpForm.outcome) return;
    setSaving(true);
    try {
      await onAddFollowUp(lead._id, {
        followUpType: followUpForm.followUpType,
        outcome: followUpForm.outcome,
        note: followUpForm.note.trim() || `${followUpForm.followUpType.toUpperCase()} — ${followUpForm.outcome}`,
        nextFollowUpAt: followUpForm.nextFollowUpAt || undefined,
        priority: followUpForm.priority,
      });
      setFollowUpForm((prev) => ({ ...prev, note: '', nextFollowUpAt: '' }));
    } finally {
      setSaving(false);
    }
  };

  const handleRemarkSubmit = async (e) => {
    e.preventDefault();
    const clean = remarkText.trim();
    if (!clean) return;
    setSavingRemark(true);
    try {
      if (onAddRemark) {
        await onAddRemark(lead._id, clean);
      } else if (onAddFollowUp) {
        await onAddFollowUp(lead._id, { followUpType: 'call', outcome: 'connected', note: clean });
      }
      setRemarkText('');
    } finally {
      setSavingRemark(false);
    }
  };

  const handleHandoverSubmit = async (e) => {
    e.preventDefault();
    if (!handoverExecId || !onHandover) return;
    setSaving(true);
    try {
      await onHandover(lead._id, { salesExecutiveId: handoverExecId, note: handoverNote });
      setHandoverExecId('');
      setHandoverNote('');
    } finally {
      setSaving(false);
    }
  };

  const isOverdue = lead.nextFollowUpAt && !['converted', 'lost'].includes(lead.stage) && new Date(lead.nextFollowUpAt) < new Date();
  const timeline = [...(lead.activities || [])].reverse();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {lead.leadCode && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/10 text-slate-200">
                  {lead.leadCode}
                </span>
              )}
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${stageObj.badge}`}>
                {stageObj.label}
              </span>
              <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${prioObj.badge}`}>
                <PrioIcon className="w-3 h-3" /> {prioObj.label}
              </span>
              {lead.reEnquiryCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                  <RefreshCw className="w-3 h-3" /> Re-enquired ×{lead.reEnquiryCount}
                </span>
              )}
            </div>
            <h2 className="text-lg font-black truncate">{lead.name}</h2>
            <p className="text-xs text-slate-300 truncate">
              {lead.courseId?.name || lead.courseInterest || (lead.type === 'partner' ? lead.instituteName : 'General Enquiry')} • Source: {(lead.source || 'website').replace(/_/g, ' ')}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {/* Quick Contact & Conversion Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="w-4 h-4 text-indigo-600 shrink-0" />
                <a href={`tel:${lead.phone}`} className="font-bold hover:underline">{lead.phone}</a>
                <span className="text-slate-400">({lead.callCount || 0} calls)</span>
              </div>
              {lead.email && (
                <div className="flex items-center gap-2 text-slate-700 truncate">
                  <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
                  <a href={`mailto:${lead.email}`} className="truncate hover:underline">{lead.email}</a>
                </div>
              )}
              {(lead.city || lead.location || lead.state) && (
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{[lead.city, lead.location, lead.state].filter(Boolean).join(', ')}</span>
                </div>
              )}
              {lead.instituteName && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Building className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{lead.instituteName} {lead.spaceArea ? `(${lead.spaceArea})` : ''}</span>
                </div>
              )}
            </div>

            {lead.message && (
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3 italic">
                "{lead.message}"
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
              >
                <Phone className="w-3.5 h-3.5" /> Call Now
              </a>
              <button
                type="button"
                onClick={() => handleOpenWhatsApp(whatsappTemplates[0])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </button>
              {lead.type === 'student' && lead.stage !== 'converted' && (
                <a
                  href={admissionPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 ml-auto"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Convert to Admission <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {lead.convertedStudentId && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold ml-auto">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Converted: {lead.convertedStudentId.applicationNo || lead.convertedStudentId.fullName}
                </span>
              )}
            </div>

            {whatsappTemplates.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">WA Templates:</span>
                {whatsappTemplates.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleOpenWhatsApp(tpl)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stage, Priority & Assignment Controls */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Pipeline Stage</label>
              <select
                value={lead.stage || 'new'}
                onChange={(e) => onStageChange(lead._id, { stage: e.target.value })}
                className="input-field text-xs py-2"
              >
                {STAGE_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              {lead.stage === 'lost' && (
                <select
                  value={lead.lostReason || ''}
                  onChange={(e) => onStageChange(lead._id, { stage: 'lost', lostReason: e.target.value })}
                  className="input-field text-[11px] py-1.5 mt-1.5 border-rose-200 bg-rose-50/60 text-rose-800"
                >
                  <option value="">Select Lost Reason...</option>
                  <option value="Fee High">Fee High</option>
                  <option value="Not Interested">Not Interested</option>
                  <option value="Joined Elsewhere">Joined Elsewhere</option>
                  <option value="Wrong Number">Wrong Number</option>
                  <option value="No Response">No Response</option>
                  <option value="Other">Other</option>
                </select>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Priority</label>
              <select
                value={lead.priority || 'warm'}
                onChange={(e) => onStageChange(lead._id, { priority: e.target.value })}
                className="input-field text-xs py-2"
              >
                <option value="hot">Hot (Immediate)</option>
                <option value="warm">Warm (Interested)</option>
                <option value="cold">Cold (Later)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Assigned Owner</label>
              {canAssign && onAssign ? (
                <select
                  value={lead.assignedTo?._id || lead.assignedTo || ''}
                  onChange={(e) => onAssign(lead._id, e.target.value)}
                  className="input-field text-xs py-2"
                >
                  <option value="">Unassigned</option>
                  {assignableStaff.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.staffType === 'sales_executive' ? 'Sales' : m.staffType === 'telecaller' ? 'Telecaller' : m.role})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 truncate">
                  {lead.assignedTo?.name || 'Unassigned'}
                </div>
              )}
            </div>
          </div>

          {/* Telecaller -> Sales Executive Handover */}
          {canHandover && onHandover && salesExecs.length > 0 && lead.stage !== 'converted' && (
            <form onSubmit={handleHandoverSubmit} className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-amber-900 uppercase tracking-wider">
                <ArrowRightCircle className="w-4 h-4 text-amber-600" /> Handover Qualified Lead to Sales Executive
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  required
                  value={handoverExecId}
                  onChange={(e) => setHandoverExecId(e.target.value)}
                  className="input-field text-xs py-2 bg-white"
                >
                  <option value="">Select Sales Exec...</option>
                  {salesExecs.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Qualification summary..."
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  className="input-field text-xs py-2 bg-white"
                />
                <button
                  type="submit"
                  disabled={saving || !handoverExecId}
                  className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  Handover Lead
                </button>
              </div>
            </form>
          )}

          {/* Log Call / Follow-Up Form */}
          <form onSubmit={handleFollowUpSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-600" /> Log Call & Schedule Next Follow-Up
              </h3>
              {lead.nextFollowUpAt && (
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 ${isOverdue ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-700'}`}>
                  <Calendar className="w-3 h-3" />
                  {isOverdue ? 'Overdue: ' : 'Next: '}
                  {new Date(lead.nextFollowUpAt).toLocaleString()}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={followUpForm.followUpType}
                onChange={(e) => setFollowUpForm({ ...followUpForm, followUpType: e.target.value })}
                className="input-field text-xs py-2"
              >
                <option value="call">Phone Call</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="visit">Center Visit</option>
                <option value="email">Email</option>
              </select>
              <select
                value={followUpForm.outcome}
                onChange={(e) => setFollowUpForm({ ...followUpForm, outcome: e.target.value })}
                className="input-field text-xs py-2"
              >
                {OUTCOME_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input
                type="datetime-local"
                value={followUpForm.nextFollowUpAt}
                onChange={(e) => setFollowUpForm({ ...followUpForm, nextFollowUpAt: e.target.value })}
                className="input-field text-xs py-2"
                title="Next follow-up date & time"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Write call / discussion note..."
                value={followUpForm.note}
                onChange={(e) => setFollowUpForm({ ...followUpForm, note: e.target.value })}
                className="input-field text-xs py-2 flex-1"
              />
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" /> Save Log
              </button>
            </div>
          </form>

          {/* Counsellor Remarks (visible to Department Admin) */}
          <form onSubmit={handleRemarkSubmit} className="bg-amber-50/60 rounded-2xl border border-amber-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-950">
                Counsellor Remarks (Visible to Department Admin)
              </h3>
              {lead.counsellorRemarks?.length > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {lead.counsellorRemarks.length} remark(s)
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Write counsellor remark (e.g., Interested in weekend batch, will visit tomorrow)..."
                value={remarkText}
                onChange={(e) => setRemarkText(e.target.value)}
                className="input-field text-xs py-2 flex-1 bg-white"
              />
              <button
                type="submit"
                disabled={savingRemark || !remarkText.trim()}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> {savingRemark ? 'Saving...' : 'Save Remark'}
              </button>
            </div>
            {Array.isArray(lead.counsellorRemarks) && lead.counsellorRemarks.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                {[...lead.counsellorRemarks].reverse().map((r, i) => (
                  <div key={i} className="bg-white rounded-xl border border-amber-100 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="font-bold text-amber-800">{r.addedByName || 'Counsellor'}</span>
                      <span>{r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</span>
                    </div>
                    <p className="text-slate-800 mt-0.5">{r.remark}</p>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Activity Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-slate-500" /> Activity Timeline ({timeline.length})
            </h3>
            {timeline.length === 0 ? (
              <p className="text-xs text-slate-400">No recorded activities yet.</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {timeline.map((act, idx) => (
                  <div key={idx} className="relative pl-5 border-l-2 border-indigo-100 pb-1">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 absolute -left-[6px] top-1" />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-slate-800 capitalize">
                        {(act.action || 'update').replace(/_/g, ' ')}
                        {act.addedByName ? ` • ${act.addedByName}` : ''}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {act.createdAt ? new Date(act.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{act.summary}</p>
                    {act.nextFollowUpAt && (
                      <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">
                        Scheduled Next Follow-up: {new Date(act.nextFollowUpAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
