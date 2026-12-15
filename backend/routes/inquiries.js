const express = require('express');
const Inquiry = require('../models/Inquiry');
const { protect, partnerOrAdmin, superAdminOnly } = require('../middleware/auth');
const { applySuperAdminScopeFilter } = require('../utils/unitScopeFilter');

const router = express.Router();

router.post('/public/central', async (req, res) => {
  try {
    const { name, phone, email, courseInterest, message } = req.body;
    const inquiry = await Inquiry.create({
      type: 'student',
      name,
      phone,
      email,
      courseInterest,
      message,
    });
    res.status(201).json({ success: true, message: 'Inquiry submitted successfully', inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/partner', async (req, res) => {
  try {
    const { instituteName, contactName, phone, email, location, spaceArea, message } = req.body;
    const inquiry = await Inquiry.create({
      type: 'partner',
      name: contactName,
      phone,
      email,
      instituteName,
      location,
      spaceArea,
      message,
    });
    res.status(201).json({ success: true, message: 'Partner inquiry submitted successfully', inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/:partnerId', async (req, res) => {
  try {
    const { name, phone, email, courseInterest, message } = req.body;
    const inquiry = await Inquiry.create({
      type: 'student',
      partnerId: req.params.partnerId,
      name,
      phone,
      email,
      courseInterest,
      message,
    });
    res.status(201).json({ success: true, message: 'Inquiry submitted successfully', inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/', protect, partnerOrAdmin, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'partner') {
      if (!req.user.partnerId) return res.json({ success: true, count: 0, inquiries: [] });
      filter.partnerId = req.user.partnerId;
      filter.type = 'student';
    } else {
      if (req.query.type) {
        filter.type = req.query.type;
      }
    }
    if (req.query.status) filter.status = req.query.status;
    applySuperAdminScopeFilter(filter, req.user);
    const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: inquiries.length, inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Stats endpoint — must be before /:id routes
router.get('/stats', protect, superAdminOnly, async (req, res) => {
  try {
    const stats = await Inquiry.aggregate([
      {
        $group: {
          _id: { type: '$type', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);
    const result = {
      student: { new: 0, contacted: 0, admitted: 0, rejected: 0, approved: 0, total: 0 },
      partner: { new: 0, contacted: 0, admitted: 0, rejected: 0, approved: 0, total: 0 },
      grandTotal: 0,
      todayLeads: 0,
      todayFollowUps: 0,
    };
    stats.forEach(s => {
      const t = s._id.type || 'student';
      const st = s._id.status || 'new';
      if (result[t]) {
        result[t][st] = (result[t][st] || 0) + s.count;
        result[t].total += s.count;
      }
      result.grandTotal += s.count;
    });

    // Today's leads (created today)
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    result.todayLeads = await Inquiry.countDocuments({ createdAt: { $gte: startOfDay } });

    // Today's follow-ups (followUpNotes added today)
    const todayFollowUps = await Inquiry.aggregate([
      { $unwind: '$followUpNotes' },
      { $match: { 'followUpNotes.date': { $gte: startOfDay } } },
      { $count: 'count' },
    ]);
    result.todayFollowUps = todayFollowUps.length > 0 ? todayFollowUps[0].count : 0;

    res.json({ success: true, stats: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id/status', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || inquiry.partnerId.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    inquiry.status = status;
    await inquiry.save();
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/followup', protect, partnerOrAdmin, async (req, res) => {
  try {
    const { note } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || inquiry.partnerId.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    inquiry.followUpNotes.push({ note, addedBy: req.user._id });
    await inquiry.save();
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: delete inquiry
router.delete('/:id', protect, partnerOrAdmin, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || inquiry.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await Inquiry.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Inquiry deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: assign inquiry to a staff member
router.put('/:id/assign', protect, superAdminOnly, async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
    inquiry.assignedTo = assignedTo || null;
    await inquiry.save();
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
