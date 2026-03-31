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

router.get('/:id/priority', verifyToken, async (req, res, next) => {
  try {
    const items = await prisma.priorityOfi.findMany({
      where: { assessment_id: Number(req.params.id) },
      include: { indicator: { include: { category: true } } },
      orderBy: { priority_rank: 'asc' },
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

// Bulk upsert: body = [{ indicator_id, potential, resource }]
router.put('/:id/priority', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkOwnership(assessmentId, req.user.user_id);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    const items = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' });

    // Calculate P/R ratio and rank
    const withRatio = items
      .map((item) => ({
        ...item,
        pr_ratio: item.resource > 0 ? Number((item.potential / item.resource).toFixed(2)) : null,
      }))
      .sort((a, b) => (b.pr_ratio || 0) - (a.pr_ratio || 0))
      .map((item, idx) => ({ ...item, priority_rank: idx + 1 }));

    const ops = withRatio.map((item) =>
      prisma.priorityOfi.upsert({
        where: {
          assessment_id_indicator_id: {
            assessment_id: assessmentId,
            indicator_id: item.indicator_id,
          },
        },
        update: {
          potential: item.potential,
          resource: item.resource,
          pr_ratio: item.pr_ratio,
          priority_rank: item.priority_rank,
        },
        create: {
          assessment_id: assessmentId,
          indicator_id: item.indicator_id,
          potential: item.potential,
          resource: item.resource,
          pr_ratio: item.pr_ratio,
          priority_rank: item.priority_rank,
        },
      })
    );
    await prisma.$transaction(ops);
    res.json({ message: 'บันทึกลำดับความสำคัญสำเร็จ' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
