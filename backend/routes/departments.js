const express = require('express');
const Department = require('../models/Department');
const CenterType = require('../models/CenterType');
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

const DEFAULT_DEPARTMENTS = [
  {
    name: 'Computer & IT Training',
    slug: 'computer-it-training',
    shortLabel: 'Computer & IT',
    code: 'UNIT-IT',
    centerTypeMatch: 'Computer & IT Training',
    icon: 'monitor',
    themeColor: '#2563eb',
    order: 1,
    hero: {
      badge: 'IT & Software Unit',
      heading: 'Computer & IT Training Department',
      subheading: 'Software Development • Tally Prime GST • Office Automation • AI & Data Skills',
      description: 'Industry-aligned computer education, modern practical labs, coding bootcamps, and government-recognized IT certifications.',
      ctaPrimaryText: 'Apply for IT Admission',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Browse IT Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'IT Modules', value: '25+', icon: 'monitor' },
      { label: 'Practical Labs', value: '100%', icon: 'zap' },
      { label: 'Placement Support', value: '85%', icon: 'briefcase' },
      { label: 'Certified Alumni', value: '5,000+', icon: 'users' },
    ],
    about: {
      title: 'About Computer & IT Unit',
      description: 'Our Computer & IT department equips students with practical digital literacy, financial accounting software, full-stack web development, and modern programming skills.',
      mission: 'Bridge the digital divide with job-ready IT training across urban and rural centers.',
      vision: 'Build skilled technology professionals and self-reliant digital entrepreneurs.',
      highlights: [
        { icon: 'monitor', title: 'Hands-On Lab Practice', description: 'Dedicated 1:1 computer lab sessions for every enrolled student.' },
        { icon: 'award', title: 'ISO & Govt Aligned', description: 'Verifiable certificates accepted for office and technical roles.' },
        { icon: 'briefcase', title: 'Career & Freelance Prep', description: 'Live project portfolios, resume guidance, and placement drives.' },
      ],
    },
    services: [
      {
        title: 'Diploma & Office Automation (DCA / ADCA)',
        duration: '6 - 12 Months',
        description: 'Complete computer fundamentals, MS Office, internet productivity, and desktop publishing.',
        topics: ['Computer Fundamentals', 'MS Word & Excel', 'PowerPoint', 'Internet & Email', 'Tally Prime'],
      },
      {
        title: 'Software & Web Development',
        duration: '4 - 12 Months',
        description: 'Modern programming, responsive websites, database design, and full-stack projects.',
        topics: ['HTML/CSS/JS', 'React & Node.js', 'Python Programming', 'SQL Databases'],
      },
    ],
  },
  {
    name: 'Paramedical Training',
    slug: 'paramedical-training',
    shortLabel: 'Paramedical',
    code: 'UNIT-MED',
    centerTypeMatch: 'Paramedical Training',
    icon: 'heart',
    themeColor: '#dc2626',
    order: 2,
    hero: {
      badge: 'Healthcare & Clinical Unit',
      heading: 'Paramedical & Allied Health Department',
      subheading: 'Medical Lab Tech • Nursing Care • Diagnostic Support • Emergency First Aid',
      description: 'Practical healthcare and diagnostic training preparing compassionate allied health professionals for hospitals, clinics, and diagnostic labs.',
      ctaPrimaryText: 'Apply for Paramedical',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Healthcare Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Clinical Programs', value: '15+', icon: 'heart' },
      { label: 'Lab Practicals', value: '100%', icon: 'shield' },
      { label: 'Hospital Tie-Ups', value: '40+', icon: 'building' },
      { label: 'Healthcare Alumni', value: '3,000+', icon: 'users' },
    ],
    about: {
      title: 'About Paramedical Department',
      description: 'Dedicated to building competent paramedical technicians and patient-care assistants through structured classroom theory and clinical lab demonstrations.',
      mission: 'Strengthen community healthcare with well-trained diagnostic and patient-care staff.',
      vision: 'Set high standards in allied health education and ethical clinical practice.',
      highlights: [
        { icon: 'heart', title: 'Clinical Diagnostics Lab', description: 'Training on microscopes, centrifuges, hematology, and pathology procedures.' },
        { icon: 'users', title: 'Medical Faculty', description: 'Guided by experienced healthcare educators and practitioners.' },
        { icon: 'award', title: 'Recognized Certification', description: 'Structured syllabus aligned with national healthcare skill standards.' },
      ],
    },
    services: [
      {
        title: 'Medical Laboratory Technology (DMLT / CMLT)',
        duration: '1 - 2 Years',
        description: 'Hands-on diagnostic pathology, biochemistry, microbiology, and sample testing workflows.',
        topics: ['Anatomy & Physiology', 'Hematology', 'Clinical Biochemistry', 'Pathology Lab'],
      },
      {
        title: 'Nursing & Patient Care Assistance',
        duration: '6 - 12 Months',
        description: 'Essential bedside nursing care, vital monitoring, and hospital ward assistance.',
        topics: ['Patient Care', 'First Aid & Trauma', 'Hospital Hygiene', 'Pharmacology Basics'],
      },
    ],
  },
  {
    name: 'Health & Yoga Training',
    slug: 'health-yoga-training',
    shortLabel: 'Health & Yoga',
    code: 'UNIT-YOGA',
    centerTypeMatch: 'Health & Yoga Training',
    icon: 'sparkles',
    themeColor: '#059669',
    order: 3,
    hero: {
      badge: 'Wellness & Yoga Unit',
      heading: 'Health, Yoga & Naturopathy Department',
      subheading: 'Yoga Teacher Training • Pranayama • Naturopathy • Holistic Wellness',
      description: 'Authentic yoga science, therapeutic asanas, mindfulness, and holistic lifestyle training for aspiring wellness instructors and therapists.',
      ctaPrimaryText: 'Join Yoga Program',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Yoga Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Wellness Tracks', value: '10+', icon: 'sparkles' },
      { label: 'Daily Practice', value: 'Live', icon: 'zap' },
      { label: 'Certified Coaches', value: '1,200+', icon: 'users' },
      { label: 'Holistic Focus', value: '100%', icon: 'heart' },
    ],
    about: {
      title: 'About Health & Yoga Unit',
      description: 'Combining traditional yogic wisdom with modern anatomy and wellness coaching to prepare certified yoga trainers and naturopathy guides.',
      mission: 'Promote preventive health and mental wellbeing through certified yoga educators.',
      vision: 'Create community wellness leaders across schools, studios, and healthcare centers.',
      highlights: [
        { icon: 'sparkles', title: 'Asana & Pranayama Mastery', description: 'Structured posture alignment, breathing science, and meditation methods.' },
        { icon: 'heart', title: 'Therapeutic Yoga', description: 'Tailored routines for lifestyle disorders, posture, and stress relief.' },
        { icon: 'award', title: 'Instructor Certification', description: 'Teaching methodology to lead group classes and personal coaching.' },
      ],
    },
    services: [
      {
        title: 'Yoga Teacher & Wellness Certification',
        duration: '3 - 12 Months',
        description: 'Comprehensive training in yoga philosophy, anatomy, asanas, and class instruction.',
        topics: ['Hatha & Ashtanga Basics', 'Pranayama & Dhyana', 'Yogic Anatomy', 'Diet & Naturopathy'],
      },
    ],
  },
  {
    name: 'Skill Development Projects',
    slug: 'skill-development-projects',
    shortLabel: 'Skill Projects',
    code: 'UNIT-SKILL',
    centerTypeMatch: 'Skill Development Projects',
    icon: 'briefcase',
    themeColor: '#d97706',
    order: 4,
    hero: {
      badge: 'Vocational & Govt Projects Unit',
      heading: 'Skill Development Projects Department',
      subheading: 'NSDC & Skill India Aligned • Vocational Trades • Self-Employment Training',
      description: 'Empowering youth and women with practical vocational trades, entrepreneurship support, and government-aligned skill certification projects.',
      ctaPrimaryText: 'Apply for Skill Training',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Skill Programs',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Vocational Trades', value: '18+', icon: 'briefcase' },
      { label: 'Partner Centers', value: '50+', icon: 'building' },
      { label: 'Job Fairs', value: 'Regular', icon: 'target' },
      { label: 'Trained Youth', value: '8,000+', icon: 'users' },
    ],
    about: {
      title: 'About Skill Development Unit',
      description: 'Focused on execution of vocational skill projects, technical trade workshops, and livelihood programs across partner training centers.',
      mission: 'Enable sustainable livelihoods through practical, demand-driven trade skills.',
      vision: 'Support Atmanirbhar skilled workforce development nationwide.',
      highlights: [
        { icon: 'briefcase', title: 'Trade Workshops', description: 'Practical hands-on equipment training for real workplace readiness.' },
        { icon: 'target', title: 'Entrepreneurship Guidance', description: 'Support for starting micro-enterprises and self-employment units.' },
        { icon: 'building', title: 'Pan-India Execution', description: 'Delivered seamlessly through verified training partner centers.' },
      ],
    },
    services: [
      {
        title: 'Technical & Vocational Trade Programs',
        duration: '3 - 6 Months',
        description: 'Hands-on vocational certifications across electrical, fashion, retail, and service trades.',
        topics: ['Practical Trade Skills', 'Workplace Safety', 'Soft Skills', 'Entrepreneurship'],
      },
    ],
  },
  {
    name: 'Stock Market & Finance',
    slug: 'stock-market-finance',
    shortLabel: 'Stock Market',
    code: 'UNIT-FIN',
    centerTypeMatch: 'Stock Market & Finance',
    icon: 'trending',
    themeColor: '#7c3aed',
    order: 5,
    hero: {
      badge: 'Financial Literacy & Markets Unit',
      heading: 'Stock Market & Finance Department',
      subheading: 'Technical Analysis • Fundamental Research • Risk Management • Financial Literacy',
      description: 'Structured financial market education covering equity analysis, charting tools, derivatives concepts, and disciplined risk management.',
      ctaPrimaryText: 'Enroll in Finance',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Finance Courses',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Market Modules', value: '8+', icon: 'trending' },
      { label: 'Live Chart Labs', value: 'Weekly', icon: 'monitor' },
      { label: 'Risk Focus', value: '100%', icon: 'shield' },
      { label: 'Learners Trained', value: '2,500+', icon: 'users' },
    ],
    about: {
      title: 'About Stock Market & Finance Unit',
      description: 'Provides purely educational training in capital markets, price-action charting, balance sheet reading, and disciplined portfolio literacy.',
      mission: 'Promote informed, risk-aware financial education without misleading promises.',
      vision: 'Empower learners with analytical clarity in equity and financial domains.',
      highlights: [
        { icon: 'trending', title: 'Charting & Price Action', description: 'Step-by-step candlestick, trend, and indicator education.' },
        { icon: 'shield', title: 'Risk & Capital Discipline', description: 'Emphasis on position sizing, psychology, and SEBI educational compliance.' },
        { icon: 'book', title: 'Accounting & Taxation Link', description: 'Integrated foundation in financial statements and taxation.' },
      ],
    },
    services: [
      {
        title: 'Capital Markets & Technical Analysis',
        duration: '2 - 6 Months',
        description: 'Educational modules on equity markets, technical charts, and fundamental valuation.',
        topics: ['Market Mechanics', 'Candlestick Patterns', 'Financial Statements', 'Risk Management'],
      },
    ],
  },
  {
    name: 'UG & PG Courses',
    slug: 'ug-pg-courses',
    shortLabel: 'UG & PG',
    code: 'UNIT-ACAD',
    centerTypeMatch: 'UG & PG Courses',
    icon: 'graduation',
    themeColor: '#0891b2',
    order: 6,
    hero: {
      badge: 'Higher Education Unit',
      heading: 'UG & PG Academic Guidance Department',
      subheading: 'Degree Counselling • Academic Support • Career Pathways • Exam Preparation',
      description: 'Comprehensive academic counseling and structured support for undergraduate and postgraduate degree learners across multiple streams.',
      ctaPrimaryText: 'Apply for Guidance',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'View Programs',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Academic Streams', value: '12+', icon: 'book' },
      { label: 'Study Support', value: 'Dedicated', icon: 'users' },
      { label: 'Mentorship', value: '1-on-1', icon: 'compass' },
      { label: 'Guided Learners', value: '4,000+', icon: 'award' },
    ],
    about: {
      title: 'About UG & PG Academic Unit',
      description: 'Helping students choose the right higher-education degree paths with clear subject guidance, assignment mentoring, and career planning.',
      mission: 'Make higher education accessible and well-guided for working and regular students.',
      vision: 'Support academic completion alongside practical job-ready skill development.',
      highlights: [
        { icon: 'book', title: 'Stream Counselling', description: 'Guidance across Arts, Commerce, Science, Management, and Computer streams.' },
        { icon: 'compass', title: 'Academic Mentorship', description: 'Structured study plans and exam readiness support.' },
      ],
    },
    services: [
      {
        title: 'UG & PG Academic Support',
        duration: '1 - 3 Years',
        description: 'Stream guidance, syllabus planning, and skill add-ons for degree students.',
        topics: ['Stream Selection', 'Exam Preparation', 'Skill Add-ons', 'Career Counselling'],
      },
    ],
  },
  {
    name: 'Competitive Coaching',
    slug: 'competitive-coaching',
    shortLabel: 'Competitive',
    code: 'UNIT-EXAM',
    centerTypeMatch: 'Competitive Coaching',
    icon: 'award',
    themeColor: '#e11d48',
    order: 7,
    hero: {
      badge: 'Exam Prep Unit',
      heading: 'Competitive Exam Coaching Department',
      subheading: 'SSC • Banking • Railways • State Govt Exams • Mock Tests & Mentorship',
      description: 'Focused coaching batches, quantitative aptitude drills, reasoning mastery, and regular mock test series for government and competitive exams.',
      ctaPrimaryText: 'Join Coaching Batch',
      ctaPrimaryLink: '/admission',
      ctaSecondaryText: 'Explore Batches',
      ctaSecondaryLink: '/courses',
    },
    stats: [
      { label: 'Mock Tests', value: '100+', icon: 'award' },
      { label: 'Daily Practice', value: 'Live', icon: 'zap' },
      { label: 'Expert Mentors', value: '20+', icon: 'users' },
      { label: 'Selection Focus', value: 'High', icon: 'target' },
    ],
    about: {
      title: 'About Competitive Coaching Unit',
      description: 'Structured test preparation designed to build speed, accuracy, and conceptual clarity for state and central competitive examinations.',
      mission: 'Provide affordable, high-discipline exam coaching with regular performance analytics.',
      vision: 'Empower aspirants from every town to succeed in competitive examinations.',
      highlights: [
        { icon: 'target', title: 'Weekly Mock Series', description: 'Timed tests with detailed error review and rank tracking.' },
        { icon: 'book', title: 'Updated Study Material', description: 'Topic-wise notes covering Quant, Reasoning, English, and GS.' },
      ],
    },
    services: [
      {
        title: 'Foundation & Target Exam Batches',
        duration: '6 - 12 Months',
        description: 'Complete syllabus coverage with doubt-clearing sessions and test series.',
        topics: ['Quantitative Aptitude', 'Logical Reasoning', 'General Awareness', 'Current Affairs'],
      },
    ],
  },
];

