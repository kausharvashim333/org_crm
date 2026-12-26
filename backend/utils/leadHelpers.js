const Inquiry = require('../models/Inquiry');
const LeadSettings = require('../models/LeadSettings');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { inferDepartmentSlugFromLead } = require('./departmentMatcher');

const STAGE_TO_STATUS = {
  new: 'new',
  contacted: 'contacted',
  qualified: 'contacted',
  handed_over: 'contacted',
  counselling_scheduled: 'contacted',
  application_sent: 'contacted',
  converted: 'admitted',
  lost: 'rejected',
};

const STATUS_TO_STAGE = {
  new: 'new',
  contacted: 'contacted',
  admitted: 'converted',
  approved: 'converted',
  rejected: 'lost',
};

function normalizePhone(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

function generateLeadCode() {
  const year = new Date().getFullYear();
  const suffix = String(Date.now()).slice(-5) + String(Math.floor(10 + Math.random() * 90));
  return `LD-${year}-${suffix}`;
}

function stageToStatus(stage) {
  return STAGE_TO_STATUS[stage] || 'contacted';
}

function statusToStage(status) {
  return STATUS_TO_STAGE[status] || 'new';
}

async function getLeadSettings() {
  let settings = await LeadSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await LeadSettings.create({ key: 'global' });
  }
  return settings;
}

async function notifyAssignee(userId, fromUserId, title, message) {
  if (!userId) return;
  try {
    await Notification.create({
      title,
      message,
      type: 'individual',
      fromUserId: fromUserId || undefined,
      toUserId: userId,
    });
  } catch (err) {
    console.error('[Lead Notification Error]', err.message);
  }
}

async function pickRoundRobinAssignee(unitScope = '') {
  const settings = await getLeadSettings();
  if (!settings.autoAssignEnabled) return null;

  const targetFilter =
    settings.autoAssignTarget === 'both'
      ? { $in: ['telecaller', 'sales_executive'] }
      : settings.autoAssignTarget || 'telecaller';

  const userQuery = {
    role: 'staff',
    staffType: targetFilter,
    isActive: true,
    autoAssignLeads: true,
  };

  let candidates = await User.find(userQuery).sort({ createdAt: 1, _id: 1 });
  if (!candidates.length) return null;

  // Filter out candidates matching specific unitScope if any exist for that unit
  if (unitScope) {
    const unitMatched = candidates.filter((u) => u.unitScope === unitScope);
    if (unitMatched.length > 0) candidates = unitMatched;
  }

  // Filter out users who hit dailyLeadCap
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const eligible = [];
  for (const cand of candidates) {
    if (cand.dailyLeadCap && cand.dailyLeadCap > 0) {
      const todayAssigned = await Inquiry.countDocuments({
        assignedTo: cand._id,
        assignedAt: { $gte: startOfDay },
      });
      if (todayAssigned >= cand.dailyLeadCap) continue;
    }
    eligible.push(cand);
  }

  if (!eligible.length) return null;

  let nextUser = eligible[0];
  if (settings.lastAssignedUserId) {
    const idx = eligible.findIndex((u) => String(u._id) === String(settings.lastAssignedUserId));
    if (idx >= 0 && idx + 1 < eligible.length) {
      nextUser = eligible[idx + 1];
    }
  }

  settings.lastAssignedUserId = nextUser._id;
  await settings.save();
  return nextUser;
}

