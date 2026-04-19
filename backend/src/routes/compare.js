const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/assessments/compare?ids=1,2,3
router.get('/compare', verifyToken, async (req, res, next) => {
  try {
    const idsParam = req.query.ids;
    if (!idsParam) {
      return res.status(400).json({ error: 'กรุณาระบุ ids ของการประเมิน' });
    }

    const ids = idsParam.split(',').map(Number).filter((n) => !isNaN(n));
    if (ids.length < 2) {
      return res.status(400).json({ error: 'ต้องระบุอย่างน้อย 2 การประเมิน' });
    }

    // Fetch assessments and verify ownership
    const assessments = await prisma.assessment.findMany({
      where: { assessment_id: { in: ids } },
      include: { organization: true },
      orderBy: { assessment_year: 'asc' },
    });

    if (assessments.length !== ids.length) {
      return res.status(404).json({ error: 'ไม่พบการประเมินบางรายการ' });
    }

    // Verify all belong to same org owned by user
    const orgIds = new Set(assessments.map((a) => a.org_id));
    if (orgIds.size > 1) {
      return res.status(400).json({ error: 'การประเมินต้องเป็นขององค์กรเดียวกัน' });
    }

    const org = assessments[0].organization;
    if (org.user_id !== req.user.user_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'ไม่มีสิทธิ์' });
    }

    // Fetch all scores in one query
    const scores = await prisma.assessmentScore.findMany({
      where: { assessment_id: { in: ids } },
      include: {
        indicator: { include: { category: true } },
        assessment: { select: { assessment_year: true } },
      },
      orderBy: { indicator: { indicator_code: 'asc' } },
    });

    res.json({
      assessments: assessments.map((a) => ({
        assessment_id: a.assessment_id,
        assessment_year: a.assessment_year,
        assessment_date: a.assessment_date,
        status: a.status,
      })),
      scores,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
