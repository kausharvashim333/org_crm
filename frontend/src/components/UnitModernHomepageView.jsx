import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SEO from './SEO';
import Lightbox from './ui/Lightbox';
import { getUnitBySlug, getUnitByHost, mainSiteUrl } from '../config/units';
import {
  GraduationCap, BookOpen, Users, Award, Briefcase, ArrowRight, Building,
  Phone, Mail, MapPin, Target, Heart, TrendingUp, Monitor, Clock,
  Sparkles, Zap, Shield, Rocket, FileText, Bell, CheckCircle2,
  Compass, Layers, ArrowUpRight, Send, UserCheck, Image as ImageIcon,
  Search, ShieldCheck, Laptop, Code2, Cpu, BadgeCheck, PlayCircle, LogIn, Lock,
  BarChart3, Microscope, Stethoscope, HeartPulse, Menu, X, ExternalLink, MessageSquare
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
  microscope: Microscope,
  stethoscope: Stethoscope,
  barchart: BarChart3,
};

const fixUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `/api${url}`;
  return url;
};

/**
 * Per-unit standalone website visual identities (`heroMode`, header/footer styling)
 * combined with domain-specific copy, pillars, standards, and methodology.
 */
const UNIT_PRESETS = {
  'excel-skill-development-center': {
    heroMode: 'tech-light',
    isDarkHero: false,
    isDarkHeader: false,
    defaultTheme: '#2563eb',
    accentColor: '#0284c7',
    snapAccent: '#06b6d4',
    heroGradient: 'from-slate-50 via-blue-50/70 to-cyan-50/60',
    glowClass: 'bg-cyan-400',
    dotRgba: 'rgba(37,99,235,0.16)',
    tagline: 'IT, Accounting & Practical Skill Institute',
    seoSubtitle: 'Modern Skill & IT Training',
    seoDescription: 'Industry-aligned computer education, Tally Prime GST, Advanced Excel, and vocational skill programs.',
    heroBadgeFallback: 'IT & Vocational Skill Institute',
    heroBannerFallback: '/images/excel-skill-hero.jpg',
    heroDescFallback: 'Industry-aligned computer education, modern practical labs, vocational skill trades, and job-ready certification programs.',
    ctaPrimaryFallback: 'Apply for Skill Training',
    ctaSecondaryFallback: 'Explore Programs',
    hasUnitPortals: true,
    snapshotLabel: 'Skill Unit Snapshot',
    snapshotStatus: 'Active Batch',
    snapshotIcon: Cpu,
    kpiCoursesLabel: 'Live Courses',
    kpiCentersLabel: 'Training Centers',
    fallbackPanelTitle: 'Career-First Curriculum',
    fallbackPanelIcon: PlayCircle,
    fallbackPanelDesc: 'Practical assignments in MS Excel, Tally Prime GST, Office Automation, and Vocational Trades with verified certification.',
    pillars: [
      { label: 'MS Office & Advanced Excel', icon: Laptop, query: 'Excel' },
      { label: 'Tally Prime & GST', icon: TrendingUp, query: 'Tally' },
      { label: 'DCA / ADCA Diploma', icon: Monitor, query: 'DCA' },
      { label: 'Web & Python Coding', icon: Code2, query: 'Web' },
      { label: 'Vocational Skill Trades', icon: Briefcase, query: '' },
    ],
    trustBadges: [
      { label: 'Govt & ISO Certified', icon: ShieldCheck, iconColor: 'text-emerald-600' },
      { label: '100% Practical Computer Labs', icon: Laptop },
      { label: 'Online Verifiable Certificates', icon: BadgeCheck, iconColor: 'text-indigo-600' },
    ],
    standardsLabel: 'Aligned Skill Standards:',
    standards: ['Skill India', 'NSDC Aligned', 'ISO 9001:2015', 'Digital India', 'Job-Ready Labs'],
    catalogBadge: 'Skill Catalog',
    catalogTitle: 'Certified Courses & Skill Tracks',
    catalogSubtitle: 'Explore practical computer, accounting, and vocational skill courses managed under Excel Skill Development Center.',
    searchPlaceholder: 'Search Excel, Tally, DCA...',
    emptyTitle: 'Skill Courses Updating Soon',
    aboutFallback: 'Equips students and youth with practical digital literacy, Tally & accounting, software tools, and vocational trade skills for employment and self-reliance.',
    defaultHighlights: [
      { icon: 'monitor', title: 'Hands-On Lab Practice', description: 'Dedicated practical lab sessions and real-world project workflows.' },
      { icon: 'award', title: 'Govt & ISO Aligned', description: 'Verifiable certifications recognized for jobs and entrepreneurship.' },
      { icon: 'building', title: 'Pan-India Centers', description: 'Delivered seamlessly through verified training partner centers.' },
    ],
    journeyBadge: 'Training Methodology',
    journeyHeading: 'From Classroom to Career Readiness',
    journeySteps: [
      { step: '01', title: 'Admission & Track Selection', desc: 'Choose a job-ready IT, accounting, or vocational trade batch aligned with your career goal.' },
      { step: '02', title: '1:1 Practical Lab Sessions', desc: 'Hands-on computer lab exercises, Tally GST entries, Excel dashboards, and live projects.' },
      { step: '03', title: 'Skill Assessment & Viva', desc: 'Structured practical tests and online evaluations to validate real workplace competence.' },
      { step: '04', title: 'Verified Certificate & Career', desc: 'Receive an online-verifiable certificate plus resume & placement cell assistance.' },
    ],
    domainsTitle: 'Specialized Training Domains',
    galleryBadge: 'Practical Labs & Events',
    galleryTitle: 'Campus & Workshop Gallery',
    helpdeskBadge: 'Skill Helpdesk',
    helpdeskHeadingPrefix: 'Start Learning at',
    helpdeskDesc: 'Need help choosing between DCA, ADCA, Tally Prime GST, Advanced Excel, or Vocational Skill batches? Connect with our academic team.',
    formTitle: 'Request Batch & Fee Details',
    messagePlaceholder: 'Ask about Excel, Tally Prime GST, ADCA, fees, or upcoming batches...',
  },

  'stock-masters-academy': {
    heroMode: 'fintech-light',
    isDarkHero: false,
    isDarkHeader: false,
    defaultTheme: '#7c3aed',
    accentColor: '#6366f1',
    snapAccent: '#8b5cf6',
    heroGradient: 'from-white via-violet-50/75 to-indigo-50/60',
    glowClass: 'bg-violet-300',
    dotRgba: 'rgba(124,58,237,0.14)',
    tagline: 'Capital Markets, Charting & Risk Literacy',
    seoSubtitle: 'Financial Markets & Technical Analysis Academy',
    seoDescription: 'Structured stock market literacy covering technical analysis, candlestick charting, fundamental research, and disciplined risk management.',
    heroBadgeFallback: 'Institutional Market Academy',
    heroBannerFallback: '/images/stock-candlestick-hero.jpg',
    heroDescFallback: 'Structured capital market education covering equity analysis, live charting tools, derivatives concepts, and disciplined risk management.',
    ctaPrimaryFallback: 'Apply for Admission',
    ctaSecondaryFallback: 'Explore Market Programs',
    hasUnitPortals: true,
    snapshotLabel: 'Market Desk Snapshot',
    snapshotStatus: 'Live Batches',
    snapshotIcon: BarChart3,
    kpiCoursesLabel: 'Market Programs',
    kpiCentersLabel: 'Study Centers',
    fallbackPanelTitle: 'Disciplined Market Education',
    fallbackPanelIcon: TrendingUp,
    fallbackPanelDesc: 'Practical training in candlestick price action, market structure, balance sheet analysis, and position sizing without false guarantees.',
    pillars: [
      { label: 'Technical & Chart Analysis', icon: TrendingUp, query: 'Technical' },
      { label: 'Price Action & Candlesticks', icon: BarChart3, query: 'Price' },
      { label: 'Fundamental Research', icon: BookOpen, query: 'Fundamental' },
      { label: 'Risk & Capital Discipline', icon: Shield, query: 'Risk' },
      { label: 'All Market Modules', icon: Briefcase, query: '' },
    ],
    trustBadges: [
      { label: 'Live Charting & Market Labs', icon: Monitor, iconColor: 'text-violet-600' },
      { label: 'Risk & Capital Discipline', icon: ShieldCheck, iconColor: 'text-emerald-600' },
      { label: 'Verified Market Certification', icon: BadgeCheck, iconColor: 'text-indigo-600' },
    ],
    standardsLabel: 'Core Market Curriculum:',
    standards: ['Equity Mechanics', 'Technical Charting', 'Fundamental Analysis', 'Risk Discipline', 'Trading Psychology'],
    catalogBadge: 'Market Catalog',
    catalogTitle: 'Stock Market & Finance Tracks',
    catalogSubtitle: "Browse technical analysis, equity research, and disciplined financial literacy programs managed under Stock Master's Academy.",
    searchPlaceholder: 'Search Technical, Price Action, Equity...',
    emptyTitle: 'Market Modules Updating Soon',
    aboutFallback: 'Provides structured education in stock markets, technical charting, financial statement reading, and disciplined portfolio risk literacy.',
    defaultHighlights: [
      { icon: 'trending', title: 'Charting & Price Action', description: 'Step-by-step technical analysis, trend structure, and indicator education.' },
      { icon: 'shield', title: 'Risk & Capital Discipline', description: 'Emphasis on position sizing, risk-reward discipline, and educational ethics.' },
      { icon: 'book', title: 'Fundamental Valuation', description: 'Practical foundation in reading financial statements and company fundamentals.' },
    ],
    journeyBadge: 'Learning Roadmap',
    journeyHeading: 'From Beginner to Disciplined Analyst',
    journeySteps: [
      { step: '01', title: 'Market Foundation', desc: 'Understand exchange mechanics, equity basics, market participants, and order types clearly.' },
      { step: '02', title: 'Charting & Price Action Lab', desc: 'Hands-on candlestick patterns, support-resistance zones, volume, and trend analysis.' },
      { step: '03', title: 'Fundamental & Risk Framework', desc: 'Financial ratio analysis, risk-per-trade rules, drawdown control, and mindset discipline.' },
      { step: '04', title: 'Case Study & Certification', desc: 'Guided chart reviews, assessment tests, and verifiable certificate upon completion.' },
    ],
    domainsTitle: 'Specialized Finance & Market Domains',
    galleryBadge: 'Market Labs & Seminars',
    galleryTitle: 'Trading Desk & Workshop Gallery',
    helpdeskBadge: 'Academy Helpdesk',
    helpdeskHeadingPrefix: 'Start Learning at',
    helpdeskDesc: 'Questions about Technical Analysis, Price Action, Equity Research, batch timings, or mentorship support? Reach out to our academy advisors.',
    formTitle: 'Request Market Program Details',
    messagePlaceholder: 'Ask about Technical Analysis, Price Action, batch schedule, or fees...',
  },

  'lili-allied-health-center': {
    heroMode: 'clinical-clean',
    isDarkHero: false,
    isDarkHeader: false,
    defaultTheme: '#dc2626',
    accentColor: '#0d9488',
    snapAccent: '#0d9488',
    heroGradient: 'from-white via-rose-50/50 to-teal-50/40',
    glowClass: 'bg-teal-400',
    dotRgba: 'rgba(220,38,38,0.12)',
    tagline: 'Paramedical, Diagnostics & Healthcare Academy',
    seoSubtitle: 'Paramedical & Allied Health Sciences',
    seoDescription: 'Practical healthcare, medical laboratory technology, nursing assistance, and allied health education preparing compassionate professionals.',
    heroBadgeFallback: 'Allied Health & Paramedical Institute',
    heroBannerFallback: '/images/lili-health-hero.jpg',
    heroDescFallback: 'Practical healthcare, diagnostic lab, and allied health training preparing compassionate professionals for hospitals, clinics, and wellness centers.',
    ctaPrimaryFallback: 'Apply for Allied Health',
    ctaSecondaryFallback: 'Explore Health Courses',
    hasUnitPortals: true,
    snapshotLabel: 'Clinical Institute Snapshot',
    snapshotStatus: 'Admissions Open',
    snapshotIcon: HeartPulse,
    kpiCoursesLabel: 'Health Programs',
    kpiCentersLabel: 'Training Centers',
    fallbackPanelTitle: 'Hands-On Clinical Training',
    fallbackPanelIcon: Stethoscope,
    fallbackPanelDesc: 'Structured medical theory combined with pathology diagnostics, hematology lab work, bedside patient care, and emergency first aid drills.',
    pillars: [
      { label: 'Medical Lab Tech (DMLT)', icon: Microscope, query: 'Lab' },
      { label: 'Patient Care & Nursing Aid', icon: Heart, query: 'Patient' },
      { label: 'Pathology & Diagnostics', icon: ShieldCheck, query: 'Pathology' },
      { label: 'First Aid & Emergency', icon: HeartPulse, query: 'First' },
      { label: 'All Health Programs', icon: Stethoscope, query: '' },
    ],
    trustBadges: [
      { label: 'Clinical Diagnostic Labs', icon: Microscope, iconColor: 'text-rose-600' },
      { label: 'Hospital Hygiene Standards', icon: ShieldCheck, iconColor: 'text-teal-600' },
      { label: 'Qualified Clinical Faculty', icon: UserCheck, iconColor: 'text-indigo-600' },
    ],
    standardsLabel: 'Clinical Training Focus:',
    standards: ['Medical Lab Tech', 'Nursing Assistance', 'Pathology Lab', 'Emergency First Aid', 'Hospital Tie-Ups'],
    catalogBadge: 'Healthcare Catalog',
    catalogTitle: 'Paramedical & Allied Health Courses',
    catalogSubtitle: 'Explore medical lab technology, clinical diagnostics, bedside care, and wellness programs under Lili Allied Health Center.',
    searchPlaceholder: 'Search DMLT, Lab, Nursing, Pathology...',
    emptyTitle: 'Health Programs Updating Soon',
    aboutFallback: 'Dedicated to training skilled paramedical technicians, nursing care assistants, and diagnostic professionals through rigorous classroom and lab practice.',
    defaultHighlights: [
      { icon: 'microscope', title: 'Clinical Diagnostics Lab', description: 'Training on microscopes, centrifuges, hematology, and pathology testing workflows.' },
      { icon: 'users', title: 'Experienced Faculty', description: 'Guided by qualified healthcare educators and experienced clinical mentors.' },
      { icon: 'award', title: 'Structured Certification', description: 'Curriculum aligned with allied healthcare, lab, and hospital safety standards.' },
    ],
    journeyBadge: 'Clinical Pathway',
    journeyHeading: 'From Classroom to Clinical Competence',
    journeySteps: [
      { step: '01', title: 'Counseling & Enrollment', desc: 'Choose DMLT, nursing assistance, or allied health specialization matching your eligibility.' },
      { step: '02', title: 'Anatomy & Safety Theory', desc: 'Build solid knowledge in human physiology, medical terminology, hygiene, and bio-safety.' },
      { step: '03', title: 'Diagnostics & Bedside Labs', desc: 'Practical hematology, sample handling, vitals monitoring, and emergency care simulations.' },
      { step: '04', title: 'Assessment & Hospital Readiness', desc: 'Complete practical viva evaluations, orientation, and earn verified healthcare certification.' },
    ],
    domainsTitle: 'Core Healthcare & Paramedical Tracks',
    galleryBadge: 'Clinical Labs & Workshops',
    galleryTitle: 'Diagnostic Lab & Training Gallery',
    helpdeskBadge: 'Allied Health Desk',
    helpdeskHeadingPrefix: 'Build Your Healthcare Career at',
    helpdeskDesc: 'Have questions about DMLT, pathology practicals, nursing assistance eligibility, or clinical tie-ups? Connect with our health coordinators.',
    formTitle: 'Request Allied Health Admission Info',
    messagePlaceholder: 'Ask about DMLT, Medical Lab, Patient Care, eligibility, or fees...',
  },

  'career-placement': {
    heroMode: 'corporate-light',
    isDarkHero: false,
    isDarkHeader: false,
    defaultTheme: '#059669',
    accentColor: '#0d9488',
    snapAccent: '#10b981',
    heroGradient: 'from-white via-emerald-50/70 to-teal-50/60',
    glowClass: 'bg-emerald-300',
    dotRgba: 'rgba(5,150,105,0.14)',
    tagline: 'Campus Drives, Interview Prep & Corporate Connect',
    seoSubtitle: 'Career Guidance, Interview Prep & Placement Cell',
    seoDescription: 'Dedicated career mentorship, employer tie-ups, campus placement drives, resume building, and internship support for graduates.',
    heroBadgeFallback: 'Corporate Placement & Career Hub',
    heroBannerFallback: '/images/career-placement-hero.jpg',
    heroDescFallback: 'Dedicated career mentorship, employer tie-ups, campus placement drives, and internship support connecting trained graduates with hiring organizations.',
    ctaPrimaryFallback: 'Register for Placement',
    ctaSecondaryFallback: 'Explore Career Tracks',
    hasUnitPortals: true,
    snapshotLabel: 'Placement Cell Snapshot',
    snapshotStatus: 'Hiring Active',
    snapshotIcon: Target,
    kpiCoursesLabel: 'Readiness Tracks',
    kpiCentersLabel: 'Partner Network',
    fallbackPanelTitle: 'Campus-to-Corporate Support',
    fallbackPanelIcon: Briefcase,
    fallbackPanelDesc: 'Personalized ATS resume polishing, HR & technical mock interviews, soft-skill coaching, and direct referrals to hiring partners.',
    pillars: [
      { label: 'Campus Job Drives', icon: Briefcase, query: 'Job' },
      { label: 'Resume & CV Clinic', icon: FileText, query: 'Resume' },
      { label: 'Mock Interview Prep', icon: Users, query: 'Interview' },
      { label: 'Communication & Soft Skills', icon: Sparkles, query: 'Communication' },
      { label: 'All Career Tracks', icon: Target, query: '' },
    ],
    trustBadges: [
      { label: 'Employer Tie-Ups & Drives', icon: Building, iconColor: 'text-emerald-600' },
      { label: '1-on-1 Mock Interviews', icon: Users, iconColor: 'text-teal-600' },
      { label: 'Dedicated Career Mentorship', icon: BadgeCheck, iconColor: 'text-indigo-600' },
    ],
    standardsLabel: 'Placement Ecosystem:',
    standards: ['IT & Software Roles', 'Accounts & GST Jobs', 'Healthcare Staffing', 'Corporate Internships', 'Interview Readiness'],
    catalogBadge: 'Career Programs',
    catalogTitle: 'Placement Readiness & Career Tracks',
    catalogSubtitle: 'Explore interview coaching, workplace communication, internship tracks, and career acceleration workshops under Career & Placement.',
    searchPlaceholder: 'Search Interview, Resume, Internship...',
    emptyTitle: 'New Placement Drives & Tracks Coming Soon',
    aboutFallback: 'Bridges classroom skill education and meaningful employment through mock interviews, CV clinics, soft-skill grooming, and employer job fairs.',
    defaultHighlights: [
      { icon: 'target', title: 'Campus Job Fairs', description: 'Regular recruitment drives and hiring events with regional and national employers.' },
      { icon: 'users', title: 'Interview & Resume Clinic', description: 'Personalized mock interviews, ATS resume review, and workplace confidence building.' },
      { icon: 'briefcase', title: 'Internship Pathways', description: 'On-the-job practical exposure across IT, accounts, finance, and healthcare sectors.' },
    ],
    journeyBadge: 'Placement Process',
    journeyHeading: 'From Skilled Learner to Hired Professional',
    journeySteps: [
      { step: '01', title: 'Career Profile Registration', desc: 'Register your completed courses, skill tracks, and preferred city or domain with our cell.' },
      { step: '02', title: 'Resume & Portfolio Clinic', desc: 'Build a sharp CV showcasing practical projects, lab proficiency, and verified certificates.' },
      { step: '03', title: 'Mock HR & Technical Prep', desc: 'Practice common interview rounds, communication etiquette, and problem-solving confidence.' },
      { step: '04', title: 'Job Drives & Employer Connect', desc: 'Participate in campus drives, partner referrals, and curated internship opportunities.' },
    ],
    domainsTitle: 'Placement Services & Readiness Tracks',
    galleryBadge: 'Job Fairs & Interviews',
    galleryTitle: 'Placement Drives & Career Events',
    helpdeskBadge: 'Placement Desk',
    helpdeskHeadingPrefix: 'Accelerate Your Career with',
    helpdeskDesc: 'Looking for placement registration, upcoming employer job drives, resume workshops, or recruiter tie-ups? Contact our placement team.',
    formTitle: 'Register / Enquiry with Placement Cell',
    messagePlaceholder: 'Ask about job drives, resume preparation, internships, or employer partnerships...',
  },

  'skill-development-programs': {
    heroMode: 'mission-warm',
    isDarkHero: false,
    isDarkHeader: false,
    defaultTheme: '#ea580c',
    accentColor: '#d97706',
    snapAccent: '#f59e0b',
    heroGradient: 'from-amber-50/75 via-white to-orange-50/70',
    glowClass: 'bg-amber-400',
    dotRgba: 'rgba(234,88,12,0.14)',
    tagline: 'NSQF, NSDC & Livelihood Skilling Mission',
    seoSubtitle: 'Govt & Industry Skill Development Projects',
    seoDescription: 'NSDC & NSQF-aligned short-term vocational skill programs, RPL certification, entrepreneurship trades, and livelihood projects.',
    heroBadgeFallback: 'National Skill & Vocational Mission',
    heroBannerFallback: '/images/skill-programs-hero.jpg',
    heroDescFallback: 'Structured national & state skill development schemes, NSQF trade certifications, RPL upskilling, and employment-linked workshops.',
    ctaPrimaryFallback: 'Apply for Skill Program',
    ctaSecondaryFallback: 'Explore Skill Schemes',
    hasUnitPortals: true,
    snapshotLabel: 'Skill Projects Snapshot',
    snapshotStatus: 'Projects Active',
    snapshotIcon: Rocket,
    kpiCoursesLabel: 'Skill Schemes',
    kpiCentersLabel: 'Training Centers',
    fallbackPanelTitle: 'NSQF & Project-Ready Skilling',
    fallbackPanelIcon: Award,
    fallbackPanelDesc: 'Hands-on vocational trade training, Recognition of Prior Learning (RPL), employability skills, and verifiable assessment certification.',
    pillars: [
      { label: 'Short-Term Skilling (STT)', icon: Rocket, query: 'Skill' },
      { label: 'NSDC & PMKVY Aligned', icon: Award, query: 'PMKVY' },
      { label: 'RPL Certification', icon: BadgeCheck, query: 'RPL' },
      { label: 'Entrepreneurship Trades', icon: Briefcase, query: 'Trade' },
      { label: 'All Skill Schemes', icon: Layers, query: '' },
    ],
    trustBadges: [
      { label: 'NSQF & NSDC Aligned Trades', icon: ShieldCheck, iconColor: 'text-orange-600' },
      { label: '100% Practical Trade Labs', icon: Monitor, iconColor: 'text-amber-600' },
      { label: 'Verified Skill Certification', icon: BadgeCheck, iconColor: 'text-emerald-600' },
    ],
    standardsLabel: 'Project & Scheme Standards:',
    standards: ['Skill India', 'NSQF Aligned', 'Short-Term Skilling', 'RPL Upskilling', 'Self-Employment'],
    catalogBadge: 'Program Catalog',
    catalogTitle: 'Skill Development Schemes & Trades',
    catalogSubtitle: 'Browse NSQF-aligned short-term vocational training, RPL batches, and livelihood projects under Skill Development Programs.',
    searchPlaceholder: 'Search PMKVY, RPL, Vocational Trade...',
    emptyTitle: 'New Skill Schemes Updating Soon',
    aboutFallback: 'Implements employment-linked vocational projects, short-term skilling, Recognition of Prior Learning (RPL), and community empowerment drives.',
    defaultHighlights: [
      { icon: 'award', title: 'NSQF & Industry Aligned', description: 'Curriculum structured around national occupational standards and practical trades.' },
      { icon: 'rocket', title: 'Project & Scheme Execution', description: 'End-to-end mobilization, practical lab training, and assessment support.' },
      { icon: 'briefcase', title: 'Wage & Self-Employment', description: 'Equips youth and women for jobs or launching sustainable micro-enterprises.' },
    ],
    journeyBadge: 'Skilling Workflow',
    journeyHeading: 'From Enrolment to Certified Skilled Professional',
    journeySteps: [
      { step: '01', title: 'Mobilization & Trade Choice', desc: 'Select an employment-linked vocational trade or skill scheme batch near you.' },
      { step: '02', title: 'Practical Workshop Training', desc: 'Hands-on tool practice, domain safety, digital literacy, and soft-skill sessions.' },
      { step: '03', title: 'Skill Assessment & Viva', desc: 'Competency evaluation through practical demonstrations and theory assessments.' },
      { step: '04', title: 'Certificate & Livelihood', desc: 'Receive a verifiable skill certificate with placement or self-employment guidance.' },
    ],
    domainsTitle: 'Core Skill Schemes & Training Domains',
    galleryBadge: 'Workshops & Assessment',
    galleryTitle: 'Skill Centers & Batch Gallery',
    helpdeskBadge: 'Skill Programs Desk',
    helpdeskHeadingPrefix: 'Join Skill Schemes at',
    helpdeskDesc: 'Looking for short-term skilling batches, RPL certification, center project tie-ups, or trade details? Connect with our project team.',
    formTitle: 'Request Skill Program & Batch Info',
    messagePlaceholder: 'Ask about STT, RPL, vocational trades, center partnerships, or batch dates...',
  },
};

