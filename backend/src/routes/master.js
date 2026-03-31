const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { category_number: 'asc' },
      include: {
        indicators: {
          orderBy: { indicator_code: 'asc' },
          include: {
            levels: { orderBy: { level_number: 'asc' } },
          },
        },
      },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
