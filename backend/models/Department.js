const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  shortLabel: { type: String, trim: true, default: '' },
  code: { type: String, trim: true, default: '' },
  centerTypeMatch: { type: String, trim: true, default: '' },
  icon: { type: String, default: 'book' },
  logo: { type: String, default: '' },
  themeColor: { type: String, default: '#2563eb' },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  showInHero: { type: Boolean, default: true },

  hero: {
    badge: { type: String, default: 'Organization Unit' },
    heading: { type: String, default: '' },
    subheading: { type: String, default: '' },
    description: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    bannerOpacity: { type: Number, default: 40 },
    ctaPrimaryText: { type: String, default: 'Apply for Admission' },
    ctaPrimaryLink: { type: String, default: '/admission' },
    ctaSecondaryText: { type: String, default: 'Explore Courses' },
    ctaSecondaryLink: { type: String, default: '/courses' },
  },

  stats: [{
    label: { type: String, default: '' },
    value: { type: String, default: '' },
    icon: { type: String, default: 'award' },
  }],

  about: {
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    mission: { type: String, default: '' },
    vision: { type: String, default: '' },
    highlights: [{
      icon: { type: String, default: 'check' },
      title: { type: String, default: '' },
      description: { type: String, default: '' },
    }],
  },

  services: [{
    title: { type: String, default: '' },
    duration: { type: String, default: '' },
    description: { type: String, default: '' },
    topics: [{ type: String }],
  }],

  notices: [{
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    category: { type: String, default: 'General' },
    date: { type: Date, default: Date.now },
    badge: { type: String, default: 'New' },
    pdfUrl: { type: String, default: '' },
  }],

  gallery: [{
    url: { type: String, default: '' },
    caption: { type: String, default: '' },
  }],

  contact: {
    headName: { type: String, default: '' },
    headRole: { type: String, default: 'Department Coordinator' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    officeHours: { type: String, default: 'Mon - Sat: 9:00 AM - 6:00 PM' },
  },
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
