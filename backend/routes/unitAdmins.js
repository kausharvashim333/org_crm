const express = require('express');
const User = require('../models/User');
const { protect, superAdminOnly } = require('../middleware/auth');
const { UNITS } = require('../config/units');

const router = express.Router();

const UNIT_LIST = Object.values(UNITS);
const findUnit = (keyOrScope) => UNIT_LIST.find((u) => u.key === keyOrScope || u.scope === keyOrScope);
const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone || '',
  isActive: u.isActive !== false,
  unitScope: u.unitScope,
  assignedRoleName: u.assignedRoleName || '',
  lastLogin: u.lastLogin || null,
  createdAt: u.createdAt,
  isDefaultAccount: UNIT_LIST.some((x) => x.adminEmail === u.email),
});

router.use(protect, superAdminOnly);

// List every unit with its admin logins
router.get('/', async (req, res) => {
  try {
    const admins = await User.find({ role: 'unit_admin', unitScope: { $in: UNIT_LIST.map((u) => u.scope) } })
      .sort({ createdAt: 1 })
      .lean();
    const units = UNIT_LIST.map((u) => ({
      key: u.key,
      scope: u.scope,
      name: u.name,
      shortName: u.shortName,
      apiPath: u.apiPath,
      admins: admins.filter((a) => a.unitScope === u.scope).map(publicUser),
    }));
    res.json({ success: true, units });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create a new admin login for a unit
router.post('/', async (req, res) => {
  try {
    const { unitKey, name, email, phone, password } = req.body;
    const unit = findUnit(unitKey);
    if (!unit) return res.status(400).json({ success: false, message: 'Invalid unit selected' });
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    if (await User.findOne({ email: cleanEmail })) {
      return res.status(400).json({ success: false, message: 'This email is already used by another account' });
    }
    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: phone ? String(phone).trim() : '',
      password: String(password),
      role: 'unit_admin',
      unitScope: unit.scope,
      assignedRoleName: unit.adminRoleName,
      isActive: true,
    });
    res.status(201).json({ success: true, admin: publicUser(user.toObject()) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update name/phone/email, activate/deactivate, or reset password
router.put('/:id', async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'unit_admin' }).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'Unit admin not found' });

    const { name, phone, email, isActive, password } = req.body;
    if (name !== undefined) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (email !== undefined && String(email).toLowerCase().trim() !== user.email) {
      const cleanEmail = String(email).toLowerCase().trim();
      if (await User.findOne({ email: cleanEmail, _id: { $ne: user._id } })) {
        return res.status(400).json({ success: false, message: 'This email is already used by another account' });
      }
      user.email = cleanEmail;
    }
    if (isActive !== undefined) {
      if (!isActive) {
        const activeOthers = await User.countDocuments({
          role: 'unit_admin',
          unitScope: user.unitScope,
          isActive: { $ne: false },
          _id: { $ne: user._id },
        });
        if (activeOthers === 0) {
          return res.status(400).json({ success: false, message: 'Each unit needs at least one active admin. Add another admin first.' });
        }
      }
      user.isActive = Boolean(isActive);
    }
    if (password) {
      if (String(password).length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
      }
      user.password = String(password);
    }
    await user.save();
    res.json({ success: true, admin: publicUser(user.toObject()), message: password ? 'Password reset successfully' : 'Admin updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete an admin login (the last admin of a unit cannot be deleted)
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'unit_admin' });
    if (!user) return res.status(404).json({ success: false, message: 'Unit admin not found' });
    const others = await User.countDocuments({ role: 'unit_admin', unitScope: user.unitScope, _id: { $ne: user._id } });
    if (others === 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete the only admin of this unit. Add another admin first.' });
    }
    await user.deleteOne();
    res.json({ success: true, message: 'Unit admin deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
