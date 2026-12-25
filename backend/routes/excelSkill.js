// Excel Skill Development Center isolated portal (built from the shared unit portal factory).
const createUnitPortalRouter = require('./unitPortal');
const { UNITS } = require('../config/units');

module.exports = createUnitPortalRouter(UNITS.excel);
