const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { user_id: req.user.user_id },
    });
    res.json(org || null);
  } catch (err) {
    next(err);
  }
});

router.post('/', verifyToken, async (req, res, next) => {
  try {
    const existing = await prisma.organization.findUnique({
      where: { user_id: req.user.user_id },
    });
    if (existing) {
      return res.status(409).json({ error: 'มีข้อมูลสถานประกอบการแล้ว กรุณาใช้ PUT เพื่อแก้ไข' });
    }
    const org = await prisma.organization.create({
      data: { ...req.body, user_id: req.user.user_id },
    });
    res.status(201).json(org);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', verifyToken, async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { org_id: Number(req.params.id) },
    });
    if (!org || org.user_id !== req.user.user_id) {
      return res.status(403).json({ error: 'ไม่มีสิทธิ์แก้ไขข้อมูลนี้' });
    }
    const updated = await prisma.organization.update({
      where: { org_id: Number(req.params.id) },
      data: req.body,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
