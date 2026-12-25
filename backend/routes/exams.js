const express = require('express');
const Exam = require('../models/Exam');
const Student = require('../models/Student');
const Partner = require('../models/Partner');
const OrgHomepage = require('../models/OrgHomepage');
const { protect, partnerOrAdmin } = require('../middleware/auth');
const requireAddon = require('../middleware/addonGate');
const { applySuperAdminScopeFilter } = require('../utils/unitScopeFilter');
const { UNIT_SCOPES } = require('../config/units');

const router = express.Router();

const computeGrade = (marksObtained, maxMarks) => {
  const pct = maxMarks > 0 ? (marksObtained / maxMarks) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
};

const resolveStudentForUser = async (user) => {
  if (!user) return null;
  let student = await Student.findOne({ userId: user._id });
  if (!student && user.email) {
    student = await Student.findOne({ email: user.email.toLowerCase().trim() });
  }
  return student;
};

const generateRollAndAdmit = (exam, student, idxOffset = 1) => {
  const prefix = (exam.examCode || 'EXM').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const stuSuffix = student?.studentIdNo
    ? student.studentIdNo.replace(/[^A-Z0-9]/gi, '').slice(-4)
    : String(idxOffset).padStart(4, '0');
  const rollNumber = `${prefix}-${stuSuffix}`;
  const admitCardCode = `ADM-${exam._id.toString().slice(-4).toUpperCase()}-${String(idxOffset).padStart(3, '0')}`;
  const seatNo = `S-${String(idxOffset).padStart(3, '0')}`;
  return { rollNumber, admitCardCode, seatNo };
};