async function createOrMergePublicLead(payload = {}) {
  const {
    type = 'student',
    partnerId,
    courseId,
    name,
    phone,
    email,
    city,
    state,
    courseInterest,
    instituteName,
    location,
    spaceArea,
    message,
    source = 'website_enquiry',
    departmentSlug = '',
    unitScope = '',
    utmSource = '',
    utmMedium = '',
    utmCampaign = '',
    pageUrl = '',
    priority,
    assignedTo,
    sharedWithSuperAdmin = false,
    addedByUser = null,
  } = payload;

  if (!name || !phone) {
    throw new Error('Name and phone are required');
  }

  const resolvedDepartmentSlug =
    departmentSlug ||
    unitScope ||
    (await inferDepartmentSlugFromLead({ courseInterest, courseId }));

  const normalizedPhone = normalizePhone(phone);
  const settings = await getLeadSettings();

  // Duplicate phone check within same unitScope & lead type
  if (normalizedPhone && settings.duplicatePhoneAction !== 'create_new') {
    const dupQuery = {
      normalizedPhone,
      type: type || 'student',
      unitScope: unitScope || { $in: [null, ''] },
    };
    if (partnerId) {
      dupQuery.partnerId = partnerId;
    }

    const existing = await Inquiry.findOne(dupQuery).sort({ createdAt: -1 });
    if (existing) {
      existing.reEnquiryCount = (existing.reEnquiryCount || 0) + 1;
      existing.lastReEnquiredAt = new Date();
      if (email && !existing.email) existing.email = email;
      if (city && !existing.city) existing.city = city;
      if (state && !existing.state) existing.state = state;
      if (courseId && !existing.courseId) existing.courseId = courseId;
      if (courseInterest) existing.courseInterest = courseInterest;
      if (resolvedDepartmentSlug && !existing.departmentSlug) existing.departmentSlug = resolvedDepartmentSlug;

      // Escalate priority on repeat enquiry
      if (existing.priority === 'cold') existing.priority = 'warm';
      else existing.priority = 'hot';

      // Re-open if previously lost
      const stageFrom = existing.stage;
      if (existing.stage === 'lost') {
        existing.stage = 'new';
        existing.status = 'new';
      }

      const reMsg = `Re-enquired via ${source}${courseInterest ? ` for ${courseInterest}` : ''}${message ? ` — "${message}"` : ''}`;
      existing.followUpNotes.push({
        note: `[Re-Enquiry #${existing.reEnquiryCount}] ${reMsg}`,
        date: new Date(),
        addedBy: addedByUser?._id,
      });
      existing.activities.push({
        action: 're_enquired',
        summary: reMsg,
        stageFrom,
        stageTo: existing.stage,
        addedBy: addedByUser?._id,
        addedByName: addedByUser?.name || name,
        addedByRole: addedByUser?.role || 'visitor',
        createdAt: new Date(),
      });

      await existing.save();

      if (existing.assignedTo) {
        await notifyAssignee(
          existing.assignedTo,
          addedByUser?._id,
          `Re-Enquiry: ${existing.name}`,
          `${existing.name} (${existing.phone}) submitted a new enquiry via ${source}. Follow up soon!`
        );
      }

      return { inquiry: existing, isDuplicate: true };
    }
  }

  const leadData = {
    leadCode: generateLeadCode(),
    type,
    partnerId: partnerId || undefined,
    courseId: courseId || undefined,
    name: String(name).trim(),
    phone: String(phone).trim(),
    normalizedPhone,
    email: email ? String(email).toLowerCase().trim() : undefined,
    city,
    state,
    courseInterest,
    instituteName,
    location,
    spaceArea,
    message,
    status: 'new',
    stage: 'new',
    priority: priority || (type === 'partner' ? 'hot' : 'warm'),
    source,
    departmentSlug: resolvedDepartmentSlug,
    utmSource,
    utmMedium,
    utmCampaign,
    pageUrl,
    unitScope: unitScope || '',
    sharedWithSuperAdmin: Boolean(sharedWithSuperAdmin),
    sharedAt: sharedWithSuperAdmin ? new Date() : undefined,
    activities: [{
      action: 'created',
      summary: `Lead captured via ${source}${courseInterest ? ` (${courseInterest})` : ''}`,
      stageTo: 'new',
      addedBy: addedByUser?._id,
      addedByName: addedByUser?.name || String(name).trim(),
      addedByRole: addedByUser?.role || 'visitor',
      createdAt: new Date(),
    }],
  };

  let assignedUser = null;
  if (assignedTo) {
    assignedUser = await User.findById(assignedTo);
  } else if (!partnerId && !unitScope && type !== 'partner') {
    assignedUser = await pickRoundRobinAssignee(unitScope);
  }

  if (assignedUser) {
    leadData.assignedTo = assignedUser._id;
    leadData.assignedAt = new Date();
    if (assignedUser.staffType === 'sales_executive') {
      leadData.salesExecutiveId = assignedUser._id;
    } else {
      leadData.telecallerId = assignedUser._id;
    }
    leadData.activities.push({
      action: 'assigned',
      summary: `${assignedTo ? 'Assigned' : 'Auto-assigned (Round-Robin)'} to ${assignedUser.name} (${assignedUser.staffType || assignedUser.role})`,
      addedBy: addedByUser?._id,
      addedByName: addedByUser?.name || 'Auto-Router',
      addedByRole: addedByUser?.role || 'system',
      createdAt: new Date(),
    });
  }

  const inquiry = await Inquiry.create(leadData);

  if (assignedUser) {
    await notifyAssignee(
      assignedUser._id,
      addedByUser?._id,
      `New Lead Assigned: ${inquiry.name}`,
      `${inquiry.name} (${inquiry.phone}) — ${inquiry.courseInterest || inquiry.type} assigned to you.`
    );
  }

  return { inquiry, isDuplicate: false };
}

