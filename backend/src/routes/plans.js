const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

async function checkOwnership(assessmentId, userId) {
  const assessment = await prisma.assessment.findUnique({
    where: { assessment_id: assessmentId },
    include: { organization: true },
  });
  if (!assessment) return null;
  if (assessment.organization.user_id !== userId) return null;
  return assessment;
}

router.get('/:id/plans', verifyToken, async (req, res, next) => {
  try {
    const plans = await prisma.improvementPlan.findMany({
      where: { assessment_id: Number(req.params.id) },
      include: { indicator: { include: { category: true } } },
      orderBy: { created_at: 'asc' },
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/plans', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkOwnership(assessmentId, req.user.user_id);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    let data = { ...req.body };
    delete data.plan_id;
    delete data.created_at;
    delete data.updated_at;
    delete data.indicator;
    delete data.assessment_id;
    if (data.indicator_id) data.indicator_id = Number(data.indicator_id);
    if (data.start_date) data.start_date = new Date(data.start_date);
    if (data.end_date) data.end_date = new Date(data.end_date);

    const plan = await prisma.improvementPlan.create({
      data: { ...data, assessment_id: assessmentId },
    });
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
});

router.put('/:id/plans/:planId', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkOwnership(assessmentId, req.user.user_id);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    let data = { ...req.body };
    delete data.plan_id;
    delete data.created_at;
    delete data.updated_at;
    delete data.indicator;
    if (data.start_date) data.start_date = new Date(data.start_date);
    if (data.end_date) data.end_date = new Date(data.end_date);

    const plan = await prisma.improvementPlan.update({
      where: { plan_id: Number(req.params.planId) },
      data,
    });
    res.json(plan);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/plans/:planId', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkOwnership(assessmentId, req.user.user_id);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    await prisma.improvementPlan.delete({ where: { plan_id: Number(req.params.planId) } });
    res.json({ message: 'ลบสำเร็จ' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
