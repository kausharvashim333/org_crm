import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPublicDepartmentBySlug, submitCentralInquiry } from '../../api';
import { getLeadAttribution } from '../../utils/leadTracking';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SEO from '../../components/SEO';
import Lightbox from '../../components/ui/Lightbox';
import UnitModernHomepageView from '../../components/UnitModernHomepageView';
import { getUnitBySlug, getUnitByHost, unitSiteUrl, SUBDOMAINS_ENABLED } from '../../config/units';
import { useToast } from '../../context/ToastContext';
import {
  GraduationCap, BookOpen, Users, Award, Briefcase, ArrowRight, Building,
  Phone, Mail, MapPin, Target, Heart, TrendingUp, Monitor, Clock,
  Sparkles, Zap, Shield, Rocket, FileText, Bell, CheckCircle2,
  Compass, Layers, ArrowLeft, ArrowUpRight, Send, UserCheck, Image as ImageIcon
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

export default function DepartmentHomepage({ slug: slugProp }) {
  const params = useParams();
  const slug = slugProp || params.slug;

  // Once unit subdomains are live, send /department/<unit> visitors to the unit's own subdomain.
  const redirectUnit = getUnitBySlug(slug);
  const shouldRedirect =
    SUBDOMAINS_ENABLED && redirectUnit && getUnitByHost()?.slug !== redirectUnit.slug;
  useEffect(() => {
    if (shouldRedirect) window.location.replace(unitSiteUrl(redirectUnit, '/'));
  }, [shouldRedirect]);

  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [department, setDepartment] = useState(null);
  const [courses, setCourses] = useState([]);
  const [partnersCount, setPartnersCount] = useState(0);
  const [otherDepartments, setOtherDepartments] = useState([]);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    window.scrollTo({ top: 0 });
    getPublicDepartmentBySlug(slug)
      .then((res) => {
        setDepartment(res.data?.department || null);
        setCourses(res.data?.courses || []);
        setPartnersCount(res.data?.partnersCount || 0);
        setOtherDepartments(res.data?.otherDepartments || []);
        setLoading(false);
      })
      .catch(() => {
        setDepartment(null);
        setLoading(false);
      });
  }, [slug]);

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!department) return;
    setSubmitting(true);
    try {
      await submitCentralInquiry({
        name: inquiryForm.name,
        phone: inquiryForm.phone,
        email: inquiryForm.email,
        courseInterest: inquiryForm.service || `[${department.name}] Department Enquiry`,
        message: inquiryForm.message,
        departmentSlug: department.slug || slug,
        unitScope: getUnitBySlug(department.slug || slug) ? (department.slug || slug) : '',
        ...getLeadAttribution(getUnitBySlug(department.slug || slug) ? `${getUnitBySlug(department.slug || slug).key}_unit_homepage` : 'department_page'),
      });
      showSuccess(`Your enquiry for ${department.name} has been submitted! Our unit coordinator will contact you shortly.`);
      setInquiryForm({ name: '', phone: '', email: '', service: '', message: '' });
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Loading Department Portal...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!department) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center shadow-lg">
            <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h1 className="text-xl font-extrabold text-slate-900 mb-2">Department Not Found</h1>
            <p className="text-sm text-slate-500 mb-6">
              The organization department or unit you requested is unavailable or currently inactive.
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-all"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Main Homepage
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const MODERN_UNIT_SLUGS = new Set([
    'excel-skill-development-center',
    'stock-masters-academy',
    'lili-allied-health-center',
    'career-placement',
    'skill-development-programs',
  ]);

  if (MODERN_UNIT_SLUGS.has(department.slug)) {
    return (
      <UnitModernHomepageView
        department={department}
        courses={courses}
        partnersCount={partnersCount}
        otherDepartments={otherDepartments}
        inquiryForm={inquiryForm}
        setInquiryForm={setInquiryForm}
        onInquirySubmit={handleInquirySubmit}
        submitting={submitting}
      />
    );
  }

  const themeColor = department.themeColor || '#2563eb';
  const DeptIcon = iconMap[department.icon] || Building;
  const hero = department.hero || {};
  const about = department.about || {};
  const contact = department.contact || {};
  const stats = department.stats || [];
  const services = department.services || [];
  const notices = department.notices || [];
  const gallery = department.gallery || [];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SEO
        title={`${department.name} | Department Homepage`}
        description={hero.description || about.description || `Explore programs, courses, notices, and services under ${department.name}.`}
      />
      <Navbar />

      {/* Top Breadcrumb + Other Units Quick Switcher */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Organization Home
            </Link>
            <span>/</span>
            <span className="font-bold text-slate-800">{department.shortLabel || department.name}</span>
          </div>

          {otherDepartments.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5" style={{ scrollbarWidth: 'none' }}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">Switch Unit:</span>
              {otherDepartments.map((od) => {
                const OdIcon = iconMap[od.icon] || Building;
                return (
                  <Link
                    key={od._id || od.slug}
                    to={`/department/${od.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold whitespace-nowrap transition-colors shrink-0"
                  >
                    <OdIcon className="w-3 h-3" style={{ color: od.themeColor || themeColor }} />
                    {od.shortLabel || od.name}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Department Hero Section */}
      <section className="relative overflow-hidden text-white">
        <div
          className="absolute inset-0"
          style={{
            background: hero.bannerImage
              ? `linear-gradient(135deg, rgba(15,23,42,0.88), rgba(15,23,42,0.68)), url(${fixUrl(hero.bannerImage)}) center/cover`
              : `linear-gradient(135deg, #0f172a 0%, ${themeColor} 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl pointer-events-none" style={{ backgroundColor: themeColor }} />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-bold uppercase tracking-wider">
                  <DeptIcon className="w-3.5 h-3.5" />
                  {hero.badge || 'Organization Unit'}
                </span>
                {department.code && (
                  <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-white/85">
                    {department.code}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                {hero.heading || department.name}
              </h1>

              {hero.subheading && (
                <p className="text-sm sm:text-base font-semibold text-white/90 tracking-wide">
                  {hero.subheading}
                </p>
              )}

              <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
                {hero.description || about.description}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={hero.ctaPrimaryLink || '/admission'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-slate-900 font-bold text-sm shadow-xl hover:bg-slate-100 transition-all hover:scale-105"
                >
                  <GraduationCap className="w-4 h-4" style={{ color: themeColor }} />
                  <span>{hero.ctaPrimaryText || 'Apply for Admission'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#dept-courses"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold text-sm backdrop-blur-md transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{hero.ctaSecondaryText || 'Explore Courses'}</span>
                </a>
                <a
                  href="#dept-contact"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-black/25 hover:bg-black/35 border border-white/20 text-white font-bold text-sm transition-all"
                >
                  <Phone className="w-4 h-4" />
                  <span>Enquire Now</span>
                </a>
              </div>
            </div>

            {/* Right Hero Card: Department Quick Snapshot */}
            <div className="lg:col-span-4">
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div className="flex items-center gap-3 pb-4 border-b border-white/15">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0"
                    style={{ backgroundColor: themeColor }}
                  >
                    <DeptIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">Department Overview</p>
                    <h2 className="text-lg font-extrabold text-white leading-snug">{department.name}</h2>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center">
                    <p className="text-2xl font-black text-white">{courses.length}</p>
                    <p className="text-[11px] font-semibold text-white/75 uppercase tracking-wider">Active Courses</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center">
                    <p className="text-2xl font-black text-white">{partnersCount}</p>
                    <p className="text-[11px] font-semibold text-white/75 uppercase tracking-wider">Partner Centers</p>
                  </div>
                </div>

                {contact.headName && (
                  <div className="pt-2 border-t border-white/15 flex items-center gap-3 text-xs">
                    <UserCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <div>
                      <p className="text-white/70">{contact.headRole || 'Department Coordinator'}</p>
                      <p className="font-bold text-white">{contact.headName}</p>
                    </div>
                  </div>
                )}

                {notices.length > 0 && (
                  <a
                    href="#dept-notices"
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <Bell className="w-3.5 h-3.5 text-amber-300" />
                      {notices.length} Department Notice{notices.length > 1 ? 's' : ''}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Department Stat Cards */}
          {stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-10 pt-8 border-t border-white/15">
              {stats.map((s, idx) => {
                const SIcon = iconMap[s.icon] || Award;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-white text-slate-900"
                    >
                      <SIcon className="w-5 h-5" style={{ color: themeColor }} />
                    </div>
                    <div>
                      <p className="text-xl font-black text-white leading-none">{s.value}</p>
                      <p className="text-xs text-white/75 font-semibold mt-1">{s.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Courses Section */}
      <section id="dept-courses" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <BookOpen className="w-3.5 h-3.5" /> Curriculum & Courses
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Programs in {department.shortLabel || department.name}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Standardized courses and certifications managed under this department.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline shrink-0"
            style={{ color: themeColor }}
          >
            View Full Course Store <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {courses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base mb-1">Courses Coming Soon</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-5">
              Courses assigned to {department.centerTypeMatch || department.name} will appear here automatically.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm"
              style={{ backgroundColor: themeColor }}
            >
              Browse All Courses <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const isFree =
                Boolean(course.isFree) ||
                (Number(course.salePrice || 0) === 0 && Number(course.fee || 0) === 0);
              const price = Number(course.salePrice || course.fee || 0);
              return (
                <div
                  key={course._id}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    <div className="h-2 w-full" style={{ backgroundColor: themeColor }} />
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg"
                          style={{ backgroundColor: `${themeColor}12`, color: themeColor }}
                        >
                          {course.code || course.category || 'Certified'}
                        </span>
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {isFree ? 'Free Access' : `₹${price.toLocaleString('en-IN')}`}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">
                        {course.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {course.description || 'Structured vocational training module with practical guidance and verifiable certification.'}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Clock className="w-3.5 h-3.5" style={{ color: themeColor }} />
                      {course.duration || (course.durationMonths ? `${course.durationMonths} Months` : 'Flexible')}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/courses/${course._id}`}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/admission?courseId=${course._id}`}
                        className="px-3.5 py-2 rounded-xl text-white text-xs font-bold transition-all hover:opacity-90 inline-flex items-center gap-1"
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

      {/* About, Mission, Vision & Highlights */}
      {(about.description || about.mission || about.vision || (about.highlights || []).length > 0) && (
        <section className="py-14 bg-white border-y border-slate-200/80 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-3xl mx-auto text-center mb-10">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border"
                style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
              >
                <Sparkles className="w-3.5 h-3.5" /> About Unit
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
                {about.title || `About ${department.name}`}
              </h2>
              {about.description && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{about.description}</p>
              )}
            </div>

            {(about.mission || about.vision) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                {about.mission && (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${themeColor}15`, color: themeColor }}
                    >
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base mb-1">Unit Mission</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{about.mission}</p>
                    </div>
                  </div>
                )}
                {about.vision && (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${themeColor}15`, color: themeColor }}
                    >
                      <Compass className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base mb-1">Unit Vision</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{about.vision}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(about.highlights || []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {about.highlights.map((h, i) => {
                  const HIcon = iconMap[h.icon] || CheckCircle2;
                  return (
                    <div key={i} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        style={{ backgroundColor: `${themeColor}15`, color: themeColor }}
                      >
                        <HIcon className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-1">{h.title}</h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{h.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Department Services / Programs */}
      {services.length > 0 && (
        <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <Layers className="w-3.5 h-3.5" /> Training Tracks
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Specialized Programs & Curriculum
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((srv, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{srv.title}</h3>
                    {srv.duration && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold mt-1"
                        style={{ color: themeColor }}
                      >
                        <Clock className="w-3.5 h-3.5" /> {srv.duration}
                      </span>
                    )}
                  </div>
                </div>
                {srv.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">{srv.description}</p>
                )}
                {Array.isArray(srv.topics) && srv.topics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    {srv.topics.map((topic, ti) => (
                      <span
                        key={ti}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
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

      {/* Department Notices & Circulars */}
      {notices.length > 0 && (
        <section id="dept-notices" className="py-14 bg-white border-t border-slate-200/80 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
                  style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
                >
                  <Bell className="w-3.5 h-3.5" /> Circulars & Announcements
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900">Department Notice Board</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {notices.map((n, i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3"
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
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/70">
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold" style={{ color: themeColor }}>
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
                      <span>{new Date(n.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Department Gallery */}
      {gallery.length > 0 && (
        <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center mb-8">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Unit Gallery
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">Labs, Workshops & Highlights</h2>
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
              images={gallery.map(g => ({ url: fixUrl(g.url), caption: g.caption }))}
              startIndex={lightboxIndex}
              onClose={() => setLightboxOpen(false)}
            />
          )}
        </section>
      )}

      {/* Department Contact & Quick Enquiry */}
      <section id="dept-contact" className="py-14 bg-slate-900 text-white px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/15">
              <Phone className="w-3.5 h-3.5" /> Department Helpdesk
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Connect with {department.shortLabel || department.name}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Have questions about course eligibility, syllabus, lab schedules, or admissions in this unit? Send an enquiry directly to our department team.
            </p>

            <div className="space-y-3 pt-2 text-sm">
              {contact.headName && (
                <div className="flex items-center gap-3 text-slate-200">
                  <UserCheck className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span><strong>{contact.headRole || 'Coordinator'}:</strong> {contact.headName}</span>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Phone className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.phone}</span>
                </div>
              )}
              {contact.email && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Mail className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.email}</span>
                </div>
              )}
              {contact.address && (
                <div className="flex items-center gap-3 text-slate-200">
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.address}</span>
                </div>
              )}
              {contact.officeHours && (
                <div className="flex items-center gap-3 text-slate-200">
                  <Clock className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.officeHours}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <h3 className="text-lg font-extrabold mb-1">Submit Department Enquiry</h3>
            <p className="text-xs text-slate-500 mb-5">Enquiry will be routed with unit reference: <strong>{department.name}</strong></p>
            <form onSubmit={handleInquirySubmit} className="space-y-4">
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Message / Course Interest</label>
                <textarea
                  rows="3"
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                  placeholder={`Ask about ${department.shortLabel || department.name} courses, fees, or batches...`}
                  className="input-field text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Send Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
