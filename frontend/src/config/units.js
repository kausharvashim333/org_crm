/**
 * Frontend registry for the four flagship units that have isolated Admin + Student portals.
 * Keep in sync with backend/config/units.js.
 */
export const UNITS = [
  {
    key: 'excel',
    slug: 'excel-skill-development-center',
    name: 'Excel Skill Development Center',
    shortName: 'Excel Skill',
    pathPrefix: '/excel-skill',
    apiPrefix: '/excel-skill',
    tokenPrefix: 'excel',
    codePrefix: 'ESDC',
    adminEmailHint: 'exceladmin@liliorg.in',
    themeColor: '#2563eb',
    labVenue: 'Excel Skill Computer Lab',
  },
  {
    key: 'stock',
    slug: 'stock-masters-academy',
    name: "Stock Master's Academy",
    shortName: 'Stock Masters',
    pathPrefix: '/stock-masters',
    apiPrefix: '/stock-masters',
    tokenPrefix: 'stock',
    codePrefix: 'SMA',
    adminEmailHint: 'stockadmin@liliorg.in',
    themeColor: '#7c3aed',
    labVenue: 'Market Analysis Lab',
  },
  {
    key: 'lili',
    slug: 'lili-allied-health-center',
    name: 'Lili Allied Health Center',
    shortName: 'Lili Allied Health',
    pathPrefix: '/lili-health',
    apiPrefix: '/lili-health',
    tokenPrefix: 'lili',
    codePrefix: 'LAHC',
    adminEmailHint: 'liliadmin@liliorg.in',
    themeColor: '#dc2626',
    labVenue: 'Clinical Training Lab',
  },
  {
    key: 'career',
    slug: 'career-placement',
    name: 'Career & Placement',
    shortName: 'Career & Placement',
    pathPrefix: '/career-placement',
    apiPrefix: '/career-placement',
    tokenPrefix: 'career',
    codePrefix: 'CPC',
    adminEmailHint: 'careeradmin@liliorg.in',
    themeColor: '#059669',
    labVenue: 'Placement Assessment Hall',
  },
];

export const DEFAULT_UNIT = UNITS[0];

/** Resolve unit from a URL path: `/stock-masters/...` or `/department/<slug>/...`. */
export const getUnitByPath = (path = window.location.pathname) =>
  UNITS.find(
    (u) =>
      path === u.pathPrefix ||
      path.startsWith(`${u.pathPrefix}/`) ||
      path.startsWith(`/department/${u.slug}/`)
  ) || null;

export const getUnitBySlug = (slug) => UNITS.find((u) => u.slug === slug) || null;

export const unitTokenKeys = (unit, mode) => ({
  tokenKey: `${unit.tokenPrefix}_${mode}_token`,
  userKey: `${unit.tokenPrefix}_${mode}_user`,
});

/** Returns { unit, mode } when the path is inside a unit's protected admin/student portal. */
export const getUnitPortalContext = (path = window.location.pathname) => {
  const unit = UNITS.find((u) => path.startsWith(`${u.pathPrefix}/admin`) || path.startsWith(`${u.pathPrefix}/student`));
  if (!unit || path.includes('login')) return null;
  const mode = path.startsWith(`${unit.pathPrefix}/admin`) ? 'admin' : 'student';
  return { unit, mode };
};
