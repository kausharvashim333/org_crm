const express = require('express');
const Inquiry = require('../models/Inquiry');
const User = require('../models/User');
const LeadSettings = require('../models/LeadSettings');
const {
  protect,
  partnerOrAdmin,
  superAdminOnly,
  leadAdminOrSuperAdmin,
  leadStaffAccess,
} = require('../middleware/auth');
const { applySuperAdminScopeFilter } = require('../utils/unitScopeFilter');
const {
  normalizePhone,
  stageToStatus,
  statusToStage,
  getLeadSettings,
  notifyAssignee,
  createOrMergePublicLead,
  appendCounsellorRemark,
} = require('../utils/leadHelpers');

const router = express.Router();

const POPULATE_FIELDS = [
  { path: 'assignedTo', select: 'name email phone role staffType' },
  { path: 'telecallerId', select: 'name email phone role staffType' },
  { path: 'salesExecutiveId', select: 'name email phone role staffType' },
  { path: 'courseId', select: 'name code fee duration' },
  { path: 'partnerId', select: 'instituteName city state slug' },
  { path: 'convertedStudentId', select: 'fullName applicationNo studentIdNo' },
];

// ---- PUBLIC CAPTURE ENDPOINTS ----

router.post('/public/central', async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      city,
      state,
      courseInterest,
      courseId,
      message,
      source,
      departmentSlug,
      unitScope,
      utmSource,
      utmMedium,
      utmCampaign,
      pageUrl,
      type,
    } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'Name and phone number are required' });
    }

    const { inquiry, isDuplicate } = await createOrMergePublicLead({
      type: type || 'student',
      name,
      phone,
      email,
      city,
      state,
      courseInterest,
      courseId,
      message,
      source: source || (departmentSlug ? 'department_page' : 'website_enquiry'),
      departmentSlug: departmentSlug || '',
      unitScope: unitScope || '',
      utmSource,
      utmMedium,
      utmCampaign,
      pageUrl,
    });

    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      isDuplicate,
      message: isDuplicate
        ? 'Thank you! We updated your existing enquiry and notified our counsellor.'
        : 'Inquiry submitted successfully',
      inquiry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/partner', async (req, res) => {
  try {
    const { instituteName, contactName, name, phone, email, location, spaceArea, message, source, pageUrl, utmSource, utmMedium, utmCampaign } = req.body;
    const contact = contactName || name;
    if (!contact || !phone) {
      return res.status(400).json({ success: false, message: 'Contact name and phone number are required' });
    }
    const { inquiry, isDuplicate } = await createOrMergePublicLead({
      type: 'partner',
      name: contact,
      phone,
      email,
      instituteName,
      location,
      spaceArea,
      message,
      source: source || 'partner_enquiry',
      pageUrl,
      utmSource,
      utmMedium,
      utmCampaign,
      priority: 'hot',
    });
    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      isDuplicate,
      message: 'Partner inquiry submitted successfully',
      inquiry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/:partnerId', async (req, res) => {
  try {
    const { name, phone, email, courseInterest, courseId, message, source, pageUrl, utmSource, utmMedium, utmCampaign } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'Name and phone number are required' });
    }
    const { inquiry, isDuplicate } = await createOrMergePublicLead({
      type: 'student',
      partnerId: req.params.partnerId,
      name,
      phone,
      email,
      courseInterest,
      courseId,
      message,
      source: source || 'partner_page',
      pageUrl,
      utmSource,
      utmMedium,
      utmCampaign,
    });
    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      isDuplicate,
      message: 'Inquiry submitted successfully',
      inquiry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- LEAD SETTINGS & TEAM MANAGEMENT (Lead Admin / Super Admin) ----

