const express = require('express');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Partner = require('../models/Partner');
const { protect, superAdminOnly } = require('../middleware/auth');

const router = express.Router();

const makeSlug = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const LEGACY_DEFAULT_SLUGS = new Set([
  'computer-it-training',
  'paramedical-training',
  'health-yoga-training',
  'skill-development-projects',
  'stock-market-finance',
  'ug-pg-courses',
  'competitive-coaching',
]);

const DEFAULT_DEPARTMENTS = [
  {
    name: "Stock Master's Academy",
    slug: 'stock-masters-academy',
    shortLabel: "Stock Master's Academy",
    code: 'UNIT-SMA',
    centerTypeMatch: 'Stock Market & Finance',
    icon: 'trending',
    themeColor: '#7c3aed',
    order: 1,
    hero: {
      badge: 'Financial Markets & Trading Unit',
      heading: "Stock Master's Academy",
      subheading: 'Technical Analysis • Fundamental Research • Price Action • Risk Management',
      description: 'Structured capital market education covering equity analysis, charting tools, derivatives concepts, and disciplined risk management.',
      bannerImage: '/images/stock-candlestick-hero.jpg',
      ctaPrimaryText: 'Apply for Admission',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Market Modules', value: '10+', icon: 'trending' },
      { label: 'Charting Labs', value: 'Live', icon: 'monitor' },
      { label: 'Risk Discipline', value: '100%', icon: 'shield' },
      { label: 'Learners Trained', value: '2,500+', icon: 'users' },
    ],
    about: {
      title: "About Stock Master's Academy",
      description: 'Provides educational training in stock markets, candlestick charting, financial statement reading, and disciplined portfolio literacy.',
      mission: 'Promote informed, risk-aware financial literacy without misleading promises.',
      vision: 'Empower learners with analytical clarity across equity and financial domains.',
      highlights: [
        { icon: 'trending', title: 'Charting & Price Action', description: 'Step-by-step technical analysis, trend structure, and indicator education.' },
        { icon: 'shield', title: 'Risk & Capital Discipline', description: 'Focus on position sizing, psychology, and SEBI educational compliance.' },
        { icon: 'book', title: 'Fundamental Valuation', description: 'Practical foundation in company financials and market mechanics.' },
      ],
    },
    services: [
      {
        title: 'Stock Market & Technical Analysis',
        duration: '2 - 6 Months',
        description: 'Educational modules on equity markets, technical charts, and fundamental research.',
        topics: ['Market Mechanics', 'Candlestick Patterns', 'Financial Statements', 'Risk Management'],
      },
    ],
  },
  {
    name: 'Excel Skill Development Center',
    slug: 'excel-skill-development-center',
    shortLabel: 'Excel Skill Development Center',
    code: 'UNIT-ESDC',
    centerTypeMatch: 'Skill Development Projects',
    icon: 'briefcase',
    themeColor: '#2563eb',
    order: 2,
    hero: {
      badge: 'IT & Vocational Skill Unit',
      heading: 'Excel Skill Development Center',
      subheading: 'Computer & IT • Tally Prime GST • Vocational Trades • Govt Skill Programs',
      description: 'Industry-aligned computer education, modern practical labs, vocational skill trades, and job-ready certification programs.',
      ctaPrimaryText: 'Apply for Skill Training',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Skill Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Skill Programs', value: '25+', icon: 'briefcase' },
      { label: 'Practical Labs', value: '100%', icon: 'monitor' },
      { label: 'Partner Centers', value: '50+', icon: 'building' },
      { label: 'Certified Youth', value: '8,000+', icon: 'users' },
    ],
    about: {
      title: 'About Excel Skill Development Center',
      description: 'Equips students and youth with practical digital literacy, Tally & accounting, software tools, and vocational trade skills for employment and self-reliance.',
      mission: 'Enable sustainable livelihoods through practical, demand-driven skill education.',
      vision: 'Build a skilled, job-ready workforce across every community.',
      highlights: [
        { icon: 'monitor', title: 'Hands-On Lab Practice', description: 'Dedicated practical lab sessions and real-world project workflows.' },
        { icon: 'award', title: 'Govt & ISO Aligned', description: 'Verifiable certifications recognized for jobs and entrepreneurship.' },
        { icon: 'building', title: 'Pan-India Centers', description: 'Delivered seamlessly through verified training partner centers.' },
      ],
    },
    services: [
      {
        title: 'Computer Applications & Office Automation',
        duration: '3 - 12 Months',
        description: 'DCA, ADCA, MS Office, Tally Prime with GST, and web/software foundations.',
        topics: ['MS Office & Excel', 'Tally Prime GST', 'Web & IT Basics', 'Practical Labs'],
      },
      {
        title: 'Vocational & Entrepreneurship Trades',
        duration: '3 - 6 Months',
        description: 'Practical trade workshops designed for workplace readiness and micro-enterprise setup.',
        topics: ['Trade Workshops', 'Workplace Safety', 'Soft Skills', 'Self-Employment'],
      },
    ],
  },
  {
    name: 'Lili Allied Health Center',
    slug: 'lili-allied-health-center',
    shortLabel: 'Lili Allied Health Center',
    code: 'UNIT-LAHC',
    centerTypeMatch: 'Paramedical Training',
    icon: 'heart',
    themeColor: '#dc2626',
    order: 3,
    hero: {
      badge: 'Allied Health & Paramedical Unit',
      heading: 'Lili Allied Health Center',
      subheading: 'Paramedical Sciences • Medical Lab Tech • Nursing Assistance • Health & Wellness',
      description: 'Practical healthcare, diagnostic lab, and allied health training preparing compassionate professionals for hospitals, clinics, and wellness centers.',
      ctaPrimaryText: 'Apply for Allied Health',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Health Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Health Programs', value: '15+', icon: 'heart' },
      { label: 'Lab Practicals', value: '100%', icon: 'shield' },
      { label: 'Clinical Tie-Ups', value: '40+', icon: 'building' },
      { label: 'Health Alumni', value: '3,000+', icon: 'users' },
    ],
    about: {
      title: 'About Lili Allied Health Center',
      description: 'Dedicated to building competent paramedical technicians, nursing care assistants, and wellness practitioners through structured theory and clinical lab practice.',
      mission: 'Strengthen community healthcare with well-trained allied health personnel.',
      vision: 'Set high standards in allied health education and ethical clinical support.',
      highlights: [
        { icon: 'heart', title: 'Clinical Diagnostics Lab', description: 'Training on microscopes, centrifuges, hematology, and pathology workflows.' },
        { icon: 'users', title: 'Experienced Faculty', description: 'Guided by qualified healthcare educators and clinical mentors.' },
        { icon: 'award', title: 'Structured Certification', description: 'Curriculum aligned with allied healthcare and wellness standards.' },
      ],
    },
    services: [
      {
        title: 'Medical Laboratory & Diagnostic Technology',
        duration: '1 - 2 Years',
        description: 'Hands-on pathology, biochemistry, microbiology, and diagnostic testing procedures.',
        topics: ['Anatomy & Physiology', 'Hematology', 'Clinical Biochemistry', 'Pathology Lab'],
      },
      {
        title: 'Patient Care & Holistic Health',
        duration: '6 - 12 Months',
        description: 'Bedside patient assistance, emergency first aid, and preventive wellness training.',
        topics: ['Patient Care', 'First Aid & Emergency', 'Hospital Hygiene', 'Preventive Wellness'],
      },
    ],
  },
  {
    name: 'Career & Placement',
    slug: 'career-placement',
    shortLabel: 'Career & Placement',
    code: 'UNIT-CP',
    centerTypeMatch: 'Career & Placement',
    icon: 'target',
    themeColor: '#059669',
    order: 4,
    hero: {
      badge: 'Placement & Career Guidance Unit',
      heading: 'Career & Placement Cell',
      subheading: 'Job Drives • Interview Preparation • Resume Building • Corporate Tie-Ups',
      description: 'Dedicated career mentorship, employer tie-ups, campus placement drives, and internship support connecting trained graduates with hiring organizations.',
      ctaPrimaryText: 'Register for Placement',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Opportunities',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Hiring Partners', value: '200+', icon: 'building' },
      { label: 'Placement Drives', value: 'Regular', icon: 'target' },
      { label: 'Interview Prep', value: '1-on-1', icon: 'users' },
      { label: 'Career Support', value: '100%', icon: 'award' },
    ],
    about: {
      title: 'About Career & Placement Unit',
      description: 'Bridges the gap between classroom training and real employment through mock interviews, soft-skill grooming, corporate referrals, and job fairs.',
      mission: 'Help every skilled learner transition confidently into meaningful employment or entrepreneurship.',
      vision: 'Be the most trusted placement and career acceleration network for vocational graduates.',
      highlights: [
        { icon: 'target', title: 'Campus Job Fairs', description: 'Regular recruitment drives with regional and national employers.' },
        { icon: 'users', title: 'Interview & Resume Clinic', description: 'Personalized mock interviews, CV review, and workplace readiness.' },
        { icon: 'briefcase', title: 'Internship Pathways', description: 'Practical on-the-job exposure across IT, healthcare, finance, and services.' },
      ],
    },
    services: [
      {
        title: 'Placement Readiness & Corporate Connect',
        duration: 'Ongoing Support',
        description: 'End-to-end interview coaching, employer matching, and career counselling.',
        topics: ['Resume Building', 'Mock Interviews', 'Communication Skills', 'Employer Referrals'],
      },
    ],
  },
  {
    name: 'Skill Development Programs',
    slug: 'skill-development-programs',
    shortLabel: 'Skill Development Programs',
    code: 'UNIT-SDP',
    centerTypeMatch: 'Skill Development Programs',
    icon: 'award',
    themeColor: '#ea580c',
    order: 5,
    showInHero: false,
    hero: {
      badge: 'Govt & Industry Skill Projects Unit',
      heading: 'Skill Development Programs',
      subheading: 'NSDC & PMKVY Aligned • Short-Term Skilling • RPL • Self-Employment Trades',
      description: 'Dedicated unit for structured national & state skill development schemes, trade certifications, entrepreneurship training, and employment-linked skilling.',
      ctaPrimaryText: 'Apply for Skill Program',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Skill Schemes',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Skill Trades', value: '30+', icon: 'award' },
      { label: 'Practical Training', value: '100%', icon: 'monitor' },
      { label: 'Project Batches', value: 'Active', icon: 'rocket' },
      { label: 'Youth Trained', value: '5,000+', icon: 'users' },
    ],
    about: {
      title: 'About Skill Development Programs',
      description: 'Implements employment-linked vocational projects, short-term skill training, Recognition of Prior Learning (RPL), and community empowerment drives across urban and rural centers.',
      mission: 'Deliver accessible, NSQF-aligned skill development programs that create measurable livelihoods.',
      vision: 'Empower youth and women with industry-certified vocational competencies across India.',
      highlights: [
        { icon: 'award', title: 'NSQF & NSDC Aligned', description: 'Structured trade modules designed around national occupational standards.' },
        { icon: 'rocket', title: 'Project & Scheme Execution', description: 'End-to-end batch mobilization, biometric/lab training, and assessment readiness.' },
        { icon: 'briefcase', title: 'Livelihood & Self-Employment', description: 'Supports wage employment and micro-enterprise setup for trained candidates.' },
      ],
    },
    services: [
      {
        title: 'Short-Term Skilling & Govt Projects',
        duration: '2 - 6 Months',
        description: 'Domain-specific vocational batches with practical workshops, soft skills, and assessment preparation.',
        topics: ['Trade Practicals', 'Employability Skills', 'Digital Literacy', 'Assessment Prep'],
      },
      {
        title: 'RPL & Entrepreneurship Development',
        duration: '1 - 3 Months',
        description: 'Upskilling, certification for experienced workers, and micro-business readiness.',
        topics: ['Skill Certification', 'Workplace Safety', 'Financial Literacy', 'Enterprise Setup'],
      },
    ],
  },
];

