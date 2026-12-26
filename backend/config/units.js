/**
 * Flagship organization units that each get an isolated Admin + Student portal.
 * Records created inside a unit portal carry `unitScope = scope` and stay private
 * to that unit unless explicitly shared with the Super Admin panel.
 */
const UNITS = {
  excel: {
    key: 'excel',
    scope: 'excel-skill-development-center',
    name: 'Excel Skill Development Center',
    shortName: 'Excel Skill',
    adminRoleName: 'Excel Skill Admin',
    adminEmail: 'exceladmin@liliorg.in',
    adminPassword: 'Excel@12345',
    adminPhone: '9999999998',
    codePrefix: 'ESDC',
    apiPath: '/api/excel-skill',
  },
  stock: {
    key: 'stock',
    scope: 'stock-masters-academy',
    name: "Stock Master's Academy",
    shortName: 'Stock Masters',
    adminRoleName: 'Stock Masters Admin',
    adminEmail: 'stockadmin@liliorg.in',
    adminPassword: 'Stock@12345',
    adminPhone: '9999999997',
    codePrefix: 'SMA',
    apiPath: '/api/stock-masters',
  },
  lili: {
    key: 'lili',
    scope: 'lili-allied-health-center',
    name: 'Lili Allied Health Center',
    shortName: 'Lili Allied Health',
    adminRoleName: 'Lili Allied Health Admin',
    adminEmail: 'liliadmin@liliorg.in',
    adminPassword: 'Lili@12345',
    adminPhone: '9999999996',
    codePrefix: 'LAHC',
    apiPath: '/api/lili-health',
  },
  career: {
    key: 'career',
    scope: 'career-placement',
    name: 'Career & Placement',
    shortName: 'Career & Placement',
    adminRoleName: 'Career & Placement Admin',
    adminEmail: 'careeradmin@liliorg.in',
    adminPassword: 'Career@12345',
    adminPhone: '9999999995',
    codePrefix: 'CPC',
    apiPath: '/api/career-placement',
  },
  skilling: {
    key: 'skilling',
    scope: 'skill-development-programs',
    name: 'Skill Development Programs',
    shortName: 'Skill Programs',
    adminRoleName: 'Skill Programs Admin',
    adminEmail: 'skilladmin@liliorg.in',
    adminPassword: 'Skill@12345',
    adminPhone: '9999999994',
    codePrefix: 'SDP',
    apiPath: '/api/skilling-programs',
  },
};

const UNIT_SCOPES = Object.values(UNITS).map((u) => u.scope);

module.exports = { UNITS, UNIT_SCOPES };