export default function UnitModernHomepageView({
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const tickerMessages = [
    'Namaste! May I help you?',
    'Need Admission Help?',
    'Ask About Courses & Fees',
  ];
  const [tickerText, setTickerText] = useState(tickerMessages[0]);

  useEffect(() => {
    let msgIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let pauseTicks = 0;
    const timer = setInterval(() => {
      const current = tickerMessages[msgIdx];
      if (pauseTicks > 0) {
        pauseTicks -= 1;
        return;
      }
      if (!deleting) {
        charIdx += 1;
        setTickerText(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          deleting = true;
          pauseTicks = 28;
        }
      } else {
        charIdx -= 1;
        setTickerText(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          msgIdx = (msgIdx + 1) % tickerMessages.length;
          pauseTicks = 4;
        }
      }
    }, 68);
    return () => clearInterval(timer);
  }, []);

  const preset = UNIT_PRESETS[department.slug] || UNIT_PRESETS['excel-skill-development-center'];
  const themeColor = department.themeColor || preset.defaultTheme;
  const hero = department.hero || {};
  const about = department.about || {};
  const contact = department.contact || {};
  const stats = department.stats || [];
  const services = department.services || [];
  const notices = department.notices || [];
  const gallery = department.gallery || [];

  const SnapshotIcon = preset.snapshotIcon || Cpu;
  const FallbackPanelIcon = preset.fallbackPanelIcon || PlayCircle;
  const portalPrefix = getUnitBySlug(department.slug)?.pathPrefix || '/excel-skill';
  const isSubdomainHost = Boolean(getUnitByHost());

  const deptProgramOptions = useMemo(() => {
    const fallbackBySlug = {
      'excel-skill-development-center': ['Computer & IT Training', 'Tally Prime with GST', 'ADCA Pro'],
      'stock-masters-academy': ['Stock Market Courses', 'Technical Analysis & Price Action', 'Options & Risk Management'],
      'lili-allied-health-center': ['Allied Health Courses', 'DMLT (Medical Lab Technology)', 'Nursing & Patient Care'],
      'career-placement': ['Career & Placement Readiness', 'Campus Placement Registration', 'Interview & Resume Clinic'],
      'skill-development-programs': ['Skill Development Courses', 'NSQF Vocational Training', 'RPL Certification'],
    };
    const raw = [
      ...courses.map((c) => c.name).filter(Boolean),
      ...services.map((s) => s.title).filter(Boolean),
      ...(fallbackBySlug[department.slug] || [department.name]),
    ];
    return Array.from(new Set(raw));
  }, [courses, services, department.slug, department.name]);

  useEffect(() => {
    if (deptProgramOptions.length > 0 && !inquiryForm.service) {
      setInquiryForm((prev) => ({ ...prev, service: deptProgramOptions[0] }));
    }
  }, [deptProgramOptions, inquiryForm.service, setInquiryForm]);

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
    const el = document.getElementById('unit-courses');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navLinks = [
    { label: 'Programs', href: '#unit-courses' },
    { label: 'About', href: '#unit-about' },
    ...(services.length > 0 ? [{ label: 'Domains', href: '#unit-domains' }] : []),
    ...(notices.length > 0 ? [{ label: 'Circulars', href: '#unit-notices' }] : []),
    ...(gallery.length > 0 ? [{ label: 'Gallery', href: '#unit-gallery' }] : []),
    { label: 'Contact', href: '#unit-contact' },
  ];

  const isDarkHero = preset.isDarkHero;
  const isDarkHeader = preset.isDarkHeader;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      <SEO
        title={`${department.name} | ${preset.seoSubtitle}`}
        description={hero.description || about.description || preset.seoDescription}
      />

      {/* Dedicated Standalone Unit Website Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${
          isDarkHeader
            ? 'bg-[#070b14]/92 border-white/10 text-white'
            : 'bg-white/95 border-slate-200/90 text-slate-900'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          {/* Unit Brand Identity */}
          <a href="#top" className="flex items-center gap-3 min-w-0 group">
            {department.logo ? (
              <img
                src={fixUrl(department.logo)}
                alt={department.name}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl object-contain bg-white border border-slate-200 p-1 shadow-xs shrink-0 transition-transform group-hover:scale-105"
              />
            ) : (
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 transition-transform group-hover:scale-105"
                style={{ background: `linear-gradient(135deg, ${themeColor}, ${preset.accentColor})` }}
              >
                <SnapshotIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm sm:text-base tracking-tight truncate">
                  {department.name}
                </span>
                {department.code && (
                  <span
                    className={`hidden sm:inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                      isDarkHeader ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {department.code}
                  </span>
                )}
              </div>
              <p className={`text-[11px] font-semibold truncate ${isDarkHeader ? 'text-slate-400' : 'text-slate-500'}`}>
                {preset.tagline}
              </p>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((lnk) => (
              <a
                key={lnk.href}
                href={lnk.href}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                  isDarkHeader
                    ? 'text-slate-300 hover:text-white hover:bg-white/10'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                }`}
              >
                {lnk.label}
              </a>
            ))}
          </nav>

          {/* Desktop Portal & Apply CTAs */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEnquiryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> Enquiry
            </button>
            <Link
              to={`${portalPrefix}/student-login`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold transition-opacity hover:opacity-95 shadow-sm"
              style={{ backgroundColor: themeColor }}
            >
              <LogIn className="w-3.5 h-3.5" /> Student Login
            </Link>
            <Link
              to={`${portalPrefix}/admin-login`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
            >
              <Lock className="w-3.5 h-3.5" /> Admin Login
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className={`lg:hidden p-2 rounded-xl border ${
              isDarkHeader ? 'border-white/15 text-white hover:bg-white/10' : 'border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div
            className={`lg:hidden border-t px-4 py-4 space-y-3 ${
              isDarkHeader ? 'bg-[#070b14] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold ${
                    isDarkHeader ? 'bg-white/5 text-slate-200' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {lnk.label}
                </a>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/20">
              <Link
                to={`${portalPrefix}/student-login`}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white text-xs font-bold"
                style={{ backgroundColor: themeColor }}
              >
                <LogIn className="w-3.5 h-3.5" /> Student Login
              </Link>
              <Link
                to={`${portalPrefix}/admin-login`}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold border border-slate-300"
              >
                <Lock className="w-3.5 h-3.5" /> Admin Login
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section — Tailored Per Unit Visual Identity */}
      <section
        id="top"
        className={`relative overflow-hidden bg-gradient-to-br ${preset.heroGradient} ${
          isDarkHero ? 'text-white border-b border-white/10' : 'text-slate-900 border-b border-slate-200/80'
        }`}
      >
        {/* Department-Specific Full-Bleed Background Image */}
        {(hero.bannerImage || preset.heroBannerFallback) && (
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={fixUrl(hero.bannerImage || preset.heroBannerFallback)}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-center"
              style={{ opacity: Math.min(1, Math.max(0, Number(hero.bannerOpacity ?? 40) / 100)) }}
            />
            <div
              className={`absolute inset-0 ${
                isDarkHero
                  ? 'bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/55'
                  : 'bg-gradient-to-r from-white/95 via-white/80 to-white/45'
              }`}
            />
          </div>
        )}

        {/* Geometric / Grid Background Accent */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={
            preset.heroMode === 'fintech-light'
              ? {
                  backgroundImage:
                    'linear-gradient(to right, rgba(124,58,237,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,0.07) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }
              : preset.heroMode === 'corporate-light'
              ? {
                  backgroundImage:
                    'repeating-linear-gradient(135deg, rgba(5,150,105,0.06) 0px, rgba(5,150,105,0.06) 1px, transparent 1px, transparent 28px)',
                }
              : {
                  backgroundImage: `radial-gradient(circle at 1px 1px, ${preset.dotRgba} 1px, transparent 0)`,
                  backgroundSize: '28px 28px',
                  opacity: 0.45,
                }
          }
        />
        <div
          className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full blur-[130px] opacity-25 pointer-events-none"
          style={{ backgroundColor: themeColor }}
        />
        <div
          className={`absolute -bottom-32 right-0 w-[440px] h-[440px] rounded-full blur-[130px] opacity-20 ${preset.glowClass} pointer-events-none`}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          {/* Split Hero Content + Snapshot Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider shadow-xs ${
                      isDarkHero
                        ? 'bg-white/10 border-white/15 text-white'
                        : 'bg-white border-slate-200'
                    }`}
                    style={!isDarkHero ? { color: themeColor } : undefined}
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    {hero.badge || preset.heroBadgeFallback}
                  </span>
                  {department.code && (
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase ${
                        isDarkHero ? 'bg-white/10 text-slate-200 border border-white/15' : 'bg-slate-900 text-white'
                      }`}
                    >
                      {department.code}
                    </span>
                  )}
                </div>

              <div className="space-y-2.5">
                <h1
                  className={`text-3xl sm:text-5xl lg:text-[52px] font-black tracking-tight leading-[1.08] ${
                    isDarkHero ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {hero.heading || department.name}
                </h1>
                {hero.subheading && (
                  <p
                    className="text-sm sm:text-base font-bold tracking-wide"
                    style={{ color: isDarkHero ? preset.snapAccent : themeColor }}
                  >
                    {hero.subheading}
                  </p>
                )}
              </div>

              <p
                className={`text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed font-normal ${
                  isDarkHero ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {hero.description || about.description || preset.heroDescFallback}
              </p>

              {/* Quick Interactive Unit Track Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {preset.pillars.map((pill, idx) => {
                  const PIcon = pill.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePillarClick(pill.query)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-2xs transition-all cursor-pointer ${
                        isDarkHero
                          ? 'bg-white/[0.08] hover:bg-white/[0.14] border-white/15 text-slate-100'
                          : 'bg-white hover:bg-slate-50 border-slate-200/90 hover:border-slate-300 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <PIcon className="w-3.5 h-3.5" style={{ color: isDarkHero ? preset.snapAccent : themeColor }} />
                      <span>{pill.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={hero.ctaPrimaryLink || '/admission'}
                  className="inline-flex items-center gap-2 px-6 sm:px-7 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg transition-all hover:scale-[1.03]"
                  style={{ background: `linear-gradient(135deg, ${themeColor}, ${preset.accentColor})` }}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{hero.ctaPrimaryText || preset.ctaPrimaryFallback}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#unit-courses"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm shadow-sm border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 transition-all"
                >
                  <BookOpen className="w-4 h-4" style={{ color: themeColor }} />
                  <span>{hero.ctaSecondaryText || preset.ctaSecondaryFallback}</span>
                </a>

                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(true)}
                  className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border font-bold text-sm shadow-xs transition-all cursor-pointer ${
                    isDarkHero
                      ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                      : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  <Phone className="w-4 h-4" style={{ color: isDarkHero ? preset.snapAccent : themeColor }} />
                  <span>Enquire Now</span>
                </button>
              </div>

              {/* Trust Badges Row */}
              <div
                className={`flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t text-xs font-semibold ${
                  isDarkHero ? 'border-white/10 text-slate-300' : 'border-slate-200/90 text-slate-600'
                }`}
              >
                {preset.trustBadges.map((tb, idx) => {
                  const TbIcon = tb.icon;
                  return (
                    <span key={idx} className="inline-flex items-center gap-1.5">
                      <TbIcon
                        className={`w-4 h-4 ${tb.iconColor || ''}`}
                        style={!tb.iconColor ? { color: isDarkHero ? preset.snapAccent : themeColor } : undefined}
                      />
                      {tb.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Right Column (5 cols) — Unit Showcase Card */}
            <div className="lg:col-span-5">
              <div
                className={`rounded-3xl backdrop-blur-xl border p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden ${
                  isDarkHero
                    ? 'bg-white/[0.06] border-white/15 text-white'
                    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-slate-200/70'
                }`}
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ background: `linear-gradient(90deg, ${themeColor}, ${preset.snapAccent}, ${themeColor})` }}
                />

                {/* Card Header */}
                <div
                  className={`flex items-center justify-between gap-3 pb-4 border-b ${
                    isDarkHero ? 'border-white/10' : 'border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0"
                      style={{ background: `linear-gradient(135deg, ${themeColor}, ${preset.snapAccent})` }}
                    >
                      <SnapshotIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: isDarkHero ? preset.snapAccent : themeColor }}
                      >
                        {preset.snapshotLabel}
                      </p>
                      <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                        {department.name}
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
                      isDarkHero
                        ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}
                  >
                    {preset.snapshotStatus}
                  </span>
                </div>

                {/* Live KPI Bento Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{
                      backgroundColor: `${themeColor}14`,
                      borderColor: `${themeColor}30`,
                    }}
                  >
                    <p className="text-2xl font-black" style={{ color: themeColor }}>{courses.length}</p>
                    <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mt-0.5">
                      {preset.kpiCoursesLabel}
                    </p>
                  </div>
                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{
                      backgroundColor: isDarkHero ? 'rgba(255,255,255,0.06)' : `${themeColor}0c`,
                      borderColor: isDarkHero ? 'rgba(255,255,255,0.14)' : `${themeColor}26`,
                    }}
                  >
                    <p className="text-2xl font-black" style={{ color: isDarkHero ? preset.snapAccent : themeColor }}>
                      {partnersCount}
                    </p>
                    <p
                      className={`text-[11px] font-semibold uppercase tracking-wider mt-0.5 ${
                        isDarkHero ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {preset.kpiCentersLabel}
                    </p>
                  </div>
                  {stats.slice(0, 2).map((s, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl border ${
                        isDarkHero
                          ? 'bg-white/[0.04] border-white/10 text-white'
                          : 'bg-slate-50 border-slate-200/80 text-slate-900'
                      }`}
                    >
                      <p className="text-xl font-black">{s.value}</p>
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-wider mt-0.5 ${
                          isDarkHero ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Latest Notices Preview OR Unit Highlights */}
                {notices.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-amber-400" /> Latest Circulars
                      </span>
                      <a
                        href="#unit-notices"
                        className="font-bold hover:underline"
                        style={{ color: isDarkHero ? preset.snapAccent : themeColor }}
                      >
                        View all ({notices.length})
                      </a>
                    </div>
                    {notices.slice(0, 2).map((n, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border text-xs ${
                          isDarkHero ? 'bg-white/[0.05] border-white/10' : 'bg-slate-50 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold line-clamp-1">{n.title}</span>
                          {n.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black uppercase shrink-0">
                              {n.badge}
                            </span>
                          )}
                        </div>
                        {n.description && (
                          <p className={`text-[11px] line-clamp-1 mt-0.5 ${isDarkHero ? 'text-slate-300' : 'text-slate-500'}`}>
                            {n.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="p-4 rounded-2xl border space-y-1.5"
                    style={{
                      backgroundColor: isDarkHero ? 'rgba(255,255,255,0.05)' : `${themeColor}08`,
                      borderColor: isDarkHero ? 'rgba(255,255,255,0.12)' : `${themeColor}28`,
                    }}
                  >
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <FallbackPanelIcon className="w-4 h-4" style={{ color: isDarkHero ? preset.snapAccent : themeColor }} />{' '}
                      {preset.fallbackPanelTitle}
                    </p>
                    <p className={`text-[11px] leading-relaxed ${isDarkHero ? 'text-slate-300' : 'text-slate-600'}`}>
                      {preset.fallbackPanelDesc}
                    </p>
                  </div>
                )}

                {contact.headName && (
                  <div
                    className={`pt-3 border-t flex items-center justify-between text-xs ${
                      isDarkHero ? 'border-white/10' : 'border-slate-100'
                    }`}
                  >
                    <div className={`flex items-center gap-2 ${isDarkHero ? 'text-slate-300' : 'text-slate-600'}`}>
                      <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>
                        <span className="opacity-75">{contact.headRole || 'Coordinator'}:</span>{' '}
                        <strong className={isDarkHero ? 'text-white' : 'text-slate-900'}>{contact.headName}</strong>
                      </span>
                    </div>
                    {contact.phone && (
                      <span className="font-bold" style={{ color: isDarkHero ? preset.snapAccent : themeColor }}>
                        {contact.phone}
                      </span>
                    )}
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
          <span className="text-slate-500">{preset.standardsLabel}</span>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-slate-600">
            {preset.standards.map((std, i) => (
              <span key={i}>{std}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Full Stats Strip */}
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
      <section id="unit-courses" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2.5 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <BookOpen className="w-3.5 h-3.5" /> {preset.catalogBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              {preset.catalogTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              {preset.catalogSubtitle}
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
                placeholder={preset.searchPlaceholder}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-slate-400"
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    courseTrack === tab.key
                      ? 'text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  style={courseTrack === tab.key ? { backgroundColor: themeColor } : undefined}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
            <SnapshotIcon className="w-11 h-11 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-900 text-base mb-1">
              {courses.length === 0 ? preset.emptyTitle : 'No Matching Courses Found'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-5">
              {courses.length === 0
                ? 'Explore our specialized curriculum domains below or browse the full organization course catalog.'
                : 'Try clearing your search filter or switching between Free and Certified Paid tracks.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {(courseSearch || courseTrack !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setCourseSearch('');
                    setCourseTrack('all');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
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
                      style={{ background: `linear-gradient(90deg, ${themeColor}, ${preset.snapAccent})` }}
                    />
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-2 mb-3.5">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg"
                          style={{ backgroundColor: `${themeColor}10`, color: themeColor }}
                        >
                          {course.code || course.category || department.shortLabel || 'Program'}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                            isFree
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-50 text-slate-800 border-slate-200'
                          }`}
                        >
                          {isFree ? 'Free Access' : `₹${price.toLocaleString('en-IN')}`}
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-slate-900 mb-2 group-hover:text-slate-700 transition-colors line-clamp-2">
                        {course.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {course.description ||
                          'Structured industry-aligned training with practical exercises and verifiable certification.'}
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
                        to={`/admission?courseId=${course._id}`}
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
      <section id="unit-about" className="py-14 sm:py-16 bg-white border-y border-slate-200/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-14">
          {/* Bento Grid: About + Highlights */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-white via-slate-50 to-slate-100/80 text-slate-900 border border-slate-200/90 shadow-sm p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
              <div
                className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-[90px] opacity-15 pointer-events-none"
                style={{ backgroundColor: themeColor }}
              />
              <div className="space-y-4 relative z-10">
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border"
                  style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}28`, color: themeColor }}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Why Choose {department.shortLabel || department.name}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                  {about.title || `About ${department.name}`}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {about.description || preset.aboutFallback}
                </p>
              </div>

              {(about.mission || about.vision) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 mt-6 border-t border-slate-200/80 relative z-10">
                  {about.mission && (
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
                      <p className="text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5" style={{ color: themeColor }}>
                        <Target className="w-3.5 h-3.5" /> Mission
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{about.mission}</p>
                    </div>
                  )}
                  {about.vision && (
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1 flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" style={{ color: themeColor }} /> Vision
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{about.vision}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
              {(about.highlights && about.highlights.length > 0
                ? about.highlights
                : preset.defaultHighlights
              ).map((h, i) => {
                const HIcon = iconMap[h.icon] || CheckCircle2;
                return (
                  <div
                    key={i}
                    className="flex-1 p-5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-all flex items-start gap-4"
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

          {/* 4-Step Learning / Career Journey */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
                style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
              >
                <Zap className="w-3.5 h-3.5" /> {preset.journeyBadge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                {preset.journeyHeading}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {preset.journeySteps.map((st, idx) => (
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

      {/* Specialized Domains (Department Services) */}
      {services.length > 0 && (
        <section id="unit-domains" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2.5 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <Layers className="w-3.5 h-3.5" /> Core Curriculum Tracks
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {preset.domainsTitle}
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
        <section id="unit-notices" className="py-14 bg-white border-t border-slate-200/80 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
                style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
              >
                <Bell className="w-3.5 h-3.5" /> Circulars &amp; Announcements
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Official Notice Board</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {notices.map((n, i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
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
        <section id="unit-gallery" className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center mb-8">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}25`, color: themeColor }}
            >
              <ImageIcon className="w-3.5 h-3.5" /> {preset.galleryBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">{preset.galleryTitle}</h2>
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
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200 shadow-xs cursor-pointer"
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

      {/* Modern Light Contact & Enquiry Section */}
      <section id="unit-contact" className="py-16 bg-gradient-to-br from-slate-50 via-white to-slate-100/70 text-slate-900 px-4 sm:px-6 lg:px-8 mt-auto border-t border-slate-200">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border"
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}28`, color: themeColor }}
            >
              <Phone className="w-3.5 h-3.5" /> {preset.helpdeskBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight text-slate-900">
              {preset.helpdeskHeadingPrefix} {department.shortLabel || department.name}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {preset.helpdeskDesc}
            </p>

            <div className="space-y-3 pt-2 text-sm">
              {contact.headName && (
                <div className="flex items-center gap-3 text-slate-700">
                  <UserCheck className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>
                    <strong>{contact.headRole || 'Coordinator'}:</strong> {contact.headName}
                  </span>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Phone className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.phone}</span>
                </div>
              )}
              {contact.email && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Mail className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.email}</span>
                </div>
              )}
              {contact.address && (
                <div className="flex items-center gap-3 text-slate-700">
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.address}</span>
                </div>
              )}
              {contact.officeHours && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Clock className="w-4 h-4 shrink-0" style={{ color: themeColor }} />
                  <span>{contact.officeHours}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200/90">
            <h3 className="text-lg font-extrabold mb-1">{preset.formTitle}</h3>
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Program / Enquiry Details</label>
                <textarea
                  rows="3"
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                  placeholder={preset.messagePlaceholder}
                  className="input-field text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all disabled:opacity-60 cursor-pointer"
                style={{ background: `linear-gradient(135deg, ${themeColor}, ${preset.accentColor})` }}
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Dedicated Light Standalone Unit Footer */}
      <footer className="bg-white text-slate-600 border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-200">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              {department.logo ? (
                <img
                  src={fixUrl(department.logo)}
                  alt={department.name}
                  className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200 p-1 shadow-xs shrink-0"
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ background: `linear-gradient(135deg, ${themeColor}, ${preset.accentColor})` }}
                >
                  <SnapshotIcon className="w-4 h-4" />
                </div>
              )}
              <div>
                <p className="text-sm font-extrabold text-slate-900">Lili Organization</p>
                <p className="text-[11px] text-slate-500">{department.name} · {preset.tagline}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-500 max-w-sm">
              {about.description || preset.seoDescription}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Portals &amp; Quick Links</p>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link to={`${portalPrefix}/student-login`} className="hover:text-slate-950 transition-colors">
                Student Login Portal
              </Link>
              <Link to={`${portalPrefix}/admin-login`} className="hover:text-slate-950 transition-colors">
                Unit Admin Portal
              </Link>
              <Link to="/admission" className="hover:text-slate-950 transition-colors">
                Online Admission Form
              </Link>
              <Link to="/verify-certificate" className="hover:text-slate-950 transition-colors">
                Verify Certificate
              </Link>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Sister Units &amp; Parent Portal</p>
            <div className="flex flex-wrap gap-1.5">
              {otherDepartments.map((od) => {
                const OdIcon = iconMap[od.icon] || Building;
                return (
                  <Link
                    key={od._id || od.slug}
                    to={`/department/${od.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-[11px] font-semibold text-slate-700 hover:text-slate-950 transition-colors"
                  >
                    <OdIcon className="w-3 h-3" style={{ color: od.themeColor || themeColor }} />
                    {od.slug === 'skill-development-programs' ? 'Lili Organization' : (od.shortLabel || od.name)}
                  </Link>
                );
              })}
            </div>
            <div className="pt-1">
              {isSubdomainHost ? (
                <a
                  href={mainSiteUrl('/')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-950"
                >
                  Main Website: Lili Organization <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-950"
                >
                  Main Website: Lili Organization <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} Lili Organization. All rights reserved.</p>
          <p>{department.name} · Lili Organization</p>
        </div>
      </footer>

      {/* Floating Namaskar Counselor + Enquiry Button (Same as Main Website) */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[999] flex flex-col items-end no-print">
        <div className="relative z-0 flex flex-col items-end -mb-6 sm:-mb-8 mr-0.5 sm:mr-2">
          <button
            type="button"
            onClick={() => setEnquiryModalOpen(true)}
            className="mb-1 mr-1 px-3 py-1.5 rounded-2xl bg-white text-slate-900 border border-indigo-200 shadow-lg text-[11px] font-extrabold whitespace-nowrap relative flex items-center gap-1.5 animate-ticker-float cursor-pointer"
          >
            <span className="text-sm leading-none">🙏</span>
            <span className="min-w-[132px] text-left">
              {tickerText}
              <span className="inline-block w-[1.5px] h-3 bg-indigo-600 align-middle ml-0.5 animate-typing-cursor" />
            </span>
            <div className="w-2.5 h-2.5 bg-white border-r border-b border-indigo-200 rotate-45 absolute -bottom-1.5 right-8 sm:right-10" />
          </button>

          <button
            type="button"
            onClick={() => setEnquiryModalOpen(true)}
            className="cursor-pointer focus:outline-none relative"
            title="Namaste! May I help you? Click to Enquire!"
          >
            <img
              src="/mascot-female.png"
              alt="Admission Counselor"
              className="w-20 h-24 sm:w-28 sm:h-32 object-contain object-bottom drop-shadow-[0_10px_18px_rgba(15,23,42,0.22)] select-none pointer-events-none"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          </button>
        </div>

        <div className="relative z-10 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setEnquiryModalOpen(true)}
            className="hidden sm:flex relative bg-slate-900/95 hover:bg-slate-900 text-white text-[11px] font-black uppercase tracking-widest px-3.5 py-2.5 rounded-xl shadow-2xl border border-slate-800/80 backdrop-blur-md items-center gap-1.5 select-none cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Enquiry here</span>
            <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-3 bg-slate-900/95 border-r border-t border-slate-800/80 rotate-45" />
          </button>

          <button
            type="button"
            onClick={() => setEnquiryModalOpen(true)}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-colors duration-200 cursor-pointer border border-white/20"
            style={{ backgroundColor: themeColor }}
            title="Make an Enquiry"
          >
            <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Department Enquiry Modal (Matches Main Website Style with Pre-Selected Department Courses) */}
      {enquiryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 text-white text-center relative" style={{ backgroundColor: themeColor }}>
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(false)}
                className="absolute right-4 top-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg text-sm transition-all"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-lg font-black">{department.name} — Admission Enquiry</h3>
              <p className="text-xs opacity-90 mt-0.5">Fill out your details to get instant counseling</p>
            </div>

            <form
              onSubmit={async (e) => {
                await onInquirySubmit(e);
                setEnquiryModalOpen(false);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Candidate Name *</label>
                <input
                  type="text"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Amit Kumar"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={inquiryForm.phone}
                    onChange={(e) => setInquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="e.g. 9876543210"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Email Address</label>
                  <input
                    type="email"
                    value={inquiryForm.email}
                    onChange={(e) => setInquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. amit@example.com"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Program / Course *</label>
                <select
                  required
                  value={inquiryForm.service || deptProgramOptions[0] || ''}
                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, service: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                >
                  {deptProgramOptions.map((prog, idx) => (
                    <option key={`${prog}-${idx}`} value={prog}>{prog}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Message / Questions</label>
                <textarea
                  rows="2"
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder={preset.messagePlaceholder}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-lg hover:opacity-95 transition-all disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: themeColor }}
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