const CANONICAL_SLUGS = new Set([
  'stock-masters-academy',
  'excel-skill-development-center',
  'lili-allied-health-center',
  'career-placement',
  'skill-development-programs',
]);

const ensureDefaultDepartments = async () => {
  const existing = await Department.find().select('slug').lean();
  if (existing.length === 0) {
    try {
      await Department.insertMany(DEFAULT_DEPARTMENTS, { ordered: false });
    } catch (e) {
      // Ignore duplicate key races on startup
    }
    return;
  }

  const existingSlugs = new Set(existing.map((d) => d.slug));
  const hasCanonical = existing.some((d) => CANONICAL_SLUGS.has(d.slug));
  if (!hasCanonical) {
    await Department.deleteMany({ slug: { $in: Array.from(LEGACY_DEFAULT_SLUGS) } });
    try {
      await Department.insertMany(DEFAULT_DEPARTMENTS, { ordered: false });
    } catch (e) {
      // Ignore duplicate key races
    }
    return;
  }

  // Ensure the newly added 5th unit (Skill Development Programs) exists on upgraded DBs
  if (!existingSlugs.has('skill-development-programs')) {
    const sdp = DEFAULT_DEPARTMENTS.find((d) => d.slug === 'skill-development-programs');
    if (sdp) {
      try {
        await Department.create(sdp);
      } catch (e) {
        // Ignore duplicate key race
      }
    }
  }
};

