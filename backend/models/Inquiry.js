const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  leadCode: { type: String, unique: true, sparse: true },
  type: { type: String, enum: ['student', 'partner', 'counselling', 'general'], default: 'student' },
  partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Partner' },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  normalizedPhone: { type: String, index: true },
  email: { type: String, lowercase: true, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  courseInterest: { type: String },
  instituteName: { type: String },
  location: { type: String },
  spaceArea: { type: String },
  message: { type: String },

  // Legacy status (kept synced for backward compatibility across existing dashboards)
  status: {
    type: String,
    enum: ['new', 'contacted', 'admitted', 'rejected', 'approved'],
    default: 'new',
  },

  // Full CRM Pipeline Stage & Priority
  stage: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'handed_over', 'counselling_scheduled', 'application_sent', 'converted', 'lost'],
    default: 'new',
    index: true,
  },
  priority: {
    type: String,
    enum: ['hot', 'warm', 'cold'],
    default: 'warm',
  },
  lostReason: { type: String, default: '' },

  // Attribution & Source Tracking
  source: { type: String, default: 'website_enquiry' },
  departmentSlug: { type: String, default: '' },
  utmSource: { type: String, default: '' },
  utmMedium: { type: String, default: '' },
  utmCampaign: { type: String, default: '' },
  pageUrl: { type: String, default: '' },

  // Assignment & 2-Tier Funnel Tracking (Telecaller -> Sales Executive)
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  telecallerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  salesExecutiveId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedAt: { type: Date },
  handedOverAt: { type: Date },

  // Follow-up & Call Scheduling
  nextFollowUpAt: { type: Date, index: true },
  followUpType: { type: String, enum: ['call', 'whatsapp', 'email', 'visit', ''], default: 'call' },
  lastContactedAt: { type: Date },
  callCount: { type: Number, default: 0 },

  // Deduplication / Re-enquiry Tracking
  reEnquiryCount: { type: Number, default: 0 },
  lastReEnquiredAt: { type: Date },

  // Conversion Link
  convertedStudentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  convertedAt: { type: Date },

  // Legacy followUpNotes (kept in sync for partner/existing readers)
  followUpNotes: [{
    note: { type: String },
    date: { type: Date, default: Date.now },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],

  // Rich Activity Timeline
  activities: [{
    action: { type: String, required: true }, // created, re_enquired, assigned, handed_over, call_logged, whatsapp_sent, note_added, stage_changed, converted
    summary: { type: String, required: true },
    outcome: { type: String, default: '' }, // connected, busy, no_answer, switched_off, wrong_number, interested, callback_requested, not_interested
    stageFrom: { type: String, default: '' },
    stageTo: { type: String, default: '' },
    nextFollowUpAt: { type: Date },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    addedByName: { type: String, default: 'System' },
    addedByRole: { type: String, default: 'system' },
    createdAt: { type: Date, default: Date.now },
  }],

  // Counsellor Remarks (visible across Staff Desk & Department Admin Panel)
  latestRemark: { type: String, default: '' },
  latestRemarkBy: { type: String, default: '' },
  latestRemarkAt: { type: Date },
  counsellorRemarks: [{
    remark: { type: String, required: true, trim: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    addedByName: { type: String, default: 'Counsellor' },
    addedByRole: { type: String, default: 'counsellor' },
    createdAt: { type: Date, default: Date.now },
  }],

  // Unit Isolation & Selective Sharing
  unitScope: { type: String, default: '' },
  sharedWithSuperAdmin: { type: Boolean, default: false },
  sharedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Inquiry', inquirySchema);
