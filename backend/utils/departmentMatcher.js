const Course = require('../models/Course');
const User = require('../models/User');

/**
 * Keyword patterns used to map central / un-scoped leads (e.g. from the main
 * website enquiry form) to their respective department admin panels.
 */
const UNIT_LEAD_PATTERNS = {
  'excel-skill-development-center':
    /\b(excel|computer|it|software|web\s*dev|full\s*stack|fullstack|tally|adca|dca|ccc|pgdca|python|ai|data\s*science|graphic|video\s*editing|coding|programming|hardware|networking|office\s*automation|ms\s*office|typing|digital\s*marketing)\b/i,
  'stock-masters-academy':
    /\b(stock|trading|trader|share\s*market|equity|nifty|banknifty|options?|futures|forex|crypto|technical\s*analysis|price\s*action|fundamental|demat|mutual\s*fund|finance|investment|sebi)\b/i,
  'lili-allied-health-center':
    /\b(allied\s*health|nursing|gnm|anm|paramedical|dmlt|bmlt|mlt|medical|lab|diagnostic|pathology|pharmacy|pharma|hospital|patient\s*care|health|clinical|physiotherapy|radiology|ot\s*technician|ott)\b/i,
  'career-placement':
    /\b(placement|career|job|interview|resume|cv|campus|corporate|internship|recruitment|hiring|soft\s*skill|personality)\b/i,
  'skill-development-programs':
    /\b(skill\s*development|skilling|nsqf|nsdc|pmkvy|ddugky|rpl|vocational|electrician|fitter|welder|plumber|beautician|tailoring|entrepreneurship|govt|government|short[\s-]*term)\b/i,
};

const UNIT_MATCH_ORDER = [
  'excel-skill-development-center',
  'stock-masters-academy',
  'lili-allied-health-center',
  'career-placement',
  'skill-development-programs',
];

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Infers a departmentSlug from courseInterest / courseId when not explicitly set.
 */
async function inferDepartmentSlugFromLead({ courseInterest = '', courseId = null } = {}) {
  if (courseId) {
    try {
      const course = await Course.findById(courseId).select('unitScope category name').lean();
      if (course?.unitScope) return course.unitScope;
      const text = [course?.name, course?.category, courseInterest].filter(Boolean).join(' ');
      for (const slug of UNIT_MATCH_ORDER) {
        if (UNIT_LEAD_PATTERNS[slug].test(text)) return slug;
      }
    } catch (_) {
      // ignore invalid ObjectId lookup
    }
  }

  const interestText = String(courseInterest || '').trim();
  if (interestText) {
    for (const slug of UNIT_MATCH_ORDER) {
      if (UNIT_LEAD_PATTERNS[slug].test(interestText)) return slug;
    }
  }
  return '';
}

/**
 * Builds a MongoDB filter for a department's Admin Panel so it includes:
 * 1. Leads explicitly tagged with this unitScope or departmentSlug
 * 2. Leads linked to a Course belonging to this unit
 * 3. Leads assigned to a counsellor/staff member belonging to this unit
 * 4. Un-scoped leads (including unassigned central website leads) whose
 *    courseInterest matches this department's keywords or course names
 */
async function buildUnitLeadScopeFilter(unitScope) {
  const [unitCourses, unitUsers] = await Promise.all([
    Course.find({ unitScope }).select('_id name').lean(),
    User.find({ unitScope }).select('_id').lean(),
  ]);

  const courseIds = unitCourses.map((c) => c._id);
  const unitUserIds = unitUsers.map((u) => u._id);

  const orClauses = [
    { unitScope },
    { departmentSlug: unitScope },
  ];

  if (courseIds.length > 0) {
    orClauses.push({ courseId: { $in: courseIds } });
  }
  if (unitUserIds.length > 0) {
    orClauses.push({ assignedTo: { $in: unitUserIds } });
  }

  const interestOr = [];
  const pattern = UNIT_LEAD_PATTERNS[unitScope];
  if (pattern) {
    interestOr.push({ courseInterest: { $regex: pattern } });
  }
  const courseNameRegexes = unitCourses
    .map((c) => String(c.name || '').trim())
    .filter((n) => n.length >= 2)
    .map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i'));
  if (courseNameRegexes.length > 0) {
    interestOr.push({ courseInterest: { $in: courseNameRegexes } });
  }

  if (interestOr.length > 0) {
    orClauses.push({
      $and: [
        { $or: [{ unitScope: { $in: [null, ''] } }, { unitScope: { $exists: false } }] },
        { $or: [{ departmentSlug: { $in: [null, ''] } }, { departmentSlug: { $exists: false } }] },
        interestOr.length === 1 ? interestOr[0] : { $or: interestOr },
      ],
    });
  }

  return { $or: orClauses };
}

module.exports = {
  UNIT_LEAD_PATTERNS,
  inferDepartmentSlugFromLead,
  buildUnitLeadScopeFilter,
};
