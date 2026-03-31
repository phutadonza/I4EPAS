const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

// Get all assessments for the current user's org
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { user_id: req.user.user_id },
    });
    if (!org) return res.json([]);

    const assessments = await prisma.assessment.findMany({
      where: { org_id: org.org_id },
      orderBy: { assessment_year: 'desc' },
    });
    res.json(assessments);
  } catch (err) {
    next(err);
  }
});

// Get single assessment
router.get('/:id', verifyToken, async (req, res, next) => {
  try {
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: Number(req.params.id) },
      include: { organization: true },
    });
    if (!assessment) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    if (assessment.organization.user_id !== req.user.user_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'ไม่มีสิทธิ์' });
    }
    res.json(assessment);
  } catch (err) {
    next(err);
  }
});

// Create new assessment
router.post('/', verifyToken, async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { user_id: req.user.user_id },
    });
    if (!org) return res.status(400).json({ error: 'กรุณาบันทึกข้อมูลสถานประกอบการก่อน' });

    const { assessment_year, assessment_date } = req.body;
    const assessment = await prisma.assessment.create({
      data: {
        org_id: org.org_id,
        assessment_year: Number(assessment_year),
        assessment_date: new Date(assessment_date),
        status: 'draft',
      },
    });
    res.status(201).json(assessment);
  } catch (err) {
    next(err);
  }
});

// Mark as completed
router.patch('/:id/complete', verifyToken, async (req, res, next) => {
  try {
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: Number(req.params.id) },
      include: { organization: true },
    });
    if (!assessment) return res.status(404).json({ error: 'ไม่พบข้อมูล' });
    if (assessment.organization.user_id !== req.user.user_id) {
      return res.status(403).json({ error: 'ไม่มีสิทธิ์' });
    }
    const updated = await prisma.assessment.update({
      where: { assessment_id: Number(req.params.id) },
      data: { status: 'completed' },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
