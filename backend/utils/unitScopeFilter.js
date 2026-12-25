const EXCEL_UNIT_SCOPE = 'excel-skill-development-center';

/**
 * Returns a MongoDB filter clause ensuring Super Admin sees:
 *  - Main CRM records (unitScope empty/missing)
 *  - Unit records explicitly shared with Super Admin (sharedWithSuperAdmin: true)
 */
const getSuperAdminVisibilityOr = () => [
  { unitScope: { $in: [null, ''] } },
  { unitScope: { $exists: false } },
  { sharedWithSuperAdmin: true },
];

/**
 * Merges Super Admin visibility constraint safely into any existing filter object
 * without clobbering existing $or clauses.
 */
const applySuperAdminScopeFilter = (filter = {}, user) => {
  if (!user || !['super_admin', 'lead_admin'].includes(user.role)) return filter;
  const scopeOr = getSuperAdminVisibilityOr();
  if (filter.$or) {
    const existingOr = filter.$or;
    delete filter.$or;
    filter.$and = [...(filter.$and || []), { $or: existingOr }, { $or: scopeOr }];
  } else if (filter.$and) {
    filter.$and.push({ $or: scopeOr });
  } else {
    filter.$or = scopeOr;
  }
  return filter;
};

module.exports = {
  EXCEL_UNIT_SCOPE,
  getSuperAdminVisibilityOr,
  applySuperAdminScopeFilter,
};
