const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Fee = require('../models/Fee');
const Certificate = require('../models/Certificate');
const Inquiry = require('../models/Inquiry');
const Material = require('../models/Material');
const Attendance = require('../models/Attendance');
const Department = require('../models/Department');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

/**
 * Builds an isolated Admin + Student portal router for one organization unit.
 * @param {object} UNIT - entry from backend/config/units.js
 */
const createUnitPortalRouter = (UNIT) => {
const router = express.Router();
const UNIT_SCOPE = UNIT.scope;

const JWT_SECRET = process.env.JWT_SECRET || 'liliorg_production_jwt_secret_key_9876543210';

const generateToken = (userId) =>
  jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// Seeds the default admin login only when this unit has no admin account at all.
// Once Super Admin manages unit admins (Units -> Unit Admin Logins), defaults are never recreated.
const ensureUnitAdminUser = async () => {
  const existing = await User.findOne({ role: 'unit_admin', unitScope: UNIT_SCOPE }).select('_id');
  if (existing) return existing;
  if (await User.findOne({ email: UNIT.adminEmail }).select('_id')) return null;
  return User.create({
    name: UNIT.adminRoleName,
    email: UNIT.adminEmail,
    password: UNIT.adminPassword,
    phone: UNIT.adminPhone,
    role: 'unit_admin',
    unitScope: UNIT_SCOPE,
    assignedRoleName: UNIT.adminRoleName,
    isActive: true,
  });
};

const unitAdminOnly = (req, res, next) => {
  const isUnitAdmin = req.user?.role === 'unit_admin' && req.user?.unitScope === UNIT_SCOPE;
  if (!isUnitAdmin) {
    return res.status(403).json({
      success: false,
      message: `${UNIT.adminRoleName} access required`,
    });
  }
  next();
};

const computeGrade = (marksObtained, maxMarks) => {
  const pct = maxMarks > 0 ? (marksObtained / maxMarks) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
};

const generateRollAndAdmit = (exam, student, idxOffset = 1) => {
  const prefix = (exam.examCode || 'EXM').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const stuSuffix = student?.studentIdNo
    ? student.studentIdNo.replace(/[^A-Z0-9]/gi, '').slice(-4)
    : String(idxOffset).padStart(4, '0');
  return {
    rollNumber: `${prefix}-${stuSuffix}`,
    admitCardCode: `ADM-${exam._id.toString().slice(-4).toUpperCase()}-${String(idxOffset).padStart(3, '0')}`,
    seatNo: `S-${String(idxOffset).padStart(3, '0')}`,
  };
};

// ==========================================
// SEPARATE UNIT AUTHENTICATION
// ==========================================

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, mode } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email/ID and password' });
    }

    const cleanIdentifier = String(email).toLowerCase().trim();
    const cleanPassword = String(password).trim();

    if (mode === 'admin') {
      await ensureUnitAdminUser();
      let user = await User.findOne({
        email: cleanIdentifier,
        role: 'unit_admin',
        unitScope: UNIT_SCOPE,
      }).select('+password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: `Invalid ${UNIT.adminRoleName} credentials. Main Super Admin login is separate.`,
        });
      }

      const isMatch = await user.matchPassword(cleanPassword);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      if (user.isActive === false) {
        return res.status(403).json({ success: false, message: 'This unit admin account is deactivated. Contact Super Admin.' });
      }

      user.lastLogin = new Date();
      await user.save();

      return res.json({
        success: true,
        token: generateToken(user._id),
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          unitScope: user.unitScope,
          assignedRoleName: user.assignedRoleName || UNIT.adminRoleName,
        },
      });
    }

    // Student login for this unit
    let user = await User.findOne({
      $or: [{ email: cleanIdentifier }, { phone: cleanIdentifier }],
      role: 'student',
    }).select('+password');

    // Also allow matching by Student ID No if registered in this unit
    if (!user) {
      const stuByNo = await Student.findOne({
        unitScope: UNIT_SCOPE,
        $or: [
          { studentIdNo: new RegExp(`^${cleanIdentifier}$`, 'i') },
          { email: cleanIdentifier },
          { phone: cleanIdentifier },
        ],
      });
      if (stuByNo?.userId) {
        user = await User.findById(stuByNo.userId).select('+password');
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid student credentials' });
    }

    const stu = await Student.findOne({
      $or: [{ userId: user._id }, { email: user.email }],
      unitScope: UNIT_SCOPE,
    });

    if (!stu && user.unitScope !== UNIT_SCOPE) {
      return res.status(403).json({
        success: false,
        message: `This student account is not registered under ${UNIT.name}.`,
      });
    }

    const isMatch = await user.matchPassword(cleanPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid password' });
    }

    if (!user.unitScope) {
      user.unitScope = UNIT_SCOPE;
    }
    user.lastLogin = new Date();
    await user.save();

    return res.json({
      success: true,
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        unitScope: UNIT_SCOPE,
        studentIdNo: stu?.studentIdNo || '',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// EXCEL SKILL ADMIN PORTAL (ISOLATED DATA)
// ==========================================

router.get('/admin/dashboard', protect, unitAdminOnly, async (req, res) => {
  try {
    const scope = { unitScope: UNIT_SCOPE };
    const [
      totalStudents,
      totalCourses,
      exams,
      fees,
      totalCertificates,
      totalInquiries,
      sharedStudents,
      sharedCourses,
      sharedExams,
      sharedFees,
      sharedCertificates,
      sharedInquiries,
    ] = await Promise.all([
      Student.countDocuments(scope),
      Course.countDocuments(scope),
      Exam.find(scope).select('registrations reEvaluations status sharedWithSuperAdmin').lean(),
      Fee.find(scope).select('paidAmount pendingAmount sharedWithSuperAdmin').lean(),
      Certificate.countDocuments(scope),
      Inquiry.countDocuments(scope),
      Student.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
      Course.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
      Exam.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
      Fee.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
      Certificate.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
      Inquiry.countDocuments({ ...scope, sharedWithSuperAdmin: true }),
    ]);

    let pendingRegistrations = 0;
    let pendingReEvaluations = 0;
    exams.forEach((ex) => {
      pendingRegistrations += (ex.registrations || []).filter((r) => r.status === 'pending').length;
      pendingReEvaluations += (ex.reEvaluations || []).filter((rv) => ['pending', 'under_review'].includes(rv.status)).length;
    });

    const totalFeeCollected = fees.reduce((acc, f) => acc + (Number(f.paidAmount) || 0), 0);
    const totalFeePending = fees.reduce((acc, f) => acc + (Number(f.pendingAmount) || 0), 0);

    res.json({
      success: true,
      stats: {
        totalStudents,
        totalCourses,
        totalExams: exams.length,
        pendingRegistrations,
        pendingReEvaluations,
        totalFeeCollected,
        totalFeePending,
        totalCertificates,
        totalInquiries,
        sharedSummary: {
          students: sharedStudents,
          courses: sharedCourses,
          exams: sharedExams,
          fees: sharedFees,
          certificates: sharedCertificates,
          inquiries: sharedInquiries,
          totalShared: sharedStudents + sharedCourses + sharedExams + sharedFees + sharedCertificates + sharedInquiries,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Students (Unit Isolated) ----
router.get('/admin/students', protect, unitAdminOnly, async (req, res) => {
  try {
    const students = await Student.find({ unitScope: UNIT_SCOPE })
      .populate('courseId', 'name code')
      .sort({ createdAt: -1 });
    res.json({ success: true, students });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/students', protect, unitAdminOnly, async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      fatherName,
      city,
      state,
      courseIds,
      totalFee,
      sharedWithSuperAdmin,
    } = req.body;

    if (!fullName || !phone || !email) {
      return res.status(400).json({ success: false, message: 'Full name, email, and phone are required' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      user = await User.create({
        name: fullName.trim(),
        email: cleanEmail,
        phone: String(phone).trim(),
        password: password || 'Student@123',
        role: 'student',
        unitScope: UNIT_SCOPE,
        isActive: true,
      });
    }

    const count = await Student.countDocuments({ unitScope: UNIT_SCOPE });
    const studentIdNo = `${UNIT.codePrefix}-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const student = await Student.create({
      userId: user._id,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      fatherName: fatherName || '',
      city: city || '',
      state: state || '',
      courseId: Array.isArray(courseIds) ? courseIds : courseIds ? [courseIds] : [],
      totalFee: Number(totalFee || 0),
      pendingFee: Number(totalFee || 0),
      studentIdNo,
      status: 'active',
      approvalStatus: 'approved',
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: Boolean(sharedWithSuperAdmin),
      sharedAt: sharedWithSuperAdmin ? new Date() : undefined,
    });

    await markLeadConverted({
      leadId: req.body.leadId,
      phone: student.phone,
      email: student.email,
      unitScope: UNIT_SCOPE,
      studentId: student._id,
      user: req.user,
    });

    const populated = await Student.findById(student._id).populate('courseId', 'name code');
    res.status(201).json({ success: true, student: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/students/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const { fullName, phone, fatherName, city, state, status, courseIds, totalFee, password } = req.body;
    if (fullName !== undefined) student.fullName = fullName;
    if (phone !== undefined) student.phone = phone;
    if (fatherName !== undefined) student.fatherName = fatherName;
    if (city !== undefined) student.city = city;
    if (state !== undefined) student.state = state;
    if (status !== undefined) student.status = status;
    if (courseIds !== undefined) student.courseId = Array.isArray(courseIds) ? courseIds : [courseIds];
    if (totalFee !== undefined) student.totalFee = Number(totalFee);
    await student.save();

    if (password && student.userId) {
      const u = await User.findById(student.userId);
      if (u) {
        u.password = String(password);
        await u.save();
      }
    }

    await markLeadConverted({
      leadId: req.body.leadId,
      phone: student.phone,
      email: student.email,
      unitScope: UNIT_SCOPE,
      studentId: student._id,
      user: req.user,
    });

    const populated = await Student.findById(student._id).populate('courseId', 'name code');
    res.json({ success: true, student: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/admin/students/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const deleted = await Student.findOneAndDelete({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!deleted) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, message: 'Student deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Courses (Unit Isolated) ----
const getUnitCourseScope = async () => {
  const dept = await Department.findOne({ slug: UNIT_SCOPE }).select('name centerTypeMatch').lean();
  const centerTypes = Array.from(
    new Set([UNIT.name, UNIT.shortName, dept?.name, dept?.centerTypeMatch].filter(Boolean))
  );
  return {
    $or: [
      { unitScope: UNIT_SCOPE },
      {
        centerType: { $in: centerTypes },
        $or: [{ unitScope: { $in: [null, ''] } }, { unitScope: { $exists: false } }],
      },
    ],
  };
};

router.get('/admin/courses', protect, unitAdminOnly, async (req, res) => {
  try {
    const courseScope = await getUnitCourseScope();
    const [rawCourses, enrollAgg] = await Promise.all([
      Course.find(courseScope).sort({ createdAt: -1 }).lean(),
      Student.aggregate([
        { $match: { unitScope: UNIT_SCOPE } },
        { $unwind: '$courseId' },
        { $group: { _id: '$courseId', count: { $sum: 1 } } },
      ]),
    ]);
    const enrollMap = new Map(enrollAgg.map((e) => [String(e._id), e.count]));
    const courses = rawCourses.map((c) => ({
      ...c,
      enrolledCount: enrollMap.get(String(c._id)) || 0,
    }));
    res.json({ success: true, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/courses', protect, unitAdminOnly, async (req, res) => {
  try {
    const {
      name, code, duration, fee, monthlyFee, feeDisplayType, feeNote,
      certificateFee, registrationFee, isFree, category, description, sharedWithSuperAdmin,
    } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Course name is required' });

    const numericFee = isFree ? 0 : Number(fee || 0);
    const shouldShare = sharedWithSuperAdmin !== false;
    const course = await Course.create({
      name: name.trim(),
      code: code || '',
      duration: duration || '6 Months',
      fee: numericFee,
      studentFee: numericFee,
      salePrice: numericFee,
      monthlyFee: isFree ? 0 : Number(monthlyFee || 0),
      feeDisplayType: feeDisplayType || 'full',
      feeNote: feeNote || '',
      certificateFee: isFree ? 0 : Number(certificateFee || 0),
      registrationFee: isFree ? 0 : Number(registrationFee || 0),
      isFree: Boolean(isFree),
      category: category || UNIT.shortName,
      centerType: UNIT.name,
      description: description || '',
      isActive: true,
      approvalStatus: 'approved',
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: shouldShare,
      sharedAt: shouldShare ? new Date() : undefined,
    });
    res.status(201).json({ success: true, course: { ...course.toObject(), enrolledCount: 0 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/courses/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const courseScope = await getUnitCourseScope();
    const course = await Course.findOne({ _id: req.params.id, ...courseScope });
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    const allowed = [
      'name', 'code', 'duration', 'fee', 'monthlyFee', 'feeDisplayType', 'feeNote',
      'certificateFee', 'registrationFee', 'isFree', 'isActive', 'category', 'description', 'sharedWithSuperAdmin',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) course[key] = req.body[key];
    }
    if (course.isFree) {
      course.fee = 0;
      course.studentFee = 0;
      course.salePrice = 0;
      course.monthlyFee = 0;
      course.certificateFee = 0;
      course.registrationFee = 0;
    } else if (req.body.fee !== undefined) {
      const f = Number(req.body.fee || 0);
      course.fee = f;
      course.studentFee = f;
      course.salePrice = f;
    }
    if (req.body.sharedWithSuperAdmin !== undefined) {
      course.sharedAt = req.body.sharedWithSuperAdmin ? new Date() : undefined;
    }
    await course.save();
    res.json({ success: true, course });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/admin/courses/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const courseScope = await getUnitCourseScope();
    const deleted = await Course.findOneAndDelete({ _id: req.params.id, ...courseScope });
    if (!deleted) return res.status(404).json({ success: false, message: 'Course not found' });
    res.json({ success: true, message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Exams Suite (Unit Isolated) ----
router.get('/admin/exams', protect, unitAdminOnly, async (req, res) => {
  try {
    const exams = await Exam.find({ unitScope: UNIT_SCOPE })
      .populate('courseId', 'name code')
      .populate('registrations.studentId', 'fullName studentIdNo email phone photo')
      .populate('reEvaluations.studentId', 'fullName studentIdNo email phone')
      .populate('results.studentId', 'fullName studentIdNo email phone')
      .sort({ date: -1 });
    res.json({ success: true, exams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/exams', protect, unitAdminOnly, async (req, res) => {
  try {
    const cleanBody = { ...req.body };
    if (!cleanBody.batchId) delete cleanBody.batchId;
    if (!cleanBody.partnerId) delete cleanBody.partnerId;

    const exam = await Exam.create({
      ...cleanBody,
      departmentSlug: UNIT_SCOPE,
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: Boolean(cleanBody.sharedWithSuperAdmin),
      sharedAt: cleanBody.sharedWithSuperAdmin ? new Date() : undefined,
    });
    const populated = await Exam.findById(exam._id).populate('courseId', 'name code');
    res.status(201).json({ success: true, exam: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/exams/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    const cleanBody = { ...req.body };
    if (cleanBody.batchId === '') delete cleanBody.batchId;
    if (cleanBody.partnerId === '') delete cleanBody.partnerId;
    Object.assign(exam, cleanBody);
    await exam.save();
    const populated = await Exam.findById(exam._id).populate('courseId', 'name code');
    res.json({ success: true, exam: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/admin/exams/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const deleted = await Exam.findOneAndDelete({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!deleted) return res.status(404).json({ success: false, message: 'Exam not found' });
    res.json({ success: true, message: 'Exam deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/exams/:id/registrations/:regId', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    const reg = exam.registrations.id(req.params.regId);
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

    const student = await Student.findById(reg.studentId).select('studentIdNo');
    const approvedCount = exam.registrations.filter((r) => r.status === 'approved').length;
    const generated = generateRollAndAdmit(exam, student, approvedCount + 1);

    if (req.body.status) reg.status = req.body.status;
    if (req.body.remarks !== undefined) reg.remarks = req.body.remarks;
    if (reg.status === 'approved') {
      reg.rollNumber = req.body.rollNumber || reg.rollNumber || generated.rollNumber;
      reg.seatNo = req.body.seatNo || reg.seatNo || generated.seatNo;
      reg.admitCardCode = reg.admitCardCode || generated.admitCardCode;
      reg.approvedAt = reg.approvedAt || new Date();
    }
    await exam.save();
    res.json({ success: true, registration: reg });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/exams/:id/registrations/approve-all', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE })
      .populate('registrations.studentId', 'studentIdNo');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    let approvedCounter = exam.registrations.filter((r) => r.status === 'approved').length;
    exam.registrations.forEach((reg) => {
      if (reg.status === 'pending') {
        approvedCounter += 1;
        const generated = generateRollAndAdmit(exam, reg.studentId, approvedCounter);
        reg.status = 'approved';
        reg.rollNumber = reg.rollNumber || generated.rollNumber;
        reg.seatNo = reg.seatNo || generated.seatNo;
        reg.admitCardCode = reg.admitCardCode || generated.admitCardCode;
        reg.approvedAt = new Date();
      }
    });
    await exam.save();
    res.json({ success: true, message: 'All pending registrations approved' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/exams/:id/admit-cards/publish', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    exam.schedule = {
      ...(exam.schedule?.toObject ? exam.schedule.toObject() : exam.schedule || {}),
      admitCardPublished: Boolean(req.body.published),
    };
    await exam.save();
    res.json({ success: true, admitCardPublished: exam.schedule.admitCardPublished });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/exams/:id/results', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    exam.results = (req.body.results || []).map((r) => ({
      studentId: r.studentId,
      marksObtained: Number(r.marksObtained || 0),
      grade: r.grade || computeGrade(Number(r.marksObtained || 0), exam.maxMarks),
      status: r.status || (Number(r.marksObtained || 0) >= exam.passingMarks ? 'pass' : 'fail'),
      remarks: r.remarks || '',
    }));
    exam.status = 'result_declared';
    await exam.save();
    res.json({ success: true, exam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/exams/:id/re-evaluations/:reqId', protect, unitAdminOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    const rv = exam.reEvaluations.id(req.params.reqId);
    if (!rv) return res.status(404).json({ success: false, message: 'Re-evaluation request not found' });

    if (req.body.status) rv.status = req.body.status;
    if (req.body.adminRemarks !== undefined) rv.adminRemarks = req.body.adminRemarks;
    if (req.body.updatedMarks !== undefined && req.body.updatedMarks !== '') {
      const numericMarks = Number(req.body.updatedMarks);
      rv.updatedMarks = numericMarks;
      const grade = computeGrade(numericMarks, exam.maxMarks);
      const passFail = numericMarks >= exam.passingMarks ? 'pass' : 'fail';

      const resIdx = exam.results.findIndex((r) => r.studentId?.toString() === rv.studentId.toString());
      if (resIdx >= 0) {
        exam.results[resIdx].marksObtained = numericMarks;
        exam.results[resIdx].grade = grade;
        exam.results[resIdx].status = passFail;
      } else {
        exam.results.push({ studentId: rv.studentId, marksObtained: numericMarks, grade, status: passFail });
      }
      const subIdx = exam.submissions.findIndex((s) => s.studentId?.toString() === rv.studentId.toString());
      if (subIdx >= 0) {
        exam.submissions[subIdx].totalMarksAwarded = numericMarks;
        exam.submissions[subIdx].grade = grade;
        exam.submissions[subIdx].status = passFail;
      }
    }
    if (['approved', 'rejected'].includes(rv.status)) rv.resolvedAt = new Date();
    await exam.save();
    res.json({ success: true, reEvaluation: rv });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Fees (Unit Isolated) ----
router.get('/admin/fees', protect, unitAdminOnly, async (req, res) => {
  try {
    const fees = await Fee.find({ unitScope: UNIT_SCOPE })
      .populate('studentId', 'fullName studentIdNo phone')
      .populate('courseId', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, fees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/fees', protect, unitAdminOnly, async (req, res) => {
  try {
    const { studentId, courseId, totalFee, paidNow, mode, remarks, sharedWithSuperAdmin } = req.body;
    if (!studentId || totalFee === undefined) {
      return res.status(400).json({ success: false, message: 'Student and total fee are required' });
    }
    const total = Number(totalFee || 0);
    const paid = Number(paidNow || 0);
    const pending = Math.max(0, total - paid);
    const status = pending <= 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';
    const payments = paid > 0
      ? [{
          amount: paid,
          mode: mode || 'cash',
          receiptNo: `${UNIT.codePrefix}-RCP-${Date.now().toString().slice(-6)}`,
          collectedBy: req.user._id,
          remarks: remarks || `${UNIT.shortName} Tuition Fee`,
        }]
      : [];

    const fee = await Fee.create({
      studentId,
      courseId: courseId || undefined,
      totalFee: total,
      paidAmount: paid,
      pendingAmount: pending,
      payments,
      status,
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: Boolean(sharedWithSuperAdmin),
      sharedAt: sharedWithSuperAdmin ? new Date() : undefined,
    });
    const populated = await Fee.findById(fee._id)
      .populate('studentId', 'fullName studentIdNo phone')
      .populate('courseId', 'name');
    res.status(201).json({ success: true, fee: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/fees/:id/payment', protect, unitAdminOnly, async (req, res) => {
  try {
    const fee = await Fee.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });
    const amount = Number(req.body.amount || 0);
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Valid amount required' });

    const receiptNo = `${UNIT.codePrefix}-RCP-${Date.now().toString().slice(-6)}`;
    fee.payments.push({
      amount,
      mode: req.body.mode || 'cash',
      transactionId: req.body.transactionId || '',
      remarks: req.body.remarks || '',
      receiptNo,
      collectedBy: req.user._id,
    });
    fee.paidAmount += amount;
    fee.pendingAmount = Math.max(0, fee.totalFee - (fee.discount || 0) - fee.paidAmount);
    fee.status = fee.pendingAmount <= 0 ? 'paid' : 'partial';
    await fee.save();
    const populated = await Fee.findById(fee._id)
      .populate('studentId', 'fullName studentIdNo phone')
      .populate('courseId', 'name');
    res.json({ success: true, fee: populated, receiptNo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Certificates (Unit Isolated) ----
router.get('/admin/certificates', protect, unitAdminOnly, async (req, res) => {
  try {
    const certificates = await Certificate.find({ unitScope: UNIT_SCOPE })
      .populate('studentId', 'fullName studentIdNo phone')
      .populate('courseId', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, certificates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/certificates', protect, unitAdminOnly, async (req, res) => {
  try {
    const { studentId, courseId, grade, percentage, sharedWithSuperAdmin } = req.body;
    if (!studentId || !courseId) {
      return res.status(400).json({ success: false, message: 'Student and course are required' });
    }
    const count = await Certificate.countDocuments({ unitScope: UNIT_SCOPE });
    const certificateNo = `${UNIT.codePrefix}-CERT-${String(count + 1).padStart(5, '0')}`;
    const verificationCode = Math.random().toString(36).substring(2, 10).toUpperCase();

    const cert = await Certificate.create({
      studentId,
      courseId,
      grade: grade || 'A',
      percentage: percentage !== undefined ? Number(percentage) : 85,
      certificateNo,
      verificationCode,
      issueDate: new Date(),
      status: 'issued',
      approvedAt: new Date(),
      approvedBy: req.user._id,
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: Boolean(sharedWithSuperAdmin),
      sharedAt: sharedWithSuperAdmin ? new Date() : undefined,
    });
    const populated = await Certificate.findById(cert._id)
      .populate('studentId', 'fullName studentIdNo phone')
      .populate('courseId', 'name');
    res.status(201).json({ success: true, certificate: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Inquiries / Leads (Unit Isolated with Counsellor Assignment & Reports) ----
const { createOrMergePublicLead, stageToStatus, statusToStage, appendCounsellorRemark, markLeadConverted } = require('../utils/leadHelpers');
const { buildUnitLeadScopeFilter } = require('../utils/departmentMatcher');

router.get('/admin/inquiries', protect, unitAdminOnly, async (req, res) => {
  try {
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const inquiries = await Inquiry.find(scopeFilter)
      .populate('assignedTo', 'name email phone role staffType')
      .populate('assignedBy', 'name role')
      .populate('telecallerId', 'name role')
      .populate('salesExecutiveId', 'name role')
      .sort({ createdAt: -1 });
    res.json({ success: true, inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/admin/inquiries/team', protect, unitAdminOnly, async (req, res) => {
  try {
    const members = await User.find({
      role: { $in: ['counsellor', 'staff', 'lead_admin'] },
      isActive: { $ne: false },
      $or: [
        { unitScope: UNIT_SCOPE },
        { unitScope: { $in: [null, ''] } },
        { unitScope: { $exists: false } },
      ],
    })
      .select('name email phone role staffType unitScope')
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, members });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/admin/inquiries/reports', protect, unitAdminOnly, async (req, res) => {
  try {
    const range = req.query.range || '30d';
    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    let rangeStart = null;
    if (range === '7d') rangeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (range === '30d') rangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    else if (range === '90d') rangeStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const baseScope = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const matchFilter = rangeStart
      ? { $and: [baseScope, { createdAt: { $gte: rangeStart } }] }
      : baseScope;

    const leads = await Inquiry.find(matchFilter)
      .populate('assignedTo', 'name email role staffType')
      .lean();

    const totalLeads = leads.length;
    let assignedLeads = 0;
    let unassignedLeads = 0;
    let convertedLeads = 0;
    let lostLeads = 0;
    let openLeads = 0;
    let overdueFollowUps = 0;
    let todayDueFollowUps = 0;
    let totalCalls = 0;

    const stageMap = new Map();
    const priorityMap = new Map([['hot', 0], ['warm', 0], ['cold', 0]]);
    const counsellorMap = new Map();
    const sourceMap = new Map();
    const courseMap = new Map();
    const lostReasonMap = new Map();
    const dailyMap = new Map();
    let responseMinutesSum = 0;
    let responseCount = 0;

    leads.forEach((l) => {
      const stage = l.stage || 'new';
      const priority = l.priority || 'warm';
      const isClosed = stage === 'converted' || stage === 'lost';
      if (stage === 'converted') convertedLeads += 1;
      else if (stage === 'lost') {
        lostLeads += 1;
        const reason = String(l.lostReason || '').trim() || 'Not Specified';
        lostReasonMap.set(reason, (lostReasonMap.get(reason) || 0) + 1);
      } else openLeads += 1;

      stageMap.set(stage, (stageMap.get(stage) || 0) + 1);
      priorityMap.set(priority, (priorityMap.get(priority) || 0) + 1);

      const calls = Number(l.callCount || 0);
      totalCalls += calls;

      // Daily trend bucket
      const dayKey = l.createdAt ? new Date(l.createdAt).toISOString().slice(0, 10) : 'unknown';
      const dayEntry = dailyMap.get(dayKey) || { date: dayKey, count: 0, converted: 0 };
      dayEntry.count += 1;
      if (stage === 'converted') dayEntry.converted += 1;
      dailyMap.set(dayKey, dayEntry);

      // First response time (minutes from createdAt to first call/remark/contact)
      const firstResponseAct = (l.activities || []).find((a) =>
        ['call_logged', 'whatsapp_sent', 'note_added', 'remark_added'].includes(a.action)
      );
      const firstTouch = l.lastContactedAt || firstResponseAct?.createdAt;
      let leadRespMin = null;
      if (firstTouch && l.createdAt) {
        const diffMin = Math.max(0, Math.round((new Date(firstTouch) - new Date(l.createdAt)) / 60000));
        if (diffMin <= 60 * 24 * 60) {
          leadRespMin = diffMin;
          responseMinutesSum += diffMin;
          responseCount += 1;
        }
      }

      const isOverdue = !isClosed && l.nextFollowUpAt && new Date(l.nextFollowUpAt) < now;
      if (isOverdue) overdueFollowUps += 1;
      if (!isClosed && l.nextFollowUpAt && new Date(l.nextFollowUpAt) >= startOfDay && new Date(l.nextFollowUpAt) <= endOfDay) {
        todayDueFollowUps += 1;
      }

      const src = l.source || 'direct';
      const srcEntry = sourceMap.get(src) || { source: src, count: 0, converted: 0 };
      srcEntry.count += 1;
      if (stage === 'converted') srcEntry.converted += 1;
      sourceMap.set(src, srcEntry);

      const crs = l.courseInterest || 'General Enquiry';
      const crsEntry = courseMap.get(crs) || { course: crs, count: 0, converted: 0 };
      crsEntry.count += 1;
      if (stage === 'converted') crsEntry.converted += 1;
      courseMap.set(crs, crsEntry);

      if (l.assignedTo && l.assignedTo._id) {
        assignedLeads += 1;
        const cid = String(l.assignedTo._id);
        const cEntry = counsellorMap.get(cid) || {
          _id: cid,
          name: l.assignedTo.name || 'Counsellor',
          email: l.assignedTo.email || '',
          role: l.assignedTo.staffType || l.assignedTo.role || 'counsellor',
          totalAssigned: 0,
          openLeads: 0,
          converted: 0,
          lost: 0,
          callsLogged: 0,
          overdue: 0,
          responseSum: 0,
          responseSamples: 0,
        };
        cEntry.totalAssigned += 1;
        if (stage === 'converted') cEntry.converted += 1;
        else if (stage === 'lost') cEntry.lost += 1;
        else cEntry.openLeads += 1;
        cEntry.callsLogged += calls;
        if (isOverdue) cEntry.overdue += 1;
        if (leadRespMin !== null) {
          cEntry.responseSum += leadRespMin;
          cEntry.responseSamples += 1;
        }
        counsellorMap.set(cid, cEntry);
      } else {
        unassignedLeads += 1;
      }
    });

    const counsellorBreakdown = Array.from(counsellorMap.values())
      .map((c) => ({
        _id: c._id,
        name: c.name,
        email: c.email,
        role: c.role,
        totalAssigned: c.totalAssigned,
        openLeads: c.openLeads,
        converted: c.converted,
        lost: c.lost,
        callsLogged: c.callsLogged,
        overdue: c.overdue,
        conversionRate: c.totalAssigned > 0 ? Math.round((c.converted / c.totalAssigned) * 100) : 0,
        avgResponseMinutes: c.responseSamples > 0 ? Math.round(c.responseSum / c.responseSamples) : null,
      }))
      .sort((a, b) => b.totalAssigned - a.totalAssigned);

    const dailyTrend = Array.from(dailyMap.values())
      .filter((d) => d.date !== 'unknown')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    res.json({
      success: true,
      range,
      summary: {
        totalLeads,
        assignedLeads,
        unassignedLeads,
        openLeads,
        convertedLeads,
        lostLeads,
        conversionRate: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
        overdueFollowUps,
        todayDueFollowUps,
        totalCalls,
        avgResponseMinutes: responseCount > 0 ? Math.round(responseMinutesSum / responseCount) : null,
      },
      stageBreakdown: Array.from(stageMap.entries()).map(([stage, count]) => ({ stage, count })),
      priorityBreakdown: Array.from(priorityMap.entries()).map(([priority, count]) => ({ priority, count })),
      counsellorBreakdown,
      sourceBreakdown: Array.from(sourceMap.values()).sort((a, b) => b.count - a.count).slice(0, 8),
      courseBreakdown: Array.from(courseMap.values()).sort((a, b) => b.count - a.count).slice(0, 8),
      lostReasonBreakdown: Array.from(lostReasonMap.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
      dailyTrend,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/inquiries/:id/assign', protect, unitAdminOnly, async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const inquiry = await Inquiry.findOne({ _id: req.params.id, ...scopeFilter });
    if (!inquiry) return res.status(404).json({ success: false, message: 'Lead not found in this unit' });

    let targetUser = null;
    if (assignedTo) {
      targetUser = await User.findById(assignedTo);
      if (!targetUser) return res.status(404).json({ success: false, message: 'Counsellor / staff not found' });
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
    const populated = await Inquiry.findById(inquiry._id)
      .populate('assignedTo', 'name email phone role staffType')
      .populate('assignedBy', 'name role')
      .populate('telecallerId', 'name role')
      .populate('salesExecutiveId', 'name role');
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/inquiries', protect, unitAdminOnly, async (req, res) => {
  try {
    const { name, phone, email, courseInterest, message, priority, source, sharedWithSuperAdmin } = req.body;
    if (!name || !phone) return res.status(400).json({ success: false, message: 'Name and phone required' });
    const { inquiry, isDuplicate } = await createOrMergePublicLead({
      type: 'student',
      name,
      phone,
      email: email || '',
      courseInterest: courseInterest || '',
      message: message || '',
      priority: priority || 'warm',
      source: source || `${UNIT.key}_admin_manual`,
      departmentSlug: UNIT_SCOPE,
      unitScope: UNIT_SCOPE,
      sharedWithSuperAdmin: Boolean(sharedWithSuperAdmin),
      addedByUser: req.user,
    });
    res.status(isDuplicate ? 200 : 201).json({ success: true, isDuplicate, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/inquiries/bulk-assign', protect, unitAdminOnly, async (req, res) => {
  try {
    const { leadIds = [], assignedTo, mode = 'single' } = req.body;
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);

    const targetLeads = leadIds.length > 0
      ? await Inquiry.find({ _id: { $in: leadIds }, ...scopeFilter })
      : await Inquiry.find({ ...scopeFilter, assignedTo: null, stage: { $nin: ['converted', 'lost'] } });

    if (targetLeads.length === 0) {
      return res.json({ success: true, updatedCount: 0, message: 'No matching leads found' });
    }

    let assignees = [];
    if (mode === 'auto_distribute') {
      assignees = await User.find({
        role: { $in: ['counsellor', 'staff', 'lead_admin'] },
        isActive: { $ne: false },
        $or: [
          { unitScope: UNIT_SCOPE },
          { unitScope: { $in: [null, ''] } },
          { unitScope: { $exists: false } },
        ],
      }).select('name role staffType');
      if (assignees.length === 0) {
        return res.status(400).json({ success: false, message: 'No active counsellors available for auto-distribution' });
      }
    } else if (assignedTo) {
      const targetUser = await User.findById(assignedTo).select('name role staffType');
      if (!targetUser) return res.status(404).json({ success: false, message: 'Counsellor / staff not found' });
      assignees = [targetUser];
    }

    const now = new Date();
    for (let i = 0; i < targetLeads.length; i += 1) {
      const lead = targetLeads[i];
      const chosen = assignees.length > 0 ? assignees[i % assignees.length] : null;
      lead.assignedTo = chosen ? chosen._id : null;
      lead.assignedBy = req.user._id;
      lead.assignedAt = chosen ? now : null;
      if (chosen) {
        if (chosen.staffType === 'sales_executive') lead.salesExecutiveId = chosen._id;
        else lead.telecallerId = chosen._id;
      }
      lead.activities.push({
        action: 'assigned',
        summary: chosen
          ? `${mode === 'auto_distribute' ? 'Auto-distributed' : 'Bulk assigned'} to ${chosen.name} (${chosen.staffType || chosen.role})`
          : 'Bulk unassigned',
        addedBy: req.user._id,
        addedByName: req.user.name,
        addedByRole: req.user.role,
        createdAt: now,
      });
      await lead.save();
    }

    res.json({ success: true, updatedCount: targetLeads.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/inquiries/import', protect, unitAdminOnly, async (req, res) => {
  try {
    const { leads = [], assignedTo = '' } = req.body;
    if (!Array.isArray(leads) || leads.length === 0) {
      return res.status(400).json({ success: false, message: 'No leads provided to import' });
    }
    let created = 0;
    let merged = 0;
    let skipped = 0;
    for (const row of leads.slice(0, 500)) {
      if (!row?.name || !row?.phone) {
        skipped += 1;
        continue;
      }
      const { isDuplicate } = await createOrMergePublicLead({
        type: 'student',
        name: String(row.name).trim(),
        phone: String(row.phone).trim(),
        email: row.email ? String(row.email).trim() : '',
        city: row.city ? String(row.city).trim() : '',
        courseInterest: row.courseInterest || row.course || '',
        message: row.message || row.remark || '',
        priority: ['hot', 'warm', 'cold'].includes(row.priority) ? row.priority : 'warm',
        source: row.source || `${UNIT.key}_csv_import`,
        departmentSlug: UNIT_SCOPE,
        unitScope: UNIT_SCOPE,
        assignedTo: assignedTo || undefined,
        addedByUser: req.user,
      });
      if (isDuplicate) merged += 1;
      else created += 1;
    }
    res.status(201).json({ success: true, created, merged, skipped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/inquiries/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const inquiry = await Inquiry.findOne({ _id: req.params.id, ...scopeFilter });
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });

    const { status, stage, priority, lostReason } = req.body;
    const prevStage = inquiry.stage || 'new';
    const nextStage = stage || (status ? statusToStage(status) : prevStage);
    const nextStatus = status || stageToStatus(nextStage);

    inquiry.stage = nextStage;
    inquiry.status = nextStatus;
    if (priority) inquiry.priority = priority;
    if (lostReason !== undefined) inquiry.lostReason = lostReason;
    if (nextStage === 'converted' && !inquiry.convertedAt) inquiry.convertedAt = new Date();
    if (prevStage !== nextStage || priority || lostReason) {
      inquiry.activities.push({
        action: 'stage_changed',
        summary: `Updated stage: ${prevStage} → ${nextStage}${priority ? ` • Priority: ${priority}` : ''}${lostReason ? ` • Reason: ${lostReason}` : ''}`,
        stageFrom: prevStage,
        stageTo: nextStage,
        addedBy: req.user._id,
        addedByName: req.user.name,
        addedByRole: req.user.role,
        createdAt: new Date(),
      });
    }
    await inquiry.save();
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/inquiries/:id/remark', protect, unitAdminOnly, async (req, res) => {
  try {
    const { remark } = req.body;
    if (!remark || !String(remark).trim()) {
      return res.status(400).json({ success: false, message: 'Remark text is required' });
    }
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const inquiry = await Inquiry.findOne({ _id: req.params.id, ...scopeFilter });
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });

    appendCounsellorRemark(inquiry, req.user, remark);
    await inquiry.save();
    const populated = await Inquiry.findById(inquiry._id)
      .populate('assignedTo', 'name email phone role staffType')
      .populate('assignedBy', 'name role')
      .populate('telecallerId', 'name role')
      .populate('salesExecutiveId', 'name role');
    res.json({ success: true, inquiry: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/inquiries/:id/followup', protect, unitAdminOnly, async (req, res) => {
  try {
    const { note, outcome, followUpType, nextFollowUpAt, priority } = req.body;
    const scopeFilter = await buildUnitLeadScopeFilter(UNIT_SCOPE);
    const inquiry = await Inquiry.findOne({ _id: req.params.id, ...scopeFilter });
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });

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
        addedByRole: req.user.role,
        createdAt: new Date(),
      });
    }
    inquiry.lastContactedAt = new Date();
    if (!followUpType || followUpType === 'call') inquiry.callCount = (inquiry.callCount || 0) + 1;
    if (followUpType) inquiry.followUpType = followUpType;
    if (nextFollowUpAt) inquiry.nextFollowUpAt = new Date(nextFollowUpAt);
    if (priority) inquiry.priority = priority;
    if (inquiry.stage === 'new') {
      inquiry.stage = 'contacted';
      inquiry.status = 'contacted';
    }
    inquiry.activities.push({
      action: followUpType === 'whatsapp' ? 'whatsapp_sent' : 'call_logged',
      summary: noteText,
      outcome: outcome || '',
      nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : undefined,
      addedBy: req.user._id,
      addedByName: req.user.name,
      addedByRole: req.user.role,
      createdAt: new Date(),
    });
    await inquiry.save();
    res.json({ success: true, inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Selective Sharing Toggle with Super Admin ----
const SHARE_MODELS = {
  student: Student,
  course: Course,
  exam: Exam,
  fee: Fee,
  certificate: Certificate,
  inquiry: Inquiry,
};

router.patch('/admin/share/:model/:id', protect, unitAdminOnly, async (req, res) => {
  try {
    const Model = SHARE_MODELS[req.params.model];
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid record type' });

    const doc = await Model.findOne({ _id: req.params.id, unitScope: UNIT_SCOPE });
    if (!doc) return res.status(404).json({ success: false, message: `Record not found in ${UNIT.shortName} unit` });

    const shared = Boolean(req.body.shared);
    doc.sharedWithSuperAdmin = shared;
    doc.sharedAt = shared ? new Date() : null;
    await doc.save();

    res.json({
      success: true,
      sharedWithSuperAdmin: doc.sharedWithSuperAdmin,
      message: shared ? 'Shared with Super Admin Panel' : `Removed from Super Admin Panel (Private to ${UNIT.shortName})`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/share/bulk', protect, unitAdminOnly, async (req, res) => {
  try {
    const { model, ids, shared } = req.body;
    const Model = SHARE_MODELS[model];
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid record type' });

    const filter = { unitScope: UNIT_SCOPE };
    if (Array.isArray(ids) && ids.length > 0) filter._id = { $in: ids };

    await Model.updateMany(filter, {
      $set: {
        sharedWithSuperAdmin: Boolean(shared),
        sharedAt: shared ? new Date() : null,
      },
    });
    res.json({
      success: true,
      message: shared ? 'Selected records shared with Super Admin' : 'Selected records made private',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---- Logo & Homepage CMS (Unit Admin Owned) ----
router.get('/admin/homepage', protect, unitAdminOnly, async (req, res) => {
  try {
    let department = await Department.findOne({ slug: UNIT_SCOPE }).lean();
    if (!department) {
      department = (await Department.create({
        name: UNIT.name,
        slug: UNIT_SCOPE,
        shortLabel: UNIT.shortName,
        code: `${UNIT.codePrefix}-UNIT`,
      })).toObject();
    }
    res.json({ success: true, department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/admin/homepage', protect, unitAdminOnly, async (req, res) => {
  try {
    let department = await Department.findOne({ slug: UNIT_SCOPE });
    if (!department) {
      department = new Department({ name: UNIT.name, slug: UNIT_SCOPE, shortLabel: UNIT.shortName });
    }
    const editableFields = [
      'name', 'shortLabel', 'logo', 'themeColor', 'hero',
      'stats', 'about', 'services', 'notices', 'gallery', 'contact',
    ];
    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        department[field] = req.body[field];
      }
    }
    await department.save();
    res.json({ success: true, department, message: `${UNIT.shortName} homepage & logo updated` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/homepage/upload', protect, unitAdminOnly, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Image upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file' });
    }
    return res.json({ success: true, url: `/uploads/${req.file.filename}` });
  });
});

// ==========================================
// UNIT STUDENT PORTAL DATA
// ==========================================

router.get('/student/dashboard', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }
    const student = await Student.findOne({
      $or: [{ userId: req.user._id }, { email: req.user.email }],
      unitScope: UNIT_SCOPE,
    }).populate('courseId');

    if (!student) {
      return res.status(404).json({ success: false, message: `${UNIT.shortName} student profile not found` });
    }

    const [courses, fees, certificates, exams, materials, attendance] = await Promise.all([
      Course.find({
        $or: [{ _id: { $in: student.courseId || [] } }, { unitScope: UNIT_SCOPE }],
        isActive: true,
      }).lean(),
      Fee.find({ studentId: student._id, unitScope: UNIT_SCOPE }).populate('courseId', 'name').sort({ createdAt: -1 }).lean(),
      Certificate.find({ studentId: student._id, unitScope: UNIT_SCOPE }).populate('courseId', 'name').sort({ createdAt: -1 }).lean(),
      Exam.find({
        unitScope: UNIT_SCOPE,
        $or: [
          { 'results.studentId': student._id },
          { 'submissions.studentId': student._id },
          { 'registrations.studentId': student._id },
        ],
      })
        .populate('courseId', 'name')
        .lean(),
      Material.find({ unitScope: UNIT_SCOPE, isActive: true }).populate('courseIds', 'name').lean(),
      Attendance.find({ studentId: student._id }).sort({ date: -1 }).limit(30).lean(),
    ]);

    const pastResults = [];
    exams.forEach((ex) => {
      const r = (ex.results || []).find((x) => x.studentId?.toString() === student._id.toString());
      const s = (ex.submissions || []).find((x) => x.studentId?.toString() === student._id.toString());
      if (r || s) {
        pastResults.push({
          _id: ex._id,
          name: ex.name,
          courseName: ex.courseId?.name || 'Course',
          examType: ex.examType,
          date: ex.date,
          maxMarks: ex.maxMarks,
          marksObtained: r?.marksObtained ?? s?.totalMarksAwarded ?? 0,
          grade: r?.grade ?? s?.grade ?? 'F',
          status: r?.status ?? s?.status ?? 'fail',
        });
      }
    });

    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        studentIdNo: student.studentIdNo,
      },
      student,
      courses,
      fees,
      certificates,
      exams: pastResults,
      materials,
      attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

return router;
};

module.exports = createUnitPortalRouter;