const ensureDefaultDepartments = async () => {
  const count = await Department.countDocuments();
  if (count > 0) return;

  const existingCenterTypes = await CenterType.find({ isActive: true }).sort({ order: 1, name: 1 }).lean();
  const docsToInsert = [...DEFAULT_DEPARTMENTS];

  if (existingCenterTypes.length > 0) {
    existingCenterTypes.forEach((ct, idx) => {
      const already = docsToInsert.some(
        d => d.name.toLowerCase() === ct.name.toLowerCase() || d.centerTypeMatch.toLowerCase() === ct.name.toLowerCase()
      );
      if (!already) {
        const slug = ct.slug || makeSlug(ct.name);
        docsToInsert.push({
          name: ct.name,
          slug,
          shortLabel: ct.name.split('&')[0].trim().slice(0, 18) || ct.name,
          code: `UNIT-${docsToInsert.length + 1}`,
          centerTypeMatch: ct.name,
          icon: 'building',
          themeColor: ct.color || '#2563eb',
          order: ct.order || docsToInsert.length + idx + 1,
          hero: {
            badge: 'Organization Unit',
            heading: `${ct.name} Department`,
            subheading: ct.description || 'Specialized Training & Academic Management Unit',
            description: ct.description || `Explore courses, programs, notices, and services offered under ${ct.name}.`,
            ctaPrimaryText: 'Apply for Admission',
            ctaPrimaryLink: '/admission',
            ctaSecondaryText: 'Explore Courses',
            ctaSecondaryLink: '/courses',
          },
          stats: [
            { label: 'Programs', value: '10+', icon: 'book' },
            { label: 'Training Mode', value: 'Practical', icon: 'monitor' },
          ],
          about: {
            title: `About ${ct.name}`,
            description: ct.description || `Dedicated organizational unit managing ${ct.name} programs, training quality, and student outcomes.`,
          },
        });
      }
    });
  }

  try {
    await Department.insertMany(docsToInsert, { ordered: false });
  } catch (e) {
    // Ignore duplicate key races on startup
  }
};

// Public: get all active departments (for Hero unit buttons & public navigation)
router.get('/public', async (req, res) => {
  try {
    await ensureDefaultDepartments();
    const departments = await Department.find({ isActive: true })
      .sort({ order: 1, name: 1 })
      .select('name slug shortLabel code centerTypeMatch icon themeColor order showInHero hero.badge hero.subheading')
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
        centerType: { $in: [matchName, department.name] },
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