router.get('/settings', protect, leadStaffAccess, async (req, res) => {
  try {
    const settings = await getLeadSettings();
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/settings', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const settings = await getLeadSettings();
    const { autoAssignEnabled, autoAssignTarget, duplicatePhoneAction, whatsappTemplates } = req.body;
    if (autoAssignEnabled !== undefined) settings.autoAssignEnabled = Boolean(autoAssignEnabled);
    if (autoAssignTarget !== undefined) settings.autoAssignTarget = autoAssignTarget;
    if (duplicatePhoneAction !== undefined) settings.duplicatePhoneAction = duplicatePhoneAction;
    if (Array.isArray(whatsappTemplates)) settings.whatsappTemplates = whatsappTemplates;
    await settings.save();
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/team', protect, leadStaffAccess, async (req, res) => {
  try {
    const query = {
      role: { $in: ['staff', 'lead_admin', 'counsellor'] },
    };
    const members = await User.find(query)
      .select('name email phone role staffType isActive autoAssignLeads dailyLeadCap unitScope lastLogin createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const enriched = await Promise.all(
      members.map(async (m) => {
        const [totalAssigned, activeLeads, convertedLeads, overdueFollowUps, todayCalls] = await Promise.all([
          Inquiry.countDocuments({ $or: [{ assignedTo: m._id }, { telecallerId: m._id }, { salesExecutiveId: m._id }] }),
          Inquiry.countDocuments({ assignedTo: m._id, stage: { $nin: ['converted', 'lost'] } }),
          Inquiry.countDocuments({ $or: [{ assignedTo: m._id }, { salesExecutiveId: m._id }, { telecallerId: m._id }], stage: 'converted' }),
          Inquiry.countDocuments({ assignedTo: m._id, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $lt: now } }),
          Inquiry.aggregate([
            { $unwind: '$activities' },
            { $match: { 'activities.addedBy': m._id, 'activities.action': 'call_logged', 'activities.createdAt': { $gte: startOfDay } } },
            { $count: 'count' },
          ]),
        ]);
        return {
          ...m,
          metrics: {
            totalAssigned,
            activeLeads,
            convertedLeads,
            overdueFollowUps,
            todayCalls: todayCalls[0]?.count || 0,
            conversionRate: totalAssigned > 0 ? Math.round((convertedLeads / totalAssigned) * 100) : 0,
          },
        };
      })
    );

    res.json({ success: true, team: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/team', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const { name, email, password, phone, role, staffType, autoAssignLeads, dailyLeadCap, unitScope } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists' });
    }

    // Only super_admin may create another lead_admin
    const targetRole = role === 'lead_admin' && req.user.role === 'super_admin' ? 'lead_admin' : 'staff';
    const targetStaffType =
      targetRole === 'lead_admin'
        ? 'lead_manager'
        : ['telecaller', 'sales_executive'].includes(staffType)
          ? staffType
          : 'telecaller';

    const created = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      password,
      phone: phone || '',
      role: targetRole,
      staffType: targetStaffType,
      autoAssignLeads: autoAssignLeads !== undefined ? Boolean(autoAssignLeads) : true,
      dailyLeadCap: Number(dailyLeadCap) || 0,
      unitScope: unitScope || '',
      assignedRoleName:
        targetRole === 'lead_admin'
          ? 'Lead Assignment Admin'
          : targetStaffType === 'sales_executive'
            ? 'Sales Executive'
            : 'Telecaller',
      isActive: true,
    });

    const safeUser = created.toObject();
    delete safeUser.password;
    res.status(201).json({ success: true, member: safeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/team/:userId', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'Team member not found' });
    if (!['staff', 'lead_admin'].includes(user.role)) {
      return res.status(400).json({ success: false, message: 'Can only manage staff or lead admin accounts here' });
    }
    if (user.role === 'lead_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Only Super Admin can modify Lead Admin accounts' });
    }

    const { name, phone, staffType, isActive, autoAssignLeads, dailyLeadCap, unitScope, password } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (staffType !== undefined && user.role === 'staff') {
      user.staffType = staffType;
      user.assignedRoleName = staffType === 'sales_executive' ? 'Sales Executive' : 'Telecaller';
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (autoAssignLeads !== undefined) user.autoAssignLeads = Boolean(autoAssignLeads);
    if (dailyLeadCap !== undefined) user.dailyLeadCap = Number(dailyLeadCap) || 0;
    if (unitScope !== undefined) user.unitScope = unitScope;
    if (password && password.length >= 6) user.password = password;

    await user.save();
    const safeUser = user.toObject();
    delete safeUser.password;
    res.json({ success: true, member: safeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- MANUAL LEAD ENTRY & BULK IMPORT / BULK ACTIONS ----

router.post('/manual', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { name, phone, email, city, state, courseInterest, courseId, message, source, priority, assignedTo, type, departmentSlug } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'Name and phone are required' });
    }
    const partnerId = req.user.role === 'partner' ? req.user.partnerId : req.body.partnerId;
    const defaultAssignee =
      req.user.role === 'staff'
        ? req.user._id
        : assignedTo || undefined;

    const { inquiry, isDuplicate } = await createOrMergePublicLead({
      type: type || 'student',
      partnerId,
      courseId,
      name,
      phone,
      email,
      city,
      state,
      courseInterest,
      message,
      source: source || 'walk_in',
      departmentSlug: departmentSlug || '',
      priority: priority || 'warm',
      assignedTo: defaultAssignee,
      addedByUser: req.user,
    });

    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.status(isDuplicate ? 200 : 201).json({ success: true, isDuplicate, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/import', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const { leads = [], assignedTo, defaultSource = 'csv_import', defaultType = 'student' } = req.body;
    if (!Array.isArray(leads) || leads.length === 0) {
      return res.status(400).json({ success: false, message: 'No leads provided for import' });
    }

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    for (const row of leads.slice(0, 500)) {
      if (!row.name || !row.phone) {
        skippedCount++;
        continue;
      }
      try {
        const { isDuplicate } = await createOrMergePublicLead({
          type: row.type || defaultType,
          name: row.name,
          phone: row.phone,
          email: row.email,
          city: row.city,
          state: row.state,
          courseInterest: row.courseInterest || row.course,
          message: row.message || row.notes,
          source: row.source || defaultSource,
          priority: row.priority || 'warm',
          assignedTo: assignedTo || undefined,
          addedByUser: req.user,
        });
        if (isDuplicate) updatedCount++;
        else createdCount++;
      } catch {
        skippedCount++;
      }
    }

    res.json({
      success: true,
      summary: { createdCount, updatedCount, skippedCount },
      message: `Imported ${createdCount} new leads, merged ${updatedCount} duplicates, skipped ${skippedCount}.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/bulk-assign', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const { leadIds = [], assignedTo } = req.body;
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Select at least one lead' });
    }

    let targetUser = null;
    if (assignedTo) {
      targetUser = await User.findById(assignedTo);
      if (!targetUser) return res.status(404).json({ success: false, message: 'Assignee user not found' });
    }

    const updateDoc = {
      assignedTo: targetUser ? targetUser._id : null,
      assignedBy: req.user._id,
      assignedAt: targetUser ? new Date() : null,
    };
    if (targetUser) {
      if (targetUser.staffType === 'sales_executive') updateDoc.salesExecutiveId = targetUser._id;
      else updateDoc.telecallerId = targetUser._id;
    }

    const activityEntry = {
      action: 'assigned',
      summary: targetUser
        ? `Bulk assigned to ${targetUser.name} (${targetUser.staffType || targetUser.role})`
        : 'Lead unassigned in bulk',
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.role,
      createdAt: new Date(),
    };

    const result = await Inquiry.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: updateDoc,
        $push: { activities: activityEntry },
      }
    );

    if (targetUser) {
      await notifyAssignee(
        targetUser._id,
        req.user._id,
        `${result.modifiedCount || leadIds.length} Leads Assigned`,
        `${req.user.name} assigned ${leadIds.length} lead(s) to you.`
      );
    }

    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/bulk-stage', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const { leadIds = [], stage, priority } = req.body;
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Select at least one lead' });
    }
    const setDoc = {};
    if (stage) {
      setDoc.stage = stage;
      setDoc.status = stageToStatus(stage);
      if (stage === 'converted') setDoc.convertedAt = new Date();
    }
    if (priority) setDoc.priority = priority;

    const activityEntry = {
      action: 'stage_changed',
      summary: `Bulk updated${stage ? ` stage to ${stage}` : ''}${priority ? ` priority to ${priority}` : ''}`,
      stageTo: stage || '',
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.role,
      createdAt: new Date(),
    };

    const result = await Inquiry.updateMany(
      { _id: { $in: leadIds } },
      { $set: setDoc, $push: { activities: activityEntry } }
    );
    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- LIST & STATS ----

router.get('/', protect, partnerOrAdmin, async (req, res) => {
  try {
    const filter = {};
    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    if (req.user.role === 'partner') {
      if (!req.user.partnerId) return res.json({ success: true, count: 0, inquiries: [] });
      filter.partnerId = req.user.partnerId;
      filter.type = 'student';
    } else if (req.user.role === 'staff') {
      filter.$or = [
        { assignedTo: req.user._id },
        { telecallerId: req.user._id },
        { salesExecutiveId: req.user._id },
      ];
    } else {
      if (req.query.type) filter.type = req.query.type;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.stage) filter.stage = req.query.stage;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.source) filter.source = req.query.source;
    if (req.query.departmentSlug) filter.departmentSlug = req.query.departmentSlug;

    if (req.query.unassigned === 'true') {
      filter.assignedTo = null;
    } else if (req.query.assignedTo && req.user.role !== 'staff') {
      filter.assignedTo = req.query.assignedTo;
    }

    // Queue quick-filters
    if (req.query.queue === 'overdue') {
      filter.nextFollowUpAt = { $lt: now };
      filter.stage = { $nin: ['converted', 'lost'] };
    } else if (req.query.queue === 'today') {
      filter.nextFollowUpAt = { $gte: startOfDay, $lte: endOfDay };
      filter.stage = { $nin: ['converted', 'lost'] };
    } else if (req.query.queue === 'hot') {
      filter.priority = 'hot';
      filter.stage = { $nin: ['converted', 'lost'] };
    } else if (req.query.queue === 're_enquired') {
      filter.reEnquiryCount = { $gt: 0 };
    } else if (req.query.queue === 'unassigned') {
      filter.assignedTo = null;
      filter.stage = { $nin: ['converted', 'lost'] };
    }

    if (req.query.search) {
      const q = req.query.search.trim();
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const searchOr = [
        { name: regex },
        { phone: regex },
        { email: regex },
        { leadCode: regex },
        { courseInterest: regex },
        { instituteName: regex },
        { location: regex },
        { city: regex },
      ];
      if (filter.$or) {
        const existingOr = filter.$or;
        delete filter.$or;
        filter.$and = [...(filter.$and || []), { $or: existingOr }, { $or: searchOr }];
      } else {
        filter.$or = searchOr;
      }
    }

    applySuperAdminScopeFilter(filter, req.user);

    const inquiries = await Inquiry.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 })
      .limit(500);

    res.json({ success: true, count: inquiries.length, inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Stats endpoint — must be before /:id routes
router.get('/stats', protect, leadStaffAccess, async (req, res) => {
  try {
    const baseMatch = {};
    if (req.user.role === 'staff') {
      baseMatch.$or = [
        { assignedTo: req.user._id },
        { telecallerId: req.user._id },
        { salesExecutiveId: req.user._id },
      ];
    } else {
      applySuperAdminScopeFilter(baseMatch, req.user);
    }

    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const [
      typeStatusAgg,
      stageAgg,
      sourceAgg,
      priorityAgg,
      todayLeads,
      todayDueFollowUps,
      overdueFollowUps,
      unassignedCount,
      reEnquiredCount,
      todayCallsAgg,
    ] = await Promise.all([
      Inquiry.aggregate([
        { $match: baseMatch },
        { $group: { _id: { type: '$type', status: '$status' }, count: { $sum: 1 } } },
      ]),
      Inquiry.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$stage', count: { $sum: 1 } } },
      ]),
      Inquiry.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$source', count: { $sum: 1 }, converted: { $sum: { $cond: [{ $eq: ['$stage', 'converted'] }, 1, 0] } } } },
        { $sort: { count: -1 } },
      ]),
      Inquiry.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Inquiry.countDocuments({ ...baseMatch, createdAt: { $gte: startOfDay } }),
      Inquiry.countDocuments({ ...baseMatch, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $gte: startOfDay, $lte: endOfDay } }),
      Inquiry.countDocuments({ ...baseMatch, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $lt: now } }),
      Inquiry.countDocuments({ ...baseMatch, assignedTo: null, stage: { $nin: ['converted', 'lost'] } }),
      Inquiry.countDocuments({ ...baseMatch, reEnquiryCount: { $gt: 0 } }),
      Inquiry.aggregate([
        { $match: baseMatch },
        { $unwind: '$activities' },
        { $match: { 'activities.createdAt': { $gte: startOfDay } } },
        { $count: 'count' },
      ]),
    ]);

    const result = {
      student: { new: 0, contacted: 0, admitted: 0, rejected: 0, approved: 0, total: 0 },
      partner: { new: 0, contacted: 0, admitted: 0, rejected: 0, approved: 0, total: 0 },
      stages: {
        new: 0,
        contacted: 0,
        qualified: 0,
        handed_over: 0,
        counselling_scheduled: 0,
        application_sent: 0,
        converted: 0,
        lost: 0,
      },
      priorities: { hot: 0, warm: 0, cold: 0 },
      sources: sourceAgg.map((s) => ({ source: s._id || 'website_enquiry', count: s.count, converted: s.converted })),
      grandTotal: 0,
      todayLeads,
      todayFollowUps: todayCallsAgg[0]?.count || 0,
      todayDueFollowUps,
      overdueFollowUps,
      unassignedCount,
      reEnquiredCount,
      conversionRate: 0,
    };

    typeStatusAgg.forEach((s) => {
      const t = s._id.type || 'student';
      const st = s._id.status || 'new';
      if (result[t]) {
        result[t][st] = (result[t][st] || 0) + s.count;
        result[t].total += s.count;
      }
      result.grandTotal += s.count;
    });

    stageAgg.forEach((s) => {
      if (s._id && result.stages[s._id] !== undefined) {
        result.stages[s._id] = s.count;
      }
    });

    priorityAgg.forEach((p) => {
      if (p._id && result.priorities[p._id] !== undefined) {
        result.priorities[p._id] = p.count;
      }
    });

    result.conversionRate =
      result.grandTotal > 0 ? Math.round((result.stages.converted / result.grandTotal) * 100) : 0;

    res.json({ success: true, stats: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Comprehensive Analytics & Per-Telecaller Progress Report
router.get('/reports', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const range = req.query.range || '30d';
    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    let rangeStart = null;
    if (range === '7d') {
      rangeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      rangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (range === '90d') {
      rangeStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    const baseScope = {};
    applySuperAdminScopeFilter(baseScope, req.user);

    const createdMatch = rangeStart
      ? { ...baseScope, createdAt: { $gte: rangeStart } }
      : { ...baseScope };

    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const activityDateCond = rangeStart ? { 'activities.createdAt': { $gte: rangeStart } } : {};

    const [
      totalInRange,
      convertedInRange,
      lostInRange,
      untouched24h,
      unassignedOpen,
      overdueFollowUps,
      todayDueFollowUps,
      dailyNewAgg,
      dailyConvAgg,
      dailyCallsAgg,
      callOutcomesAgg,
      courseAgg,
      sourceAgg,
      stageAgg,
      teamMembers,
    ] = await Promise.all([
      Inquiry.countDocuments(createdMatch),
      Inquiry.countDocuments({ ...createdMatch, stage: 'converted' }),
      Inquiry.countDocuments({ ...createdMatch, stage: 'lost' }),
      Inquiry.countDocuments({ ...baseScope, stage: 'new', createdAt: { $lt: yesterday } }),
      Inquiry.countDocuments({ ...baseScope, assignedTo: null, stage: { $nin: ['converted', 'lost'] } }),
      Inquiry.countDocuments({ ...baseScope, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $lt: now } }),
      Inquiry.countDocuments({ ...baseScope, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $gte: startOfDay, $lte: endOfDay } }),
      Inquiry.aggregate([
        { $match: createdMatch },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Inquiry.aggregate([
        { $match: { ...createdMatch, stage: 'converted' } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: { $ifNull: ['$convertedAt', '$updatedAt'] } } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Inquiry.aggregate([
        { $match: baseScope },
        { $unwind: '$activities' },
        { $match: { 'activities.action': 'call_logged', ...activityDateCond } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$activities.createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Inquiry.aggregate([
        { $match: baseScope },
        { $unwind: '$activities' },
        { $match: { 'activities.action': 'call_logged', 'activities.outcome': { $ne: '' }, ...activityDateCond } },
        { $group: { _id: '$activities.outcome', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Inquiry.aggregate([
        { $match: createdMatch },
        {
          $group: {
            _id: { $ifNull: ['$courseInterest', 'General Enquiry'] },
            count: { $sum: 1 },
            converted: { $sum: { $cond: [{ $eq: ['$stage', 'converted'] }, 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Inquiry.aggregate([
        { $match: createdMatch },
        {
          $group: {
            _id: { $ifNull: ['$source', 'website_enquiry'] },
            count: { $sum: 1 },
            converted: { $sum: { $cond: [{ $eq: ['$stage', 'converted'] }, 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Inquiry.aggregate([
        { $match: baseScope },
        { $group: { _id: { $ifNull: ['$stage', 'new'] }, count: { $sum: 1 } } },
      ]),
      User.find({ role: { $in: ['staff', 'counsellor', 'lead_admin'] } })
        .select('name email phone role staffType isActive autoAssignLeads dailyLeadCap lastLogin')
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    // Merge daily trend map
    const trendMap = new Map();
    dailyNewAgg.forEach((d) => {
      if (!trendMap.has(d._id)) trendMap.set(d._id, { date: d._id, newLeads: 0, convertedLeads: 0, callsLogged: 0 });
      trendMap.get(d._id).newLeads = d.count;
    });
    dailyConvAgg.forEach((d) => {
      if (!trendMap.has(d._id)) trendMap.set(d._id, { date: d._id, newLeads: 0, convertedLeads: 0, callsLogged: 0 });
      trendMap.get(d._id).convertedLeads = d.count;
    });
    dailyCallsAgg.forEach((d) => {
      if (!trendMap.has(d._id)) trendMap.set(d._id, { date: d._id, newLeads: 0, convertedLeads: 0, callsLogged: 0 });
      trendMap.get(d._id).callsLogged = d.count;
    });
    const dailyTrend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-30);

    let totalCallsLogged = 0;
    let connectedCalls = 0;
    callOutcomesAgg.forEach((c) => {
      totalCallsLogged += c.count;
      if (['connected', 'interested', 'callback_requested'].includes(c._id)) {
        connectedCalls += c.count;
      }
    });

    const totalWhatsappSentAgg = await Inquiry.aggregate([
      { $match: baseScope },
      { $unwind: '$activities' },
      { $match: { 'activities.action': 'whatsapp_sent', ...activityDateCond } },
      { $count: 'count' },
    ]);

    // Detailed per-telecaller & sales progress report
    const telecallerProgress = await Promise.all(
      teamMembers.map(async (m) => {
        const ownerOr = [{ assignedTo: m._id }, { telecallerId: m._id }, { salesExecutiveId: m._id }];
        const assignedFilter = rangeStart
          ? { ...baseScope, $or: ownerOr, createdAt: { $gte: rangeStart } }
          : { ...baseScope, $or: ownerOr };

        const [
          totalAssigned,
          newUntouched,
          activePipeline,
          handedOverCount,
          convertedCount,
          lostCount,
          overdueFollowUpsMember,
          todayDueMember,
          callsInRangeAgg,
          callsTodayAgg,
          waInRangeAgg,
          connectedAgg,
          lastActAgg,
        ] = await Promise.all([
          Inquiry.countDocuments(assignedFilter),
          Inquiry.countDocuments({ ...baseScope, assignedTo: m._id, stage: 'new' }),
          Inquiry.countDocuments({ ...baseScope, assignedTo: m._id, stage: { $nin: ['new', 'converted', 'lost'] } }),
          Inquiry.countDocuments({ ...assignedFilter, $or: [{ stage: 'handed_over' }, { handedOverAt: { $exists: true, $ne: null } }] }),
          Inquiry.countDocuments({ ...assignedFilter, stage: 'converted' }),
          Inquiry.countDocuments({ ...assignedFilter, stage: 'lost' }),
          Inquiry.countDocuments({ ...baseScope, assignedTo: m._id, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $lt: now } }),
          Inquiry.countDocuments({ ...baseScope, assignedTo: m._id, stage: { $nin: ['converted', 'lost'] }, nextFollowUpAt: { $gte: startOfDay, $lte: endOfDay } }),
          Inquiry.aggregate([
            { $match: baseScope },
            { $unwind: '$activities' },
            { $match: { 'activities.addedBy': m._id, 'activities.action': 'call_logged', ...activityDateCond } },
            { $count: 'count' },
          ]),
          Inquiry.aggregate([
            { $match: baseScope },
            { $unwind: '$activities' },
            { $match: { 'activities.addedBy': m._id, 'activities.action': 'call_logged', 'activities.createdAt': { $gte: startOfDay } } },
            { $count: 'count' },
          ]),
          Inquiry.aggregate([
            { $match: baseScope },
            { $unwind: '$activities' },
            { $match: { 'activities.addedBy': m._id, 'activities.action': 'whatsapp_sent', ...activityDateCond } },
            { $count: 'count' },
          ]),
          Inquiry.aggregate([
            { $match: baseScope },
            { $unwind: '$activities' },
            {
              $match: {
                'activities.addedBy': m._id,
                'activities.action': 'call_logged',
                'activities.outcome': { $in: ['connected', 'interested', 'callback_requested'] },
                ...activityDateCond,
              },
            },
            { $count: 'count' },
          ]),
          Inquiry.aggregate([
            { $match: baseScope },
            { $unwind: '$activities' },
            { $match: { 'activities.addedBy': m._id } },
            { $sort: { 'activities.createdAt': -1 } },
            { $limit: 1 },
            { $project: { createdAt: '$activities.createdAt' } },
          ]),
        ]);

        const callsInRange = callsInRangeAgg[0]?.count || 0;
        const connectedMember = connectedAgg[0]?.count || 0;

        return {
          ...m,
          totalAssigned,
          newUntouched,
          activePipeline,
          handedOverCount,
          convertedCount,
          lostCount,
          overdueFollowUps: overdueFollowUpsMember,
          todayDueFollowUps: todayDueMember,
          callsInRange,
          callsToday: callsTodayAgg[0]?.count || 0,
          whatsappInRange: waInRangeAgg[0]?.count || 0,
          connectedCallsInRange: connectedMember,
          contactabilityRate: callsInRange > 0 ? Math.round((connectedMember / callsInRange) * 100) : 0,
          conversionRate: totalAssigned > 0 ? Math.round((convertedCount / totalAssigned) * 100) : 0,
          lastActivityAt: lastActAgg[0]?.createdAt || m.lastLogin || null,
        };
      })
    );

    // Rank by conversions then calls
    telecallerProgress.sort((a, b) => (b.convertedCount - a.convertedCount) || (b.callsInRange - a.callsInRange));

    res.json({
      success: true,
      report: {
        range,
        summary: {
          totalInRange,
          convertedInRange,
          lostInRange,
          untouched24h,
          unassignedOpen,
          overdueFollowUps,
          todayDueFollowUps,
          totalCallsLogged,
          totalWhatsappSent: totalWhatsappSentAgg[0]?.count || 0,
          connectedCalls,
          contactabilityRate: totalCallsLogged > 0 ? Math.round((connectedCalls / totalCallsLogged) * 100) : 0,
          conversionRate: totalInRange > 0 ? Math.round((convertedInRange / totalInRange) * 100) : 0,
        },
        dailyTrend,
        callOutcomes: callOutcomesAgg.map((c) => ({ outcome: c._id, count: c.count })),
        courseBreakdown: courseAgg.map((c) => ({
          course: c._id || 'General Enquiry',
          count: c.count,
          converted: c.converted,
          conversionRate: c.count > 0 ? Math.round((c.converted / c.count) * 100) : 0,
        })),
        sourceBreakdown: sourceAgg.map((s) => ({
          source: s._id || 'website_enquiry',
          count: s.count,
          converted: s.converted,
          conversionRate: s.count > 0 ? Math.round((s.converted / s.count) * 100) : 0,
        })),
        stageBreakdown: stageAgg.map((s) => ({ stage: s._id, count: s.count })),
        telecallerProgress,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- SINGLE LEAD ACTIONS ----

router.get('/:id', protect, partnerOrAdmin, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id).populate(POPULATE_FIELDS);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (req.user.role === 'staff') {
      const uid = String(req.user._id);
      const isMine = [inquiry.assignedTo?._id || inquiry.assignedTo, inquiry.telecallerId?._id || inquiry.telecallerId, inquiry.salesExecutiveId?._id || inquiry.salesExecutiveId]
        .some((v) => v && String(v) === uid);
      if (!isMine) return res.status(403).json({ success: false, message: 'This lead is not assigned to you' });
    }
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id/status', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { status, stage, priority, lostReason } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });

    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (req.user.role === 'staff') {
      const uid = String(req.user._id);
      const isMine = [inquiry.assignedTo, inquiry.telecallerId, inquiry.salesExecutiveId].some((v) => v && String(v) === uid);
      if (!isMine) return res.status(403).json({ success: false, message: 'Not authorized for this lead' });
    }

    const prevStage = inquiry.stage || 'new';
    const nextStage = stage || (status ? statusToStage(status) : prevStage);
    const nextStatus = status || stageToStatus(nextStage);

    inquiry.stage = nextStage;
    inquiry.status = nextStatus;
    if (priority) inquiry.priority = priority;
    if (lostReason !== undefined) inquiry.lostReason = lostReason;
    if (nextStage === 'converted' && !inquiry.convertedAt) inquiry.convertedAt = new Date();

    if (prevStage !== nextStage || priority) {
      inquiry.activities.push({
        action: 'stage_changed',
        summary: `Updated stage: ${prevStage} → ${nextStage}${priority ? ` • Priority: ${priority}` : ''}${lostReason ? ` (${lostReason})` : ''}`,
        stageFrom: prevStage,
        stageTo: nextStage,
        addedBy: req.user._id,
        addedByName: req.user.name,
        addedByRole: req.user.staffType || req.user.role,
        createdAt: new Date(),
      });
    }

    await inquiry.save();
    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add dedicated counsellor remark (visible in Staff Desk & Department Admin Panel)
router.post('/:id/remark', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { remark } = req.body;
    if (!remark || !String(remark).trim()) {
      return res.status(400).json({ success: false, message: 'Remark text is required' });
    }
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });

    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (req.user.role === 'staff') {
      const uid = String(req.user._id);
      const isMine = [inquiry.assignedTo, inquiry.telecallerId, inquiry.salesExecutiveId].some((v) => v && String(v) === uid);
      if (!isMine) return res.status(403).json({ success: false, message: 'Not authorized for this lead' });
    }

    appendCounsellorRemark(inquiry, req.user, remark);
    await inquiry.save();
    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/followup', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { note, outcome, followUpType, nextFollowUpAt, stage, priority } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });

    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (req.user.role === 'staff') {
      const uid = String(req.user._id);
      const isMine = [inquiry.assignedTo, inquiry.telecallerId, inquiry.salesExecutiveId].some((v) => v && String(v) === uid);
      if (!isMine) return res.status(403).json({ success: false, message: 'Not authorized for this lead' });
    }

    const noteText = note || outcome || 'Follow-up logged';
    inquiry.followUpNotes.push({ note: noteText, date: new Date(), addedBy: req.user._id });
    if (note && String(note).trim()) {
      inquiry.latestRemark = String(note).trim();
      inquiry.latestRemarkBy = req.user.name;
      inquiry.latestRemarkAt = new Date();
      inquiry.counsellorRemarks = inquiry.counsellorRemarks || [];
      inquiry.counsellorRemarks.push({
        remark: String(note).trim(),
        addedBy: req.user._id,
        addedByName: req.user.name,
        addedByRole: req.user.staffType || req.user.role,
        createdAt: new Date(),
      });
    }

    const prevStage = inquiry.stage || 'new';
    let nextStage = stage || prevStage;
    if (!stage && prevStage === 'new') {
      nextStage = outcome === 'interested' ? 'qualified' : 'contacted';
    }
    inquiry.stage = nextStage;
    inquiry.status = stageToStatus(nextStage);
    if (priority) inquiry.priority = priority;

    inquiry.lastContactedAt = new Date();
    if (!followUpType || followUpType === 'call') {
      inquiry.callCount = (inquiry.callCount || 0) + 1;
    }
    if (followUpType) inquiry.followUpType = followUpType;
    if (nextFollowUpAt) inquiry.nextFollowUpAt = new Date(nextFollowUpAt);
    else if (nextFollowUpAt === null || nextFollowUpAt === '') inquiry.nextFollowUpAt = undefined;

    inquiry.activities.push({
      action: followUpType === 'whatsapp' ? 'whatsapp_sent' : followUpType === 'call' || outcome ? 'call_logged' : 'note_added',
      summary: noteText,
      outcome: outcome || '',
      stageFrom: prevStage,
      stageTo: nextStage,
      nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : undefined,
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.staffType || req.user.role,
      createdAt: new Date(),
    });

    await inquiry.save();
    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add dedicated counsellor remark (visible in Staff Desk & Department Admin Panel)
router.post('/:id/remark', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { remark } = req.body;
    if (!remark || !String(remark).trim()) {
      return res.status(400).json({ success: false, message: 'Remark text is required' });
    }
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });

    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (req.user.role === 'staff') {
      const uid = String(req.user._id);
      const isMine = [inquiry.assignedTo, inquiry.telecallerId, inquiry.salesExecutiveId].some((v) => v && String(v) === uid);
      if (!isMine) return res.status(403).json({ success: false, message: 'Not authorized for this lead' });
    }

    appendCounsellorRemark(inquiry, req.user, remark);
    await inquiry.save();
    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id/assign', protect, leadAdminOrSuperAdmin, async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });

    let targetUser = null;
    if (assignedTo) {
      targetUser = await User.findById(assignedTo);
      if (!targetUser) return res.status(404).json({ success: false, message: 'Assignee not found' });
    }

    inquiry.assignedTo = targetUser ? targetUser._id : null;
    inquiry.assignedBy = req.user._id;
    inquiry.assignedAt = targetUser ? new Date() : null;
    if (targetUser) {
      if (targetUser.staffType === 'sales_executive') inquiry.salesExecutiveId = targetUser._id;
      else inquiry.telecallerId = targetUser._id;
    }

    inquiry.activities.push({
      action: 'assigned',
      summary: targetUser
        ? `Assigned to ${targetUser.name} (${targetUser.staffType || targetUser.role})`
        : 'Lead unassigned',
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.role,
      createdAt: new Date(),
    });

    await inquiry.save();

    if (targetUser) {
      await notifyAssignee(
        targetUser._id,
        req.user._id,
        `Lead Assigned: ${inquiry.name}`,
        `${inquiry.name} (${inquiry.phone}) — ${inquiry.courseInterest || inquiry.type} assigned by ${req.user.name}.`
      );
    }

    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Telecaller -> Sales Executive Handover
router.post('/:id/handover', protect, leadStaffAccess, async (req, res) => {
  try {
    const { salesExecutiveId, note, nextFollowUpAt } = req.body;
    if (!salesExecutiveId) {
      return res.status(400).json({ success: false, message: 'Please select a Sales Executive for handover' });
    }

    const [inquiry, salesExec] = await Promise.all([
      Inquiry.findById(req.params.id),
      User.findById(salesExecutiveId),
    ]);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });
    if (!salesExec) return res.status(404).json({ success: false, message: 'Sales Executive not found' });

    const prevStage = inquiry.stage || 'new';
    inquiry.salesExecutiveId = salesExec._id;
    if (!inquiry.telecallerId && req.user.staffType === 'telecaller') {
      inquiry.telecallerId = req.user._id;
    }
    inquiry.assignedTo = salesExec._id;
    inquiry.handedOverAt = new Date();
    inquiry.stage = 'handed_over';
    inquiry.status = 'contacted';
    inquiry.priority = 'hot';
    if (nextFollowUpAt) inquiry.nextFollowUpAt = new Date(nextFollowUpAt);

    const summary = `Handed over to Sales Executive ${salesExec.name}${note ? `: ${note}` : ''}`;
    inquiry.followUpNotes.push({ note: summary, date: new Date(), addedBy: req.user._id });
    inquiry.activities.push({
      action: 'handed_over',
      summary,
      stageFrom: prevStage,
      stageTo: 'handed_over',
      nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : undefined,
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.staffType || req.user.role,
      createdAt: new Date(),
    });

    await inquiry.save();

    await notifyAssignee(
      salesExec._id,
      req.user._id,
      `Qualified Lead Handover: ${inquiry.name}`,
      `${req.user.name} qualified & handed over ${inquiry.name} (${inquiry.phone}) to you.`
    );

    const populated = await Inquiry.findById(inquiry._id).populate(POPULATE_FIELDS);
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, partnerOrAdmin, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found' });
    if (req.user.role === 'staff') {
      return res.status(403).json({ success: false, message: 'Staff members cannot delete leads' });
    }
    if (req.user.role === 'partner' && (!req.user.partnerId || String(inquiry.partnerId) !== String(req.user.partnerId))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await Inquiry.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Lead deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