// Public: get all active departments (for Hero unit buttons & public navigation)
router.get('/public', async (req, res) => {
  try {
    await ensureDefaultDepartments();
    const departments = await Department.find({ isActive: true })
      .sort({ order: 1, name: 1 })
      .select('name slug shortLabel code centerTypeMatch icon logo themeColor order showInHero hero.badge hero.subheading')
      .lean();
    res.json({ success: true, departments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Public: get single active department homepage by slug + matched courses & partner centers
router.get('/public/:slug', async (req, res) => {
  try {
    await ensureDefaultDepartments();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const department = await Department.findOne({ slug, isActive: true }).lean();
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const matchName = department.centerTypeMatch || department.name;
    const [courses, partnersCount, otherDepartments] = await Promise.all([
      Course.find({
        isActive: true,
        approvalStatus: 'approved',
        $or: [
          { unitScope: slug },
          { centerType: { $in: [matchName, department.name] } },
        ],
      })
        .sort({ displayOrder: 1, enrolledCount: -1, createdAt: -1 })
        .select('name code description duration durationMonths fee salePrice originalPrice isFree badge category centerType image level rating enrolledCount')
        .lean(),
      Partner.countDocuments({
        status: 'active',
        centerType: { $in: [matchName, department.name] },
      }),
      Department.find({ isActive: true, _id: { $ne: department._id } })
        .sort({ order: 1, name: 1 })
        .select('name slug shortLabel icon themeColor')
        .lean(),
    ]);

    res.json({
      success: true,
      department,
      courses,
      partnersCount,
      otherDepartments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SuperAdmin: list all departments with live counts
router.get('/', protect, superAdminOnly, async (req, res) => {
  try {
    await ensureDefaultDepartments();
    const departments = await Department.find().sort({ order: 1, name: 1 }).lean();

    const courseCountsAgg = await Course.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$centerType', count: { $sum: 1 } } },
    ]);
    const partnerCountsAgg = await Partner.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$centerType', count: { $sum: 1 } } },
    ]);

    const courseMap = Object.fromEntries(courseCountsAgg.map(x => [x._id, x.count]));
    const partnerMap = Object.fromEntries(partnerCountsAgg.map(x => [x._id, x.count]));

    const enriched = departments.map(d => {
      const key = d.centerTypeMatch || d.name;
      return {
        ...d,
        courseCount: courseMap[key] || 0,
        partnerCount: partnerMap[key] || 0,
      };
    });

    res.json({ success: true, departments: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SuperAdmin: get single department detail + linked courses & partners
router.get('/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const department = await Department.findById(req.params.id).lean();
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    const key = department.centerTypeMatch || department.name;
    const [courses, partners] = await Promise.all([
      Course.find({ centerType: { $in: [key, department.name] } })
        .sort({ displayOrder: 1, createdAt: -1 })
        .select('name code duration fee salePrice isFree isActive approvalStatus category centerType')
        .lean(),
      Partner.find({ centerType: { $in: [key, department.name] } })
        .sort({ createdAt: -1 })
        .select('instituteName franchiseId slug city state status centerType')
        .lean(),
    ]);

    res.json({ success: true, department, courses, partners });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SuperAdmin: create department
router.post('/', protect, superAdminOnly, async (req, res) => {
  try {
    const {
      name,
      slug,
      shortLabel,
      code,
      centerTypeMatch,
      icon,
      themeColor,
      order,
      isActive,
      showInHero,
      hero,
      stats,
      about,
      services,
      notices,
      gallery,
      contact,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Department name is required' });
    }

    const cleanName = String(name).trim();
    const finalSlug = makeSlug(slug || cleanName);
    if (!finalSlug) {
      return res.status(400).json({ success: false, message: 'Valid department slug is required' });
    }

    const existing = await Department.findOne({ $or: [{ name: cleanName }, { slug: finalSlug }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A department with this name or slug already exists' });
    }

    const total = await Department.countDocuments();

    const department = await Department.create({
      name: cleanName,
      slug: finalSlug,
      shortLabel: shortLabel || cleanName,
      code: code || `UNIT-${total + 1}`,
      centerTypeMatch: centerTypeMatch !== undefined ? centerTypeMatch : cleanName,
      icon: icon || 'book',
      themeColor: themeColor || '#2563eb',
      order: order !== undefined ? Number(order) : total + 1,
      isActive: isActive !== false,
      showInHero: showInHero !== false,
      hero: {
        badge: hero?.badge || 'Organization Unit',
        heading: hero?.heading || `${cleanName} Department`,
        subheading: hero?.subheading || 'Specialized Programs, Training & Department Operations',
        description: hero?.description || `Explore courses, services, circulars, and admissions managed under ${cleanName}.`,
        bannerImage: hero?.bannerImage || '',
        ctaPrimaryText: hero?.ctaPrimaryText || 'Apply for Admission',
        ctaPrimaryLink: hero?.ctaPrimaryLink || '/admission',
        ctaSecondaryText: hero?.ctaSecondaryText || 'Explore Courses',
        ctaSecondaryLink: hero?.ctaSecondaryLink || '/courses',
      },
      stats: Array.isArray(stats) ? stats : [],
      about: about || {
        title: `About ${cleanName}`,
        description: `Dedicated department managing curriculum, training standards, and learner support for ${cleanName}.`,
      },
      services: Array.isArray(services) ? services : [],
      notices: Array.isArray(notices) ? notices : [],
      gallery: Array.isArray(gallery) ? gallery : [],
      contact: contact || {},
    });

    res.status(201).json({ success: true, department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SuperAdmin: update department (full or partial)
router.put('/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const allowed = [
      'name', 'slug', 'shortLabel', 'code', 'centerTypeMatch', 'icon', 'themeColor',
      'order', 'isActive', 'showInHero', 'hero', 'stats', 'about', 'services',
      'notices', 'gallery', 'contact',
    ];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        if (field === 'slug') {
          const cleaned = makeSlug(req.body.slug);
          if (!cleaned) {
            return res.status(400).json({ success: false, message: 'Invalid slug' });
          }
          const dup = await Department.findOne({ slug: cleaned, _id: { $ne: department._id } });
          if (dup) {
            return res.status(400).json({ success: false, message: 'Another department already uses this slug' });
          }
          department.slug = cleaned;
        } else if (field === 'name') {
          const cleanedName = String(req.body.name).trim();
          const dup = await Department.findOne({ name: cleanedName, _id: { $ne: department._id } });
          if (dup) {
            return res.status(400).json({ success: false, message: 'Another department already uses this name' });
          }
          department.name = cleanedName;
        } else if (field === 'hero' || field === 'about' || field === 'contact') {
          department[field] = {
            ...(department[field]?.toObject ? department[field].toObject() : department[field]),
            ...req.body[field],
          };
        } else {
          department[field] = req.body[field];
        }
      }
    }

    await department.save();
    res.json({ success: true, department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SuperAdmin: delete department
router.delete('/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const deleted = await Department.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    res.json({ success: true, message: 'Department deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
