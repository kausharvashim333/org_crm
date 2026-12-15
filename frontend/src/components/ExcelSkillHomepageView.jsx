import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import SEO from './SEO';
import Lightbox from './ui/Lightbox';
import {
  GraduationCap, BookOpen, Users, Award, Briefcase, ArrowRight, Building,
  Phone, Mail, MapPin, Target, Heart, TrendingUp, Monitor, Clock,
  Sparkles, Zap, Shield, Rocket, FileText, Bell, CheckCircle2,
  Compass, Layers, ArrowLeft, ArrowUpRight, Send, UserCheck, Image as ImageIcon,
  Search, ShieldCheck, Laptop, Code2, Cpu, BadgeCheck, PlayCircle, LogIn, Lock
} from 'lucide-react';

const iconMap = {
  book: BookOpen,
  briefcase: Briefcase,
  users: Users,
  award: Award,
  monitor: Monitor,
  building: Building,
  target: Target,
  heart: Heart,
  trending: TrendingUp,
  shield: Shield,
  rocket: Rocket,
  compass: Compass,
  check: CheckCircle2,
  sparkles: Sparkles,
  zap: Zap,
  graduation: GraduationCap,
  layers: Layers,
};

const fixUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `/api${url}`;
  return url;
};

const SKILL_PILLARS = [
  { label: 'MS Office & Advanced Excel', icon: Laptop, query: 'Excel' },
  { label: 'Tally Prime & GST', icon: TrendingUp, query: 'Tally' },
  { label: 'DCA / ADCA Diploma', icon: Monitor, query: 'DCA' },
  { label: 'Web & Python Coding', icon: Code2, query: 'Web' },
  { label: 'Vocational Skill Trades', icon: Briefcase, query: '' },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Admission & Track Selection',
    desc: 'Choose a job-ready IT, accounting, or vocational trade batch aligned with your career goal.',
  },
  {
    step: '02',
    title: '1:1 Practical Lab Sessions',
    desc: 'Hands-on computer lab exercises, Tally GST entries, Excel dashboards, and live projects.',
  },
  {
    step: '03',
    title: 'Skill Assessment & Viva',
    desc: 'Structured practical tests and online evaluations to validate real workplace competence.',
  },
  {
    step: '04',
    title: 'Verified Certificate & Career',
    desc: 'Receive an online-verifiable certificate plus resume & placement cell assistance.',
  },
];

