import { useState, useEffect } from 'react';
import { getLeadReports } from '../api';
import { STAGE_OPTIONS } from './LeadDetailDrawer';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  TrendingUp, PhoneCall, Users, CheckCircle2, AlertTriangle,
  Download, Award, Flame, MessageCircle, Clock, ArrowUpRight,
  BarChart3, Target, RefreshCw
} from 'lucide-react';

const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6', '#f43f5e', '#64748b', '#ec4899'];

const RANGE_OPTIONS = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
];

export default function LeadReportsPanel({ view = 'reports', onInspectMemberLeads }) {
  const [range, setRange] = useState('30d');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all'); // all | telecaller | sales_executive

  const loadReport = async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await getLeadReports({ range: selectedRange });
      setReport(res.data.report);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(range);
  }, [range]);

  const exportTelecallerCsv = () => {
    if (!report?.telecallerProgress?.length) return;
    const headers = [
      'Rank', 'Name', 'Role', 'Email', 'Phone', 'Status',
      'Total Assigned', 'Untouched (New)', 'In Pipeline', 'Handed Over',
      'Converted', 'Lost', 'Conversion %', 'Calls Today', 'Calls In Period',
      'Connected Calls', 'Contactability %', 'WhatsApp Sent', 'Overdue Follow-ups', 'Last Active'
    ];
    const rows = filteredMembers.map((m, idx) => [
      idx + 1,
      m.name,
      m.role === 'lead_admin' ? 'Lead Admin' : m.staffType === 'sales_executive' ? 'Sales Executive' : 'Telecaller',
      m.email,
      m.phone || '',
      m.isActive ? 'Active' : 'Inactive',
      m.totalAssigned,
      m.newUntouched,
      m.activePipeline,
      m.handedOverCount,
      m.convertedCount,
      m.lostCount,
      `${m.conversionRate}%`,
      m.callsToday,
      m.callsInRange,
      m.connectedCallsInRange,
      `${m.contactabilityRate}%`,
      m.whatsappInRange,
      m.overdueFollowUps,
      m.lastActivityAt ? new Date(m.lastActivityAt).toLocaleString() : 'Never',
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `telecaller-progress-${range}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="card py-20 flex flex-col items-center justify-center gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        <p className="text-xs font-semibold text-slate-500">Generating real-time performance reports...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="card py-16 text-center text-sm text-slate-500">
        Unable to load reports right now. Please try refreshing.
      </div>
    );
  }

  const { summary, dailyTrend, callOutcomes, courseBreakdown, sourceBreakdown, stageBreakdown, telecallerProgress } = report;

  const filteredMembers = (telecallerProgress || []).filter((m) => {
    if (roleFilter === 'all') return true;
    if (roleFilter === 'telecaller') {
      return m.staffType === 'telecaller' || m.role === 'counsellor' || (!m.staffType && m.role === 'staff');
    }
    return m.staffType === roleFilter;
  });

  const stageChartData = STAGE_OPTIONS.map((stg) => ({
    name: stg.label.replace(' / Counselling', '').replace(' to Sales', ''),
    count: (stageBreakdown || []).find((s) => s.stage === stg.value)?.count || 0,
  }));

  const callOutcomesData = (callOutcomes || []).map((c) => ({
    name: (c.outcome || 'unknown').replace(/_/g, ' '),
    value: c.count,
  }));

  const teamComparisonChart = filteredMembers.slice(0, 10).map((m) => ({
    name: (m.name || '').split(' ')[0],
    Assigned: m.totalAssigned,
    Calls: m.callsInRange,
    Converted: m.convertedCount,
  }));

  const topThree = filteredMembers.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Shared Range Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            {view === 'telecallers' ? <Users className="w-5 h-5" /> : <BarChart3 className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">
              {view === 'telecallers' ? 'Telecaller & Sales Team Progress Report' : 'Executive Lead Reports & Conversion Analytics'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Live call telemetry, follow-up SLA health, source ROI & individual scorecards
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  range === opt.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {view === 'telecallers' && (
            <button onClick={exportTelecallerCsv} className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export Progress CSV
            </button>
          )}
          <button onClick={() => loadReport(range)} className="btn-secondary p-2 text-xs" title="Refresh Reports">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* VIEW A: EXECUTIVE REPORTS & CHARTS */}
      {view === 'reports' && (
        <>
          {/* Summary SLA & Performance Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="card p-4 border-t-4 border-t-indigo-600">
              <p className="text-[10px] font-bold uppercase text-slate-500">Leads Captured</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{summary.totalInRange}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{summary.unassignedOpen} unassigned open</p>
            </div>
            <div className="card p-4 border-t-4 border-t-emerald-500">
              <p className="text-[10px] font-bold uppercase text-emerald-700">Admissions Converted</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{summary.convertedInRange}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">{summary.conversionRate}% conversion rate</p>
            </div>
            <div className="card p-4 border-t-4 border-t-cyan-500">
              <p className="text-[10px] font-bold uppercase text-cyan-700">Total Calls Logged</p>
              <p className="text-2xl font-black text-cyan-700 mt-1">{summary.totalCallsLogged}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{summary.connectedCalls} connected</p>
            </div>
            <div className="card p-4 border-t-4 border-t-violet-500">
              <p className="text-[10px] font-bold uppercase text-violet-700">Contactability</p>
              <p className="text-2xl font-black text-violet-700 mt-1">{summary.contactabilityRate}%</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{summary.totalWhatsappSent} WhatsApp sent</p>
            </div>
            <div className="card p-4 border-t-4 border-t-amber-500">
              <p className="text-[10px] font-bold uppercase text-amber-700">Untouched &gt; 24h</p>
              <p className="text-2xl font-black text-amber-600 mt-1">{summary.untouched24h}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Need immediate call</p>
            </div>
            <div className="card p-4 border-t-4 border-t-rose-500">
              <p className="text-[10px] font-bold uppercase text-rose-700">Overdue Follow-Ups</p>
              <p className="text-2xl font-black text-rose-600 mt-1">{summary.overdueFollowUps}</p>
              <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">{summary.todayDueFollowUps} due today</p>
            </div>
          </div>

          {/* Trend + Pipeline Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card p-5 lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Daily Lead Intake, Calls &amp; Conversions</h3>
                <span className="text-[11px] text-slate-400">Timeline Trend</span>
              </div>
              <div className="h-64">
                {dailyTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No trend data in selected window</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dailyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Area type="monotone" dataKey="newLeads" name="New Leads" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.18} strokeWidth={2} />
                      <Area type="monotone" dataKey="callsLogged" name="Calls Logged" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.14} strokeWidth={2} />
                      <Area type="monotone" dataKey="convertedLeads" name="Converted" stroke="#10b981" fill="#10b981" fillOpacity={0.22} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Call Outcome Distribution</h3>
              <div className="h-52">
                {callOutcomesData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No logged call outcomes yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={callOutcomesData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={72} paddingAngle={3}>
                        {callOutcomesData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {callOutcomesData.slice(0, 6).map((c, idx) => (
                  <div key={c.name} className="flex items-center justify-between px-2 py-1 rounded bg-slate-50">
                    <span className="flex items-center gap-1.5 truncate capitalize">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                      {c.name}
                    </span>
                    <span className="font-bold text-slate-800">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Stage Funnel + Course Interest & Source ROI */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Active Pipeline Funnel</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageChartData} layout="vertical" margin={{ left: 10, right: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                    <YAxis dataKey="name" type="category" width={95} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Leads" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Top Courses &amp; Programs</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(courseBreakdown || []).map((c, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="truncate">{c.course}</span>
                      <span className="text-indigo-600 shrink-0 ml-2">{c.count} leads</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>{c.converted} converted</span>
                      <span className="font-bold text-emerald-600">{c.conversionRate}% conv</span>
                    </div>
                  </div>
                ))}
                {(!courseBreakdown || courseBreakdown.length === 0) && (
                  <p className="text-xs text-slate-400 text-center py-8">No course data yet</p>
                )}
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Lead Source ROI Breakdown</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(sourceBreakdown || []).map((s, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="capitalize truncate">{s.source.replace(/_/g, ' ')}</span>
                      <span className="text-slate-900">{s.count}</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, s.conversionRate)}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>{s.converted} admissions</span>
                      <span className="font-bold text-emerald-600">{s.conversionRate}% ROI</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* VIEW B: TELECALLER & SALES PROGRESS REPORT (Also shown in Executive Reports) */}
      {(view === 'telecallers' || view === 'reports') && (
        <>
          {/* Filter + Top Performers Podium */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              {[
                { id: 'all', label: `All Staff (${(telecallerProgress || []).length})` },
                { id: 'telecaller', label: 'Telecallers' },
                { id: 'sales_executive', label: 'Sales Executives' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setRoleFilter(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${roleFilter === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Top 3 Performers Spotlight */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topThree.map((m, idx) => (
                <div
                  key={m._id}
                  className={`rounded-2xl p-5 border shadow-xs relative overflow-hidden ${
                    idx === 0
                      ? 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border-indigo-500/40'
                      : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        idx === 0 ? 'bg-amber-400 text-slate-950' : idx === 1 ? 'bg-slate-200 text-slate-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        <Award className="w-3 h-3" /> Rank #{idx + 1} Performer
                      </span>
                      <h3 className="text-base font-black mt-2">{m.name}</h3>
                      <p className={`text-xs ${idx === 0 ? 'text-indigo-200' : 'text-slate-500'}`}>
                        {m.staffType === 'sales_executive' ? 'Sales Executive' : m.role === 'lead_admin' ? 'Lead Admin' : 'Telecaller'} • {m.callsToday} calls today
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-2xl font-black ${idx === 0 ? 'text-emerald-400' : 'text-emerald-600'}`}>{m.conversionRate}%</p>
                      <p className={`text-[10px] font-bold uppercase ${idx === 0 ? 'text-slate-400' : 'text-slate-400'}`}>Conversion</p>
                    </div>
                  </div>

                  <div className={`grid grid-cols-3 gap-2 mt-4 pt-3 border-t text-center text-xs ${idx === 0 ? 'border-white/10' : 'border-slate-100'}`}>
                    <div>
                      <p className={`text-[10px] ${idx === 0 ? 'text-slate-400' : 'text-slate-400'}`}>Assigned</p>
                      <p className="font-black">{m.totalAssigned}</p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${idx === 0 ? 'text-slate-400' : 'text-slate-400'}`}>Calls Logged</p>
                      <p className="font-black">{m.callsInRange}</p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${idx === 0 ? 'text-slate-400' : 'text-slate-400'}`}>Admissions</p>
                      <p className="font-black">{m.convertedCount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Team Comparison Bar Chart */}
          {teamComparisonChart.length > 0 && (
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Team Activity Comparison (Assigned vs Calls vs Conversions)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teamComparisonChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Assigned" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Calls" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Detailed Telecaller Scorecard Table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Detailed Member Progress Scorecard</h3>
              <span className="text-[11px] text-slate-500">Click &quot;Inspect Leads&quot; to open that person&apos;s pipeline</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                    <th className="py-3 px-4"># / Member</th>
                    <th className="py-3 px-3">Assigned</th>
                    <th className="py-3 px-3">Untouched</th>
                    <th className="py-3 px-3">Calls (Today / Period)</th>
                    <th className="py-3 px-3">Contactability</th>
                    <th className="py-3 px-3">Handed Over / Pipeline</th>
                    <th className="py-3 px-3">Converted (%)</th>
                    <th className="py-3 px-3">Overdue SLA</th>
                    <th className="py-3 px-3">Last Activity</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((m, idx) => (
                    <tr key={m._id} className={`hover:bg-slate-50 ${!m.isActive ? 'opacity-60' : ''}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-black text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{m.name}</p>
                            <p className="text-[10px] text-slate-500">
                              {m.role === 'lead_admin' ? 'Lead Admin' : m.staffType === 'sales_executive' ? 'Sales Executive' : 'Telecaller'}
                              {!m.isActive && ' • Inactive'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-black text-slate-900">{m.totalAssigned}</td>
                      <td className="py-3 px-3">
                        <span className={`font-bold px-2 py-0.5 rounded-lg ${m.newUntouched > 5 ? 'bg-amber-100 text-amber-800' : 'text-slate-700'}`}>
                          {m.newUntouched}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-cyan-700">{m.callsToday} today</span>
                        <span className="block text-[10px] text-slate-400">{m.callsInRange} total • {m.whatsappInRange} WA</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="w-24">
                          <div className="flex justify-between text-[10px] font-bold mb-0.5">
                            <span>{m.contactabilityRate}%</span>
                            <span className="text-slate-400">{m.connectedCallsInRange}/{m.callsInRange}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${m.contactabilityRate}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-700">{m.handedOverCount} HO</span>
                        <span className="block text-[10px] text-slate-400">{m.activePipeline} active</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-black text-emerald-600">{m.convertedCount}</span>
                        <span className="ml-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          {m.conversionRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {m.overdueFollowUps > 0 ? (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                            <AlertTriangle className="w-3 h-3" /> {m.overdueFollowUps}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-bold text-[11px]">Clear ✓</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-500">
                        {m.lastActivityAt ? new Date(m.lastActivityAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'No activity'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {onInspectMemberLeads && (
                          <button
                            onClick={() => onInspectMemberLeads(m._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[11px] font-bold transition-colors"
                          >
                            Inspect <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan="10" className="py-12 text-center text-slate-400">
                        No Telecallers or Sales Executives created yet. Add team members from the Team &amp; Routing tab!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
