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

router.get('/:id/scores', verifyToken, async (req, res, next) => {
  try {
    const scores = await prisma.assessmentScore.findMany({
      where: { assessment_id: Number(req.params.id) },
      include: { indicator: { include: { category: true } } },
      orderBy: { indicator: { indicator_code: 'asc' } },
    });
    res.json(scores);
  } catch (err) {
    next(err);
  }
});

// Bulk upsert scores: body = [{ indicator_id, as_is_score, to_be_score, evidence_note }]
router.put('/:id/scores', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkOwnership(assessmentId, req.user.user_id);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    const items = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' });

    const ops = items.map((item) =>
      prisma.assessmentScore.upsert({
        where: {
          assessment_id_indicator_id: {
            assessment_id: assessmentId,
            indicator_id: item.indicator_id,
          },
        },
        update: {
          as_is_score: item.as_is_score,
          to_be_score: item.to_be_score,
          evidence_note: item.evidence_note,
        },
        create: {
          assessment_id: assessmentId,
          indicator_id: item.indicator_id,
          as_is_score: item.as_is_score,
          to_be_score: item.to_be_score,
          evidence_note: item.evidence_note,
        },
      })
    );
    await prisma.$transaction(ops);
    res.json({ message: 'บันทึกคะแนนสำเร็จ' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