async function markLeadConverted({ leadId, phone, email, unitScope, studentId, user }) {
  try {
    const orConditions = [];
    if (leadId) orConditions.push({ _id: leadId });
    if (phone) {
      const normalized = normalizePhone(phone);
      if (normalized) orConditions.push({ normalizedPhone: normalized });
    }
    if (email) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (cleanEmail) orConditions.push({ email: cleanEmail });
    }
    if (orConditions.length === 0) return null;

    const filter = {
      stage: { $ne: 'converted' },
      $or: orConditions,
    };
    if (unitScope) {
      filter.$and = [
        {
          $or: [
            { unitScope },
            { departmentSlug: unitScope },
            { unitScope: { $in: [null, ''] } },
            { unitScope: { $exists: false } },
          ],
        },
      ];
    }

    const leads = await Inquiry.find(filter).sort({ createdAt: -1 });
    if (!leads || leads.length === 0) return null;

    const now = new Date();
    for (const lead of leads) {
      const stageFrom = lead.stage || 'new';
      lead.stage = 'converted';
      lead.status = 'admitted';
      lead.convertedStudentId = studentId || lead.convertedStudentId;
      lead.convertedAt = now;
      lead.activities.push({
        action: 'converted',
        summary: 'Lead converted to Student Admission',
        stageFrom,
        stageTo: 'converted',
        addedBy: user?._id,
        addedByName: user?.name || 'Admission System',
        addedByRole: user?.role || 'system',
        createdAt: now,
      });
      await lead.save();
    }
    return leads[0];
  } catch (err) {
    console.error('[Mark Lead Converted Error]', err.message);
    return null;
  }
}

/**
 * Appends a counsellor/admin remark to an inquiry and syncs latestRemark + timeline.
 */
function appendCounsellorRemark(inquiry, user, remarkText) {
  const clean = String(remarkText || '').trim();
  if (!clean || !inquiry) return false;
  const now = new Date();
  const byName = user?.name || 'Counsellor';
  const byRole = user?.staffType || user?.role || 'counsellor';
  inquiry.counsellorRemarks = inquiry.counsellorRemarks || [];
  inquiry.counsellorRemarks.push({
    remark: clean,
    addedBy: user?._id,
    addedByName: byName,
    addedByRole: byRole,
    createdAt: now,
  });
  inquiry.latestRemark = clean;
  inquiry.latestRemarkBy = byName;
  inquiry.latestRemarkAt = now;
  inquiry.activities = inquiry.activities || [];
  inquiry.activities.push({
    action: 'remark_added',
    summary: `Remark: ${clean}`,
    addedBy: user?._id,
    addedByName: byName,
    addedByRole: byRole,
    createdAt: now,
  });
  return true;
}

module.exports = {
  normalizePhone,
  generateLeadCode,
  stageToStatus,
  statusToStage,
  getLeadSettings,
  notifyAssignee,
  pickRoundRobinAssignee,
  createOrMergePublicLead,
  markLeadConverted,
  appendCounsellorRemark,
};