export default function ExcelSkillHomepageView({
  department,
  courses = [],
  partnersCount = 0,
  otherDepartments = [],
  inquiryForm,
  setInquiryForm,
  onInquirySubmit,
  submitting,
}) {
  const [courseSearch, setCourseSearch] = useState('');
  const [courseTrack, setCourseTrack] = useState('all');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const themeColor = department.themeColor || '#2563eb';
  const hero = department.hero || {};
  const about = department.about || {};
  const contact = department.contact || {};
  const stats = department.stats || [];
  const services = department.services || [];
  const notices = department.notices || [];
  const gallery = department.gallery || [];

  const filteredCourses = courses.filter((c) => {
    const isFree =
      Boolean(c.isFree) ||
      (Number(c.salePrice || 0) === 0 && Number(c.fee || 0) === 0);
    if (courseTrack === 'free' && !isFree) return false;
    if (courseTrack === 'paid' && isFree) return false;
    if (!courseSearch.trim()) return true;
    const q = courseSearch.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.code?.toLowerCase().includes(q) ||
      c.category?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  const handlePillarClick = (query) => {
    setCourseSearch(query);
    const el = document.getElementById('excel-courses');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      <SEO
        title={`${department.name} | Modern Skill & IT Training`}
        description={
          hero.description ||
          about.description ||
          'Industry-aligned computer education, Tally Prime GST, Advanced Excel, and vocational skill programs.'
        }
      />
      <Navbar />

      {/* Top Unit Navigation & Quick Switcher */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Organization Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }} />
              {department.shortLabel || department.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {otherDepartments.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5" style={{ scrollbarWidth: 'none' }}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                  Other Units:
                </span>
                {otherDepartments.map((od) => {
                  const OdIcon = iconMap[od.icon] || Building;
                  return (
                    <Link
                      key={od._id || od.slug}
                      to={`/department/${od.slug}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold whitespace-nowrap transition-colors shrink-0"
                    >
                      <OdIcon className="w-3 h-3" style={{ color: od.themeColor || themeColor }} />
                      {od.shortLabel || od.name}
                    </Link>
                  );
                })}
              </div>
            )}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <Link
                to="/department/excel-skill-development-center/student-login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold whitespace-nowrap transition-colors shadow-2xs"
              >
                <LogIn className="w-3 h-3" /> Student Login
              </Link>
              <Link
                to="/department/excel-skill-development-center/admin-login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap transition-colors shadow-2xs"
              >
                <Lock className="w-3 h-3" /> Admin Login
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Light-Editorial Hero Banner Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/60 to-cyan-50/50 text-slate-900 border-b border-slate-200/80">
        {/* Subtle Dot Grid & Ambient Mesh */}
        <div
          className="absolute inset-0 opacity-[0.35] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(37,99,235,0.16) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full blur-[120px] opacity-20 pointer-events-none"
          style={{ backgroundColor: themeColor }}
        />
        <div className="absolute -bottom-32 right-0 w-[440px] h-[440px] rounded-full blur-[120px] opacity-20 bg-cyan-400 pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 space-y-8">
          {/* Dedicated Crisp Framed Banner Showcase (when bannerImage is uploaded in Admin) */}
          {hero.bannerImage && (
            <div className="relative rounded-3xl overflow-hidden bg-white p-1.5 sm:p-2 shadow-xl shadow-blue-900/10 border border-slate-200/90 group">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900">
                <img
                  src={fixUrl(hero.bannerImage)}
                  alt={hero.heading || department.name}
                  className="w-full h-[200px] sm:h-[300px] lg:h-[380px] object-cover object-center transition-transform duration-500 group-hover:scale-[1.01]"
                />
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-900 text-[11px] font-extrabold uppercase tracking-wider shadow-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {hero.badge || 'IT & Vocational Skill Unit'}
                  </span>
                  {department.code && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold tracking-widest uppercase">
                      {department.code}
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4">
                  <Link
                    to={hero.ctaPrimaryLink || '/admission'}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-lg transition-transform hover:scale-105"
                    style={{ background: `linear-gradient(135deg, ${themeColor}, #0284c7)` }}
                  >
                    <span>{hero.ctaPrimaryText || 'Apply Now'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Split Editorial Hero Content + Visual Showcase Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {!hero.bannerImage && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-blue-200 text-xs font-bold uppercase tracking-wider shadow-xs"
                    style={{ color: themeColor }}
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    {hero.badge || 'IT & Vocational Skill Unit'}
                  </span>
                  {department.code && (
                    <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold tracking-widest uppercase">
                      {department.code}
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black tracking-tight leading-[1.08] text-slate-900">
                  {hero.heading || department.name}
                </h1>
                {hero.subheading && (
                  <p className="text-sm sm:text-base font-bold tracking-wide" style={{ color: themeColor }}>
                    {hero.subheading}
                  </p>
                )}
              </div>

              <p className="text-sm sm:text-base lg:text-lg text-slate-600 max-w-2xl leading-relaxed font-normal">
                {hero.description ||
                  about.description ||
                  'Industry-aligned computer education, modern practical labs, vocational skill trades, and job-ready certification programs.'}
              </p>

              {/* Quick Interactive Skill Track Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {SKILL_PILLARS.map((pill, idx) => {
                  const PIcon = pill.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePillarClick(pill.query)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 text-xs font-bold text-slate-700 hover:text-blue-700 shadow-2xs transition-all"
                    >
                      <PIcon className="w-3.5 h-3.5" style={{ color: themeColor }} />
                      <span>{pill.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={hero.ctaPrimaryLink || '/admission'}
                  className="inline-flex items-center gap-2 px-6 sm:px-7 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg shadow-blue-600/20 transition-all hover:scale-[1.03]"
                  style={{ background: `linear-gradient(135deg, ${themeColor}, #0284c7)` }}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{hero.ctaPrimaryText || 'Apply for Skill Training'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#excel-courses"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition-all"
                >
                  <BookOpen className="w-4 h-4 text-cyan-300" />
                  <span>{hero.ctaSecondaryText || 'Explore Programs'}</span>
                </a>

                <Link
                  to="/department/excel-skill-development-center/student-login"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-sm shadow-xs transition-all"
                >
                  <LogIn className="w-4 h-4" style={{ color: themeColor }} />
                  <span>Student Login</span>
                </Link>
                <Link
                  to="/department/excel-skill-development-center/admin-login"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-sm shadow-xs transition-all"
                >
                  <Lock className="w-4 h-4 text-slate-700" />
                  <span>Admin Login</span>
                </Link>
              </div>

              {/* Trust Badges Row */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-slate-200/90 text-xs text-slate-600 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Govt &amp; ISO Certified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Laptop className="w-4 h-4" style={{ color: themeColor }} /> 100% Practical Computer Labs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-indigo-600" /> Online Verifiable Certificates
                </span>
              </div>
            </div>

            {/* Right Column (5 cols) — Clean Modern White/Glass Snapshot Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 p-5 sm:p-6 shadow-xl shadow-slate-200/70 space-y-5 relative overflow-hidden">
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ background: `linear-gradient(90deg, ${themeColor}, #06b6d4, ${themeColor})` }}
                />

                {/* Card Header */}
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0"
                      style={{ background: `linear-gradient(135deg, ${themeColor}, #06b6d4)` }}
                    >
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: themeColor }}>
                        Skill Unit Snapshot
                      </p>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                        {department.name}
                      </h2>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider shrink-0">
                    Active Batch
                  </span>
                </div>

                {/* Live KPI Bento Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-900 text-white">
                    <p className="text-2xl font-black">{courses.length}</p>
                    <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">
                      Live Courses
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-100">
                    <p className="text-2xl font-black" style={{ color: themeColor }}>{partnersCount}</p>
                    <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mt-0.5">
                      Training Centers
                    </p>
                  </div>
                  {stats.slice(0, 2).map((s, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                      <p className="text-xl font-black text-slate-900">{s.value}</p>
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Latest Notices Preview OR Lab Highlights */}
                {notices.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-amber-500" /> Latest Circulars
                      </span>
                      <a href="#excel-notices" className="font-bold hover:underline" style={{ color: themeColor }}>
                        View all ({notices.length})
                      </a>
                    </div>
                    {notices.slice(0, 2).map((n, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 line-clamp-1">{n.title}</span>
                          {n.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black uppercase shrink-0">
                              {n.badge}
                            </span>
                          )}
                        </div>
                        {n.description && (
                          <p className="text-slate-500 text-[11px] line-clamp-1 mt-0.5">{n.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200/80 space-y-1.5">
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <PlayCircle className="w-4 h-4" style={{ color: themeColor }} /> Career-First Curriculum
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Practical assignments in MS Excel, Tally Prime GST, Office Automation, and Vocational Trades with verified certification.
                    </p>
                  </div>
                )}

                {contact.headName && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        <span className="text-slate-400">{contact.headRole || 'Coordinator'}:</span>{' '}
                        <strong className="text-slate-900">{contact.headName}</strong>
                      </span>
                    </div>
                    {contact.phone && <span className="font-bold" style={{ color: themeColor }}>{contact.phone}</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Accreditation & Standards Strip */}
      <section className="bg-white border-b border-slate-200/80 py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
          <span className="text-slate-500">Aligned Skill Standards:</span>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-slate-600">
            <span>Skill India</span>
            <span>NSDC Aligned</span>
            <span>ISO 9001:2015</span>
            <span>Digital India</span>
            <span>Job-Ready Labs</span>
          </div>
        </div>
      </section>

      {/* Full Stats Strip (if more than 2 stats configured) */}
      {stats.length > 0 && (
        <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((s, idx) => {
              const SIcon = iconMap[s.icon] || Award;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all flex items-center gap-4"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${themeColor}12`, color: themeColor }}
                  >
                    <SIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-slate-900 leading-none">{s.value}</p>
                    <p className="text-xs font-semibold text-slate-500 mt-1.5">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Courses & Programs Explorer */}
      <section id="excel-courses" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2.5 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <BookOpen className="w-3.5 h-3.5" /> Skill Catalog
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              Certified Courses &amp; Skill Tracks
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Explore practical computer, accounting, and vocational skill courses managed under Excel Skill Development Center.
            </p>
          </div>

          {/* Search + Track Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Search Excel, Tally, DCA..."
                className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-blue-500"
              />
              {courseSearch && (
                <button
                  type="button"
                  onClick={() => setCourseSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shrink-0">
              {[
                { key: 'all', label: 'All' },
                { key: 'free', label: 'Free' },
                { key: 'paid', label: 'Certified Paid' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCourseTrack(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    courseTrack === tab.key
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
            <Laptop className="w-11 h-11 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-900 text-base mb-1">
              {courses.length === 0 ? 'Skill Courses Updating Soon' : 'No Matching Courses Found'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-5">
              {courses.length === 0
                ? 'Explore our core training tracks below or browse the full organization course catalog.'
                : 'Try clearing your search filter or switching between Free and Certified Paid tracks.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {courseSearch || courseTrack !== 'all' ? (
                <button
                  type="button"
                  onClick={() => {
                    setCourseSearch('');
                    setCourseTrack('all');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Reset Filters
                </button>
              ) : null}
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm"
                style={{ backgroundColor: themeColor }}
              >
                Browse Full Catalog <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const isFree =
                Boolean(course.isFree) ||
                (Number(course.salePrice || 0) === 0 && Number(course.fee || 0) === 0);
              const price = Number(course.salePrice || course.fee || 0);
              return (
                <div
                  key={course._id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    <div
                      className="h-1.5 w-full"
                      style={{ background: `linear-gradient(90deg, ${themeColor}, #06b6d4)` }}
                    />
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-2 mb-3.5">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg"
                          style={{ backgroundColor: `${themeColor}10`, color: themeColor }}
                        >
                          {course.code || course.category || 'Skill Program'}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                            isFree
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {isFree ? 'Free Access' : `₹${price.toLocaleString('en-IN')}`}
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors line-clamp-2">
                        {course.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {course.description ||
                          'Practical computer & vocational training with hands-on lab assignments and verifiable certification.'}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/60">
                    <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" style={{ color: themeColor }} />
                        {course.duration || (course.durationMonths ? `${course.durationMonths} Mo` : 'Flexible')}
                      </span>
                      {course.level && (
                        <span className="hidden sm:inline text-slate-400">• {course.level}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/courses/${course._id}`}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
                      >
                        Syllabus
                      </Link>
                      <Link
                        to={`/checkout/${course._id}`}
                        className="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold transition-all hover:opacity-95 inline-flex items-center gap-1 shadow-xs"
                        style={{ backgroundColor: themeColor }}
                      >
                        Enroll <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bento About + 4-Step Learning Journey */}
      <section className="py-14 sm:py-16 bg-white border-y border-slate-200/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-14">
          {/* Bento Grid: About + Highlights */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-slate-950 text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
              <div
                className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-[90px] opacity-30 pointer-events-none"
                style={{ backgroundColor: themeColor }}
              />
              <div className="space-y-4 relative z-10">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/15 text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5" /> Why Choose This Unit
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {about.title || `About ${department.name}`}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {about.description ||
                    'Equips students and youth with practical digital literacy, Tally & accounting, software tools, and vocational trade skills for employment and self-reliance.'}
                </p>
              </div>

              {(about.mission || about.vision) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 mt-6 border-t border-white/10 relative z-10">
                  {about.mission && (
                    <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
                      <p className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5" /> Mission
                      </p>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{about.mission}</p>
                    </div>
                  )}
                  {about.vision && (
                    <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-300 mb-1 flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" /> Vision
                      </p>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{about.vision}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
              {(about.highlights && about.highlights.length > 0
                ? about.highlights
                : [
                    {
                      icon: 'monitor',
                      title: 'Hands-On Lab Practice',
                      description: 'Dedicated practical lab sessions and real-world project workflows.',
                    },
                    {
                      icon: 'award',
                      title: 'Govt & ISO Aligned',
                      description: 'Verifiable certifications recognized for jobs and entrepreneurship.',
                    },
                    {
                      icon: 'building',
                      title: 'Pan-India Centers',
                      description: 'Delivered seamlessly through verified training partner centers.',
                    },
                  ]
              ).map((h, i) => {
                const HIcon = iconMap[h.icon] || CheckCircle2;
                return (
                  <div
                    key={i}
                    className="flex-1 p-5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-200 hover:bg-blue-50/30 transition-all flex items-start gap-4"
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${themeColor}14`, color: themeColor }}
                    >
                      <HIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base mb-1">{h.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{h.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Step Learning Journey */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
                style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
              >
                <Zap className="w-3.5 h-3.5" /> Training Methodology
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                From Classroom to Career Readiness
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {JOURNEY_STEPS.map((st, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 relative overflow-hidden hover:shadow-md transition-all"
                >
                  <span
                    className="text-3xl font-black opacity-15 absolute top-3 right-4"
                    style={{ color: themeColor }}
                  >
                    {st.step}
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg text-white text-xs font-black flex items-center justify-center mb-3"
                    style={{ backgroundColor: themeColor }}
                  >
                    {st.step}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1.5">{st.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Specialized Training Programs (Department Services) */}
      {services.length > 0 && (
        <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2.5 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <Layers className="w-3.5 h-3.5" /> Core Curriculum Tracks
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Specialized Training Domains
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((srv, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-black">
                      TRACK {String(idx + 1).padStart(2, '0')}
                    </span>
                    {srv.duration && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg"
                        style={{ backgroundColor: `${themeColor}10`, color: themeColor }}
                      >
                        <Clock className="w-3.5 h-3.5" /> {srv.duration}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">{srv.title}</h3>
                  {srv.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">{srv.description}</p>
                  )}
                </div>

                {Array.isArray(srv.topics) && srv.topics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
                    {srv.topics.map((topic, ti) => (
                      <span
                        key={ti}
                        className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notices & Circulars */}
      {notices.length > 0 && (
        <section id="excel-notices" className="py-14 bg-white border-t border-slate-200/80 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
                style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
              >
                <Bell className="w-3.5 h-3.5" /> Circulars &amp; Announcements
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Department Notice Board</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {notices.map((n, i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3 hover:border-blue-200 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">{n.title}</h3>
                      {n.badge && (
                        <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black uppercase shrink-0">
                          {n.badge}
                        </span>
                      )}
                    </div>
                    {n.description && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2.5 border-t border-slate-200/70">
                    <span
                      className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-semibold"
                      style={{ color: themeColor }}
                    >
                      {n.category || 'General'}
                    </span>
                    {n.pdfUrl ? (
                      <a
                        href={fixUrl(n.pdfUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold hover:underline"
                        style={{ color: themeColor }}
                      >
                        <FileText className="w-3.5 h-3.5" /> View PDF
                      </a>
                    ) : n.date ? (
                      <span>
                        {new Date(n.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gallery */}
      {gallery.length > 0 && (
        <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center mb-8">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Practical Labs &amp; Events
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Campus &amp; Workshop Gallery</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {gallery.map((g, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setLightboxIndex(idx);
                  setLightboxOpen(true);
                }}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200 shadow-xs"
              >
                <img
                  src={fixUrl(g.url)}
                  alt={g.caption || `${department.name} photo ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {g.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-left">
                    <p className="text-xs font-semibold text-white line-clamp-1">{g.caption}</p>
                  </div>
                )}
              </button>
            ))}
          </div>

          {lightboxOpen && (
            <Lightbox
              images={gallery.map((g) => ({ url: fixUrl(g.url), caption: g.caption }))}
              startIndex={lightboxIndex}
              onClose={() => setLightboxOpen(false)}
            />
          )}
        </section>
      )}

      {/* Modern Contact & Enquiry Section */}
      <section id="excel-contact" className="py-16 bg-[#070b14] text-white px-4 sm:px-6 lg:px-8 mt-auto border-t border-slate-800">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-cyan-300">
              <Phone className="w-3.5 h-3.5" /> Skill Helpdesk
            </span>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight">
              Start Learning at {department.shortLabel || department.name}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Need help choosing between DCA, ADCA, Tally Prime GST, Advanced Excel, or Vocational Skill batches? Connect with our academic team.
            </p>

            <div className="space-y-3 pt-2 text-sm">
              {contact.headName && (
                <div className="flex items-center gap-3 text-slate-200">
                  <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    <strong>{contact.headRole || 'Coordinator'}:</strong> {contact.headName}
                  </span>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Phone className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{contact.phone}</span>
                </div>
              )}
              {contact.email && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{contact.email}</span>
                </div>
              )}
              {contact.address && (
                <div className="flex items-center gap-3 text-slate-200">
                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{contact.address}</span>
                </div>
              )}
              {contact.officeHours && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{contact.officeHours}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <h3 className="text-lg font-extrabold mb-1">Request Batch &amp; Fee Details</h3>
            <p className="text-xs text-slate-500 mb-5">
              Enquiry routed directly to <strong>{department.name}</strong>
            </p>
            <form onSubmit={onInquirySubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={inquiryForm.name}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                    placeholder="Your name"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={inquiryForm.phone}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={inquiryForm.email}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Course / Skill Interest</label>
                <textarea
                  rows="3"
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                  placeholder="Ask about Excel, Tally Prime GST, ADCA, fees, or upcoming batches..."
                  className="input-field text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all disabled:opacity-60"
                style={{ background: `linear-gradient(135deg, ${themeColor}, #0284c7)` }}
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
