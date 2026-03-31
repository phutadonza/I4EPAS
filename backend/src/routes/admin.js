const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const prisma = new PrismaClient();

router.use(verifyToken, requireAdmin);

router.get('/organizations', async (req, res, next) => {
  try {
    const orgs = await prisma.organization.findMany({
      include: {
        user: { select: { first_name: true, last_name: true, email: true } },
        assessments: { orderBy: { assessment_year: 'desc' }, take: 1 },
      },
      orderBy: { created_at: 'desc' },
    });
    res.json(orgs);
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const [totalOrgs, totalAssessments, completedAssessments, totalUsers] = await Promise.all([
      prisma.organization.count(),
      prisma.assessment.count(),
      prisma.assessment.count({ where: { status: 'completed' } }),
      prisma.user.count({ where: { role: 'member' } }),
    ]);
    res.json({ totalOrgs, totalAssessments, completedAssessments, totalUsers });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
