const mongoose = require('mongoose');

const leadSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true },
  autoAssignEnabled: { type: Boolean, default: false },
  autoAssignTarget: { type: String, enum: ['telecaller', 'sales_executive', 'both'], default: 'telecaller' },
  lastAssignedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  duplicatePhoneAction: { type: String, enum: ['update_existing', 'create_new'], default: 'update_existing' },
  whatsappTemplates: {
    type: [{
      name: { type: String, required: true },
      message: { type: String, required: true },
    }],
    default: [
      {
        name: 'Course Welcome & Details',
        message: 'Namaste {{name}}, thank you for enquiring about {{course}}. Our admission desk would love to help you with syllabus, fees & batch timings. Let us know a good time to call!',
      },
      {
        name: 'Admission Link',
        message: 'Hi {{name}}, you can complete your admission form for {{course}} directly here: {{admissionLink}}',
      },
      {
        name: 'Missed Call Follow-up',
        message: 'Hi {{name}}, we tried reaching you regarding your enquiry for {{course}}. Please reply or call us back when free.',
      },
    ],
  },
}, { timestamps: true });

module.exports = mongoose.model('LeadSettings', leadSettingsSchema);