// List exams (SuperAdmin sees all; Partner sees own)
router.get('/', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'partner') {
      if (!req.user.partnerId) return res.json({ success: true, count: 0, exams: [] });
      filter.partnerId = req.user.partnerId;
    } else if (req.query.partnerId) {
      filter.partnerId = req.query.partnerId;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.batchId) filter.batchId = req.query.batchId;
    if (req.query.departmentSlug) filter.departmentSlug = req.query.departmentSlug;

    applySuperAdminScopeFilter(filter, req.user);

    const exams = await Exam.find(filter)
      .populate('batchId', 'name')
      .populate('courseId', 'name code')
      .populate('partnerId', 'instituteName city')
      .populate('registrations.studentId', 'fullName studentIdNo email phone photo')
      .populate('reEvaluations.studentId', 'fullName studentIdNo email phone')
      .populate('results.studentId', 'fullName studentIdNo email phone')
      .sort({ date: -1 });
    res.json({ success: true, count: exams.length, exams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: consolidated registrations across exams
router.get('/admin/registrations', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'partner') {
      if (!req.user.partnerId) return res.json({ success: true, registrations: [] });
      filter.partnerId = req.user.partnerId;
    }
    if (req.query.departmentSlug) filter.departmentSlug = req.query.departmentSlug;

    applySuperAdminScopeFilter(filter, req.user);

    const exams = await Exam.find(filter)
      .populate('courseId', 'name code')
      .populate('registrations.studentId', 'fullName studentIdNo email phone photo')
      .sort({ date: -1 })
      .lean();

    const rows = [];
    exams.forEach((ex) => {
      (ex.registrations || []).forEach((reg) => {
        rows.push({
          ...reg,
          examId: ex._id,
          examName: ex.name,
          examDate: ex.date,
          courseName: ex.courseId?.name || 'N/A',
          admitCardPublished: Boolean(ex.schedule?.admitCardPublished),
        });
      });
    });

    res.json({ success: true, registrations: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: consolidated re-evaluation requests across exams
router.get('/admin/re-evaluations', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'partner') {
      if (!req.user.partnerId) return res.json({ success: true, reEvaluations: [] });
      filter.partnerId = req.user.partnerId;
    }
    if (req.query.departmentSlug) filter.departmentSlug = req.query.departmentSlug;

    applySuperAdminScopeFilter(filter, req.user);

    const exams = await Exam.find(filter)
      .populate('courseId', 'name code')
      .populate('reEvaluations.studentId', 'fullName studentIdNo email phone')
      .sort({ updatedAt: -1 })
      .lean();

    const rows = [];
    exams.forEach((ex) => {
      (ex.reEvaluations || []).forEach((reqItem) => {
        rows.push({
          ...reqItem,
          examId: ex._id,
          examName: ex.name,
          maxMarks: ex.maxMarks,
          passingMarks: ex.passingMarks,
          courseName: ex.courseId?.name || 'N/A',
        });
      });
    });

    res.json({ success: true, reEvaluations: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Student: full Exam Suite payload (Schedule, Registration, Admit Cards, History/Results, Re-evaluations)
router.get('/student/available', protect, async (req, res) => {
  try {
    const student = await resolveStudentForUser(req.user);
    if (!student) {
      return res.json({ success: true, exams: [], scheduleExams: [], resultExams: [], reEvaluations: [] });
    }

    const batchIds = student.batchIds || [];
    const courseIds = student.courseId || [];

    // Match exams in student's batches, student's enrolled courses, or already registered
    const queryOr = [];
    if (batchIds.length > 0) queryOr.push({ batchId: { $in: batchIds } });
    if (courseIds.length > 0) queryOr.push({ courseId: { $in: courseIds } });
    queryOr.push({ 'schedule.registrationOpen': true, status: { $in: ['scheduled', 'ongoing'] } });
    queryOr.push({ 'registrations.studentId': student._id });
    queryOr.push({ 'results.studentId': student._id });
    queryOr.push({ 'submissions.studentId': student._id });

    const examQuery = {
      $or: queryOr,
      status: { $ne: 'cancelled' },
    };
    const portalUnitScope = UNIT_SCOPES.includes(student.unitScope)
      ? student.unitScope
      : UNIT_SCOPES.includes(req.user.unitScope) ? req.user.unitScope : '';
    if (portalUnitScope) {
      examQuery.unitScope = portalUnitScope;
    }

    const allExams = await Exam.find(examQuery)
      .populate('courseId', 'name code')
      .populate('batchId', 'name')
      .sort({ date: -1 })
      .lean();

    const mapped = allExams.map((ex) => {
      const submission = ex.submissions?.find((s) => s.studentId?.toString() === student._id.toString());
      const registration = ex.registrations?.find((r) => r.studentId?.toString() === student._id.toString());
      const resultEntry = ex.results?.find((r) => r.studentId?.toString() === student._id.toString());
      const reEval = ex.reEvaluations?.find((rv) => rv.studentId?.toString() === student._id.toString());

      const admitCardReady = Boolean(
        ex.schedule?.admitCardPublished &&
        registration &&
        registration.status === 'approved'
      );

      return {
        _id: ex._id,
        name: ex.name,
        examCode: ex.examCode || `EXM-${ex._id.toString().slice(-4).toUpperCase()}`,
        examType: ex.examType,
        departmentSlug: ex.departmentSlug,
        date: ex.date,
        status: ex.status,
        maxMarks: ex.maxMarks,
        passingMarks: ex.passingMarks,
        syllabus: ex.syllabus || '',
        courseId: ex.courseId?._id,
        courseName: ex.courseId?.name || 'N/A',
        batchName: ex.batchId?.name || 'All Batches',
        durationMinutes: ex.examSettings?.durationMinutes || 60,
        isOnline: ex.examSettings?.isOnline !== false,
        instructions: ex.examSettings?.instructions || '',
        questionCount: ex.questions?.length || 0,
        schedule: {
          startTime: ex.schedule?.startTime || '10:00 AM',
          endTime: ex.schedule?.endTime || '11:30 AM',
          reportingTime: ex.schedule?.reportingTime || '09:30 AM',
          shift: ex.schedule?.shift || 'Morning Shift',
          venue: ex.schedule?.venue || 'Online / Center Lab',
          registrationOpen: ex.schedule?.registrationOpen !== false,
          registrationDeadline: ex.schedule?.registrationDeadline || null,
          admitCardPublished: Boolean(ex.schedule?.admitCardPublished),
        },
        registration: registration
          ? {
              _id: registration._id,
              status: registration.status,
              rollNumber: registration.rollNumber,
              seatNo: registration.seatNo,
              admitCardCode: registration.admitCardCode,
              registeredAt: registration.registeredAt,
              approvedAt: registration.approvedAt,
              remarks: registration.remarks,
            }
          : null,
        admitCardReady,
        hasSubmitted: !!submission,
        submission: submission
          ? {
              totalMarksAwarded: submission.totalMarksAwarded,
              status: submission.status,
              grade: submission.grade,
              submittedAt: submission.submittedAt,
              timeSpentMinutes: submission.timeSpentMinutes,
            }
          : null,
        result: resultEntry
          ? {
              marksObtained: resultEntry.marksObtained,
              grade: resultEntry.grade,
              status: resultEntry.status,
              remarks: resultEntry.remarks || '',
            }
          : null,
        reEvaluation: reEval || null,
      };
    });

    const availableForOnlineTest = mapped.filter((e) => ['scheduled', 'ongoing'].includes(e.status));
    const reEvaluations = mapped.filter((e) => e.reEvaluation).map((e) => ({
      ...e.reEvaluation,
      examId: e._id,
      examName: e.name,
      courseName: e.courseName,
      maxMarks: e.maxMarks,
    }));

    res.json({
      success: true,
      exams: availableForOnlineTest,
      allExams: mapped,
      reEvaluations,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Student: Register for an exam
router.post('/:id/register', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can register for exams' });
    }
    const student = await resolveStudentForUser(req.user);
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    if (exam.schedule?.registrationOpen === false) {
      return res.status(400).json({ success: false, message: 'Registration is currently closed for this exam' });
    }
    if (exam.schedule?.registrationDeadline && new Date() > new Date(exam.schedule.registrationDeadline)) {
      return res.status(400).json({ success: false, message: 'Registration deadline has passed' });
    }

    const existing = exam.registrations.find((r) => r.studentId.toString() === student._id.toString());
    if (existing) {
      return res.status(400).json({ success: false, message: 'You are already registered for this exam' });
    }

    const autoApprove = Boolean(exam.schedule?.autoApproveRegistration);
    const seq = (exam.registrations?.length || 0) + 1;
    const generated = generateRollAndAdmit(exam, student, seq);

    exam.registrations.push({
      studentId: student._id,
      status: autoApprove ? 'approved' : 'pending',
      rollNumber: autoApprove ? generated.rollNumber : '',
      seatNo: autoApprove ? generated.seatNo : '',
      admitCardCode: autoApprove ? generated.admitCardCode : '',
      registeredAt: new Date(),
      approvedAt: autoApprove ? new Date() : undefined,
    });

    await exam.save();
    res.status(201).json({
      success: true,
      message: autoApprove ? 'Exam registration approved! Admit card details generated.' : 'Exam registration submitted for admin approval.',
      registration: exam.registrations[exam.registrations.length - 1],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Student: Get printable Admit Card data
router.get('/:id/admit-card', protect, async (req, res) => {
  try {
    const student = await resolveStudentForUser(req.user);
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const exam = await Exam.findById(req.params.id)
      .populate('courseId', 'name code duration')
      .populate('batchId', 'name')
      .populate('partnerId', 'instituteName address city state phone logo');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const reg = exam.registrations?.find((r) => r.studentId.toString() === student._id.toString());
    if (!reg || reg.status !== 'approved') {
      return res.status(403).json({ success: false, message: 'Your exam registration is not approved yet' });
    }
    if (!exam.schedule?.admitCardPublished) {
      return res.status(400).json({ success: false, message: 'Admit card has not been published by admin yet' });
    }

    const org = await OrgHomepage.findOne().select('settings').lean();

    res.json({
      success: true,
      admitCard: {
        admitCardCode: reg.admitCardCode,
        rollNumber: reg.rollNumber,
        seatNo: reg.seatNo,
        approvedAt: reg.approvedAt,
        exam: {
          _id: exam._id,
          name: exam.name,
          examCode: exam.examCode || `EXM-${exam._id.toString().slice(-4).toUpperCase()}`,
          examType: exam.examType,
          date: exam.date,
          maxMarks: exam.maxMarks,
          durationMinutes: exam.examSettings?.durationMinutes || 60,
          instructions: exam.examSettings?.instructions || '',
          courseName: exam.courseId?.name || 'N/A',
          courseCode: exam.courseId?.code || '',
          batchName: exam.batchId?.name || 'All Batches',
          startTime: exam.schedule?.startTime || '10:00 AM',
          endTime: exam.schedule?.endTime || '11:30 AM',
          reportingTime: exam.schedule?.reportingTime || '09:30 AM',
          shift: exam.schedule?.shift || 'Morning Shift',
          venue: exam.schedule?.venue || 'Center Examination Lab',
        },
        student: {
          fullName: student.fullName,
          fatherName: student.fatherName,
          motherName: student.motherName,
          studentIdNo: student.studentIdNo,
          email: student.email,
          phone: student.phone,
          photo: student.photo,
          dateOfBirth: student.dateOfBirth,
          gender: student.gender,
        },
        institute: exam.partnerId
          ? {
              name: exam.partnerId.instituteName,
              address: [exam.partnerId.address, exam.partnerId.city, exam.partnerId.state].filter(Boolean).join(', '),
              phone: exam.partnerId.phone,
              logo: exam.partnerId.logo,
            }
          : {
              name: org?.settings?.orgName || 'Excel Skill Development Center',
              address: 'Organization Examination Controller',
              logo: org?.settings?.logo || '',
            },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Student: Submit Re-evaluation request
router.post('/:id/re-evaluation', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can request re-evaluation' });
    }
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a reason for re-evaluation' });
    }

    const student = await resolveStudentForUser(req.user);
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const existingResult = exam.results?.find((r) => r.studentId.toString() === student._id.toString());
    const existingSubmission = exam.submissions?.find((s) => s.studentId.toString() === student._id.toString());
    if (!existingResult && !existingSubmission) {
      return res.status(400).json({ success: false, message: 'No result found to request re-evaluation for' });
    }

    const alreadyRequested = exam.reEvaluations?.find((rv) => rv.studentId.toString() === student._id.toString());
    if (alreadyRequested) {
      return res.status(400).json({ success: false, message: 'You have already submitted a re-evaluation request for this exam' });
    }

    const previousMarks = existingResult?.marksObtained ?? existingSubmission?.totalMarksAwarded ?? 0;

    exam.reEvaluations.push({
      studentId: student._id,
      reason: String(reason).trim(),
      previousMarks,
      status: 'pending',
      requestedAt: new Date(),
    });

    await exam.save();
    res.status(201).json({
      success: true,
      message: 'Re-evaluation request submitted successfully',
      reEvaluation: exam.reEvaluations[exam.reEvaluations.length - 1],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('batchId courseId')
      .populate('results.studentId', 'fullName studentIdNo phone email')
      .populate('registrations.studentId', 'fullName studentIdNo phone email photo')
      .populate('reEvaluations.studentId', 'fullName studentIdNo phone email');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    res.json({ success: true, exam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create exam (Super Admin OR Partner)
router.post('/', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const cleanBody = { ...req.body };
    if (!cleanBody.batchId) delete cleanBody.batchId;
    if (!cleanBody.courseId) delete cleanBody.courseId;

    if (req.user.role === 'partner') {
      if (!req.user.partnerId) {
        return res.status(400).json({ success: false, message: 'Partner profile not found. Please contact support.' });
      }
      cleanBody.partnerId = req.user.partnerId;
    } else if (!cleanBody.partnerId) {
      delete cleanBody.partnerId;
    }

    const exam = await Exam.create(cleanBody);
    const populated = await Exam.findById(exam._id)
      .populate('batchId', 'name')
      .populate('courseId', 'name code')
      .populate('partnerId', 'instituteName');
    res.status(201).json({ success: true, exam: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update exam
router.put('/:id', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const cleanBody = { ...req.body };
    if (cleanBody.batchId === '') cleanBody.batchId = undefined;
    if (cleanBody.partnerId === '') cleanBody.partnerId = undefined;

    const updated = await Exam.findByIdAndUpdate(req.params.id, cleanBody, { new: true, runValidators: true })
      .populate('batchId', 'name')
      .populate('courseId', 'name code')
      .populate('partnerId', 'instituteName');
    res.json({ success: true, exam: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete exam
router.delete('/:id', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await Exam.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Exam deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin/Partner: Approve or Reject a single student exam registration
router.put('/:id/registrations/:regId', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const { status, seatNo, rollNumber, remarks } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const reg = exam.registrations.id(req.params.regId);
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

    const student = await Student.findById(reg.studentId).select('studentIdNo');
    const approvedCount = exam.registrations.filter((r) => r.status === 'approved').length;
    const generated = generateRollAndAdmit(exam, student, approvedCount + 1);

    if (status) reg.status = status;
    if (remarks !== undefined) reg.remarks = remarks;

    if (reg.status === 'approved') {
      reg.rollNumber = rollNumber || reg.rollNumber || generated.rollNumber;
      reg.seatNo = seatNo || reg.seatNo || generated.seatNo;
      reg.admitCardCode = reg.admitCardCode || generated.admitCardCode;
      reg.approvedAt = reg.approvedAt || new Date();
    }

    await exam.save();
    res.json({ success: true, registration: reg });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin/Partner: Approve all pending registrations for an exam
router.post('/:id/registrations/approve-all', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('registrations.studentId', 'studentIdNo');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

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
    res.json({ success: true, message: 'All pending registrations approved', registrations: exam.registrations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin/Partner: Toggle Admit Card publication
router.put('/:id/admit-cards/publish', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const { published } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    exam.schedule = {
      ...(exam.schedule?.toObject ? exam.schedule.toObject() : exam.schedule || {}),
      admitCardPublished: Boolean(published),
    };
    await exam.save();
    res.json({ success: true, admitCardPublished: exam.schedule.admitCardPublished });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin/Partner: Resolve Re-evaluation request (and sync updated marks to results/submissions)
router.put('/:id/re-evaluations/:reqId', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const { status, updatedMarks, adminRemarks } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const rv = exam.reEvaluations.id(req.params.reqId);
    if (!rv) return res.status(404).json({ success: false, message: 'Re-evaluation request not found' });

    if (status) rv.status = status;
    if (adminRemarks !== undefined) rv.adminRemarks = adminRemarks;
    if (updatedMarks !== undefined && updatedMarks !== '') {
      const numericMarks = Number(updatedMarks);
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
    if (['approved', 'rejected'].includes(rv.status)) {
      rv.resolvedAt = new Date();
    }

    await exam.save();
    res.json({ success: true, reEvaluation: rv, exam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Declare / save manual results for an exam
router.post('/:id/results', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const { results } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    exam.results = (results || []).map((r) => ({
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

// Get exam questions for a student to attempt
router.get('/:id/questions', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can take exams' });
    }
    const exam = await Exam.findById(req.params.id).populate('courseId', 'name').populate('batchId', 'name');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (!['scheduled', 'ongoing'].includes(exam.status)) {
      return res.status(400).json({ success: false, message: 'Exam is not available' });
    }

    const student = await resolveStudentForUser(req.user);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const existingSubmission = exam.submissions?.find((s) => s.studentId?.toString() === student._id?.toString());
    if (existingSubmission && !exam.examSettings?.allowRetake) {
      return res.status(400).json({ success: false, message: 'You have already submitted this exam' });
    }

    const questions = exam.questions.map((q) => ({
      _id: q._id,
      type: q.type,
      questionText: q.questionText,
      options: q.type === 'mcq' ? q.options : q.type === 'true_false' ? ['True', 'False'] : [],
      marks: q.marks,
    }));

    res.json({
      success: true,
      exam: {
        _id: exam._id,
        name: exam.name,
        maxMarks: exam.maxMarks,
        passingMarks: exam.passingMarks,
        durationMinutes: exam.examSettings?.durationMinutes || 60,
        instructions: exam.examSettings?.instructions || '',
        courseName: exam.courseId?.name || 'N/A',
        negativeMarkingEnabled: exam.examSettings?.negativeMarkingEnabled || false,
        totalQuestions: questions.length,
      },
      questions,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Submit exam answers (auto-grade MCQ & True/False)
router.post('/:id/submit', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can submit exams' });
    }
    const { answers, startedAt, tabSwitchCount } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const student = await resolveStudentForUser(req.user);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const existingIdx = exam.submissions.findIndex((s) => s.studentId?.toString() === student._id?.toString());
    if (existingIdx >= 0 && !exam.examSettings?.allowRetake) {
      return res.status(400).json({ success: false, message: 'You have already submitted this exam' });
    }

    let totalMarksAwarded = 0;
    const gradedAnswers = (answers || []).map((ans) => {
      const question = exam.questions.id(ans.questionId);
      if (!question) return null;

      let isCorrect = false;
      let marksAwarded = 0;

      if (question.type === 'mcq' || question.type === 'true_false') {
        if (ans.selectedOptionIndex === question.correctOptionIndex) {
          isCorrect = true;
          marksAwarded = question.marks;
        } else if (ans.selectedOptionIndex >= 0 && exam.examSettings?.negativeMarkingEnabled) {
          marksAwarded = -(question.negativeMarks || 0);
        }
      }

      totalMarksAwarded += marksAwarded;
      return {
        questionId: question._id,
        selectedOptionIndex: ans.selectedOptionIndex ?? -1,
        textAnswer: ans.textAnswer || '',
        isCorrect,
        marksAwarded,
      };
    }).filter(Boolean);

    const percentage = exam.maxMarks > 0 ? (totalMarksAwarded / exam.maxMarks) * 100 : 0;
    const status = totalMarksAwarded >= exam.passingMarks ? 'pass' : 'fail';
    const grade = computeGrade(totalMarksAwarded, exam.maxMarks);

    const submittedAt = new Date();
    const timeSpentMinutes = startedAt ? Math.round((submittedAt - new Date(startedAt)) / 60000) : 0;

    const submission = {
      studentId: student._id,
      answers: gradedAnswers,
      totalMarksAwarded,
      status,
      grade,
      startedAt: startedAt ? new Date(startedAt) : null,
      submittedAt,
      timeSpentMinutes,
      tabSwitchCount: tabSwitchCount || 0,
    };

    if (existingIdx >= 0) {
      exam.submissions[existingIdx] = submission;
    } else {
      exam.submissions.push(submission);
    }

    const resultIdx = exam.results.findIndex((r) => r.studentId?.toString() === student._id?.toString());
    const resultData = { studentId: student._id, marksObtained: totalMarksAwarded, grade, status };
    if (resultIdx >= 0) {
      exam.results[resultIdx] = resultData;
    } else {
      exam.results.push(resultData);
    }

    await exam.save();

    const showResults = exam.examSettings?.showResultsImmediately !== false;
    res.json({
      success: true,
      message: 'Exam submitted successfully',
      result: showResults
        ? {
            totalMarksAwarded,
            maxMarks: exam.maxMarks,
            percentage: percentage.toFixed(1),
            status,
            grade,
            timeSpentMinutes,
            correctCount: gradedAnswers.filter((a) => a.isCorrect).length,
            totalQuestions: exam.questions.length,
          }
        : { status: 'submitted', message: 'Results will be declared by your instructor.' },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get exam analytics
router.get('/:id/analytics', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('submissions.studentId', 'fullName phone studentIdNo')
      .populate('batchId', 'name');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const submissions = exam.submissions || [];
    const totalSubmissions = submissions.length;
    const passedCount = submissions.filter((s) => s.status === 'pass').length;
    const failedCount = submissions.filter((s) => s.status === 'fail').length;
    const scores = submissions.map((s) => s.totalMarksAwarded);
    const avgScore = totalSubmissions > 0 ? (scores.reduce((a, b) => a + b, 0) / totalSubmissions).toFixed(2) : 0;
    const maxScore = totalSubmissions > 0 ? Math.max(...scores) : 0;
    const minScore = totalSubmissions > 0 ? Math.min(...scores) : 0;
    const avgTimeSpent = totalSubmissions > 0 ? (submissions.reduce((a, s) => a + (s.timeSpentMinutes || 0), 0) / totalSubmissions).toFixed(1) : 0;
    const totalTabSwitches = submissions.reduce((a, s) => a + (s.tabSwitchCount || 0), 0);

    const questionAnalysis = (exam.questions || []).map((q, qi) => {
      let correct = 0;
      let attempted = 0;
      let totalMarks = 0;
      submissions.forEach((s) => {
        const ans = s.answers?.find((a) => a.questionId?.toString() === q._id?.toString());
        if (ans) {
          if (ans.selectedOptionIndex >= 0 || ans.textAnswer) attempted++;
          if (ans.isCorrect) correct++;
          totalMarks += ans.marksAwarded || 0;
        }
      });
      return {
        questionIndex: qi,
        questionText: q.questionText?.substring(0, 80) + (q.questionText?.length > 80 ? '...' : ''),
        type: q.type,
        marks: q.marks,
        correctCount: correct,
        attemptedCount: attempted,
        unattemptedCount: totalSubmissions - attempted,
        correctPercentage: totalSubmissions > 0 ? ((correct / totalSubmissions) * 100).toFixed(1) : 0,
        avgMarks: totalSubmissions > 0 ? (totalMarks / totalSubmissions).toFixed(2) : 0,
      };
    });

    const studentPerformance = submissions.map((s) => ({
      studentName: s.studentId?.fullName || 'Unknown',
      studentPhone: s.studentId?.phone || '',
      studentIdNo: s.studentId?.studentIdNo || '',
      totalMarksAwarded: s.totalMarksAwarded,
      maxMarks: exam.maxMarks,
      percentage: exam.maxMarks > 0 ? ((s.totalMarksAwarded / exam.maxMarks) * 100).toFixed(1) : 0,
      status: s.status,
      grade: s.grade,
      timeSpentMinutes: s.timeSpentMinutes,
      tabSwitchCount: s.tabSwitchCount || 0,
      submittedAt: s.submittedAt,
    }));

    res.json({
      success: true,
      analytics: {
        examName: exam.name,
        totalSubmissions,
        passedCount,
        failedCount,
        passRate: totalSubmissions > 0 ? ((passedCount / totalSubmissions) * 100).toFixed(1) : 0,
        avgScore,
        maxScore,
        minScore,
        avgTimeSpent,
        totalTabSwitches,
        questionAnalysis,
        studentPerformance,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Manual grade subjective answers
router.put('/:id/submissions/:studentId/grade', protect, partnerOrAdmin, requireAddon('exam_system'), async (req, res) => {
  try {
    const { grades } = req.body;
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (req.user.role === 'partner' && (!req.user.partnerId || exam.partnerId?.toString() !== req.user.partnerId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const subIdx = exam.submissions.findIndex((s) => s.studentId?.toString() === req.params.studentId);
    if (subIdx < 0) return res.status(404).json({ success: false, message: 'Submission not found' });

    (grades || []).forEach((g) => {
      const ansIdx = exam.submissions[subIdx].answers.findIndex((a) => a.questionId?.toString() === g.questionId);
      if (ansIdx >= 0) {
        exam.submissions[subIdx].answers[ansIdx].marksAwarded = g.marksAwarded;
        exam.submissions[subIdx].answers[ansIdx].isCorrect = g.marksAwarded > 0;
      }
    });

    const totalMarksAwarded = exam.submissions[subIdx].answers.reduce((sum, a) => sum + (a.marksAwarded || 0), 0);
    exam.submissions[subIdx].totalMarksAwarded = totalMarksAwarded;
    exam.submissions[subIdx].status = totalMarksAwarded >= exam.passingMarks ? 'pass' : 'fail';
    exam.submissions[subIdx].grade = computeGrade(totalMarksAwarded, exam.maxMarks);

    const resultIdx = exam.results.findIndex((r) => r.studentId?.toString() === req.params.studentId);
    const resultData = {
      studentId: req.params.studentId,
      marksObtained: totalMarksAwarded,
      grade: exam.submissions[subIdx].grade,
      status: exam.submissions[subIdx].status,
    };
    if (resultIdx >= 0) exam.results[resultIdx] = resultData;
    else exam.results.push(resultData);

    await exam.save();
    res.json({ success: true, message: 'Grades updated', submission: exam.submissions[subIdx] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
