const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();

// ─── Thai font path ─────────────────────────────────────────────────
const FONT_REGULAR = 'C:/Windows/Fonts/tahoma.ttf';
const FONT_BOLD = 'C:/Windows/Fonts/tahomabd.ttf';

// ─── Color Palette ──────────────────────────────────────────────────
const COLORS = {
  primary: '#1e40af',
  primaryLight: '#3b82f6',
  primaryBg: '#eff6ff',
  green: '#16a34a',
  greenBg: '#f0fdf4',
  orange: '#ea580c',
  orangeBg: '#fff7ed',
  gray: '#6b7280',
  grayLight: '#f3f4f6',
  grayBorder: '#d1d5db',
  dark: '#111827',
  white: '#ffffff',
  headerBg: '#1e3a8a',
  rowAlt: '#f9fafb',
};

// ─── Helper: check access ───────────────────────────────────────────
async function checkAccess(assessmentId, userId, role) {
  const assessment = await prisma.assessment.findUnique({
    where: { assessment_id: assessmentId },
    include: {
      organization: {
        include: { user: { select: { first_name: true, last_name: true, email: true } } },
      },
    },
  });
  if (!assessment) return null;
  if (assessment.organization.user_id !== userId && role !== 'admin') return null;
  return assessment;
}

// ─── Helper: draw rounded rect ──────────────────────────────────────
function roundedRect(doc, x, y, w, h, r) {
  doc.moveTo(x + r, y)
    .lineTo(x + w - r, y)
    .quadraticCurveTo(x + w, y, x + w, y + r)
    .lineTo(x + w, y + h - r)
    .quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    .lineTo(x + r, y + h)
    .quadraticCurveTo(x, y + h, x, y + h - r)
    .lineTo(x, y + r)
    .quadraticCurveTo(x, y, x + r, y);
}

// ─── Helper: draw radar chart ───────────────────────────────────────
function drawRadarChart(doc, cx, cy, radius, categories, asIsValues, toBeValues) {
  const n = categories.length;
  if (n < 3) return;

  const maxVal = 4;
  const angleStep = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2; // Start from top

  // Draw grid circles and labels
  for (let level = 1; level <= 4; level++) {
    const r = (level / maxVal) * radius;
    doc.save();
    doc.circle(cx, cy, r).lineWidth(0.5).strokeColor('#e5e7eb').stroke();
    // Level label
    doc.font(FONT_REGULAR).fontSize(7).fillColor('#9ca3af')
      .text(String(level), cx + 3, cy - r - 4, { width: 20 });
    doc.restore();
  }

  // Draw axis lines and category labels
  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep;
    const ex = cx + radius * Math.cos(angle);
    const ey = cy + radius * Math.sin(angle);

    doc.save();
    doc.moveTo(cx, cy).lineTo(ex, ey).lineWidth(0.5).strokeColor('#d1d5db').stroke();
    doc.restore();

    // Category label
    const labelDist = radius + 14;
    const lx = cx + labelDist * Math.cos(angle);
    const ly = cy + labelDist * Math.sin(angle);

    const labelWidth = 90;
    let labelX = lx - labelWidth / 2;
    let labelAlign = 'center';
    // Adjust label position based on angle
    if (Math.cos(angle) > 0.3) { labelX = lx; labelAlign = 'left'; }
    else if (Math.cos(angle) < -0.3) { labelX = lx - labelWidth; labelAlign = 'right'; }

    doc.font(FONT_REGULAR).fontSize(7).fillColor(COLORS.dark)
      .text(categories[i], labelX, ly - 5, { width: labelWidth, align: labelAlign });
  }

  // Helper: get polygon points
  function getPoints(values) {
    return values.map((v, i) => {
      const angle = startAngle + i * angleStep;
      const r = (v / maxVal) * radius;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    });
  }

  // Draw To-Be polygon (green, behind)
  const toBePoints = getPoints(toBeValues);
  if (toBePoints.length > 0) {
    doc.save();
    doc.moveTo(toBePoints[0].x, toBePoints[0].y);
    for (let i = 1; i < toBePoints.length; i++) doc.lineTo(toBePoints[i].x, toBePoints[i].y);
    doc.closePath();
    doc.fillColor('#22c55e', 0.12).fill();
    doc.moveTo(toBePoints[0].x, toBePoints[0].y);
    for (let i = 1; i < toBePoints.length; i++) doc.lineTo(toBePoints[i].x, toBePoints[i].y);
    doc.closePath();
    doc.lineWidth(1.5).strokeColor('#22c55e').stroke();
    doc.restore();
    // Dots
    toBePoints.forEach((p) => {
      doc.circle(p.x, p.y, 2.5).fillColor('#22c55e').fill();
    });
  }

  // Draw As-Is polygon (blue, front)
  const asIsPoints = getPoints(asIsValues);
  if (asIsPoints.length > 0) {
    doc.save();
    doc.moveTo(asIsPoints[0].x, asIsPoints[0].y);
    for (let i = 1; i < asIsPoints.length; i++) doc.lineTo(asIsPoints[i].x, asIsPoints[i].y);
    doc.closePath();
    doc.fillColor('#3b82f6', 0.15).fill();
    doc.moveTo(asIsPoints[0].x, asIsPoints[0].y);
    for (let i = 1; i < asIsPoints.length; i++) doc.lineTo(asIsPoints[i].x, asIsPoints[i].y);
    doc.closePath();
    doc.lineWidth(1.5).strokeColor('#3b82f6').stroke();
    doc.restore();
    // Dots
    asIsPoints.forEach((p) => {
      doc.circle(p.x, p.y, 2.5).fillColor('#3b82f6').fill();
    });
  }

  // Legend
  const legendY = cy + radius + 30;
  const legendX = cx - 70;
  // As Is
  doc.rect(legendX, legendY, 10, 10).fillColor('#3b82f6').fill();
  doc.font(FONT_REGULAR).fontSize(8).fillColor(COLORS.dark)
    .text('As Is', legendX + 14, legendY + 1);
  // To Be
  doc.rect(legendX + 70, legendY, 10, 10).fillColor('#22c55e').fill();
  doc.font(FONT_REGULAR).fontSize(8).fillColor(COLORS.dark)
    .text('To Be', legendX + 84, legendY + 1);
}

// ─── Helper: stat card ──────────────────────────────────────────────
function drawStatCard(doc, x, y, w, h, value, label, color, bgColor) {
  // Background
  doc.save();
  roundedRect(doc, x, y, w, h, 6);
  doc.fillColor(bgColor).fill();
  // Left accent bar
  doc.rect(x, y + 4, 3, h - 8).fillColor(color).fill();
  doc.restore();

  // Value
  doc.font(FONT_BOLD).fontSize(20).fillColor(color)
    .text(String(value), x + 12, y + 10, { width: w - 20, align: 'center' });
  // Label
  doc.font(FONT_REGULAR).fontSize(8).fillColor(COLORS.gray)
    .text(label, x + 12, y + 34, { width: w - 20, align: 'center' });
}

// ─── Helper: draw table ─────────────────────────────────────────────
function drawScoreTable(doc, scores, startY, pageWidth, margins) {
  const tableX = margins.left;
  const tableW = pageWidth - margins.left - margins.right;
  const cols = [
    { key: 'code', label: 'รหัส', width: 42 },
    { key: 'name', label: 'ตัวชี้วัด', width: tableW - 42 - 40 - 40 - 40 - 110 },
    { key: 'asIs', label: 'As Is', width: 40 },
    { key: 'toBe', label: 'To Be', width: 40 },
    { key: 'gap', label: 'Gap', width: 40 },
    { key: 'evidence', label: 'หลักฐาน / บันทึก', width: 110 },
  ];

  const rowH = 20;
  const headerH = 22;
  let y = startY;

  // Header
  let hx = tableX;
  cols.forEach((col) => {
    doc.rect(hx, y, col.width, headerH).fillColor(COLORS.headerBg).fill();
    doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.white)
      .text(col.label, hx + 4, y + 6, { width: col.width - 8, align: 'center' });
    hx += col.width;
  });
  y += headerH;

  // Rows
  let currentCategory = '';
  scores.forEach((s, idx) => {
    const catName = s.indicator?.category?.name_th || '';
    const gap = s.to_be_score && s.as_is_score ? s.to_be_score - s.as_is_score : null;

    // Category sub-header
    if (catName !== currentCategory) {
      currentCategory = catName;
      // Check page break
      if (y + rowH + 18 > doc.page.height - 50) {
        doc.addPage();
        y = 50;
      }
      doc.rect(tableX, y, tableW, 18).fillColor('#dbeafe').fill();
      doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.primary)
        .text(catName, tableX + 8, y + 4, { width: tableW - 16 });
      y += 18;
    }

    // Check page break
    if (y + rowH > doc.page.height - 50) {
      doc.addPage();
      y = 50;
      // Re-draw header on new page
      hx = tableX;
      cols.forEach((col) => {
        doc.rect(hx, y, col.width, headerH).fillColor(COLORS.headerBg).fill();
        doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.white)
          .text(col.label, hx + 4, y + 6, { width: col.width - 8, align: 'center' });
        hx += col.width;
      });
      y += headerH;
    }

    // Zebra stripe
    const bgColor = idx % 2 === 0 ? COLORS.white : COLORS.rowAlt;
    doc.rect(tableX, y, tableW, rowH).fillColor(bgColor).fill();

    // Border bottom
    doc.moveTo(tableX, y + rowH).lineTo(tableX + tableW, y + rowH)
      .lineWidth(0.3).strokeColor('#e5e7eb').stroke();

    // Cell data
    let cx = tableX;
    const rowData = [
      { value: s.indicator?.indicator_code || '', align: 'center', font: FONT_BOLD, color: COLORS.primaryLight },
      { value: s.indicator?.name_th || '', align: 'left', font: FONT_REGULAR, color: COLORS.dark },
      { value: s.as_is_score != null ? String(s.as_is_score) : '-', align: 'center', font: FONT_BOLD, color: COLORS.primaryLight },
      { value: s.to_be_score != null ? String(s.to_be_score) : '-', align: 'center', font: FONT_BOLD, color: COLORS.green },
      { value: gap !== null ? (gap > 0 ? `+${gap}` : String(gap)) : '-', align: 'center', font: FONT_BOLD, color: gap > 0 ? COLORS.orange : COLORS.gray },
      { value: s.evidence_note || '-', align: 'left', font: FONT_REGULAR, color: COLORS.gray },
    ];

    rowData.forEach((cell, ci) => {
      doc.font(cell.font).fontSize(7).fillColor(cell.color)
        .text(cell.value, cx + 4, y + 6, { width: cols[ci].width - 8, align: cell.align, lineBreak: false });
      cx += cols[ci].width;
    });

    y += rowH;
  });

  return y;
}

// ═══════════════════════════════════════════════════════════════════
// GET /api/assessments/:id/export-pdf
// ═══════════════════════════════════════════════════════════════════
router.get('/:id/export-pdf', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkAccess(assessmentId, req.user.user_id, req.user.role);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    // Fetch all related data
    const [scores, priorities, plans] = await Promise.all([
      prisma.assessmentScore.findMany({
        where: { assessment_id: assessmentId },
        include: { indicator: { include: { category: true } } },
        orderBy: { indicator: { indicator_code: 'asc' } },
      }),
      prisma.priorityOfi.findMany({
        where: { assessment_id: assessmentId },
        include: { indicator: { include: { category: true } } },
        orderBy: { priority_rank: 'asc' },
      }),
      prisma.improvementPlan.findMany({
        where: { assessment_id: assessmentId },
        include: { indicator: { include: { category: true } } },
        orderBy: { created_at: 'asc' },
      }),
    ]);

    const org = assessment.organization;
    const owner = org.user;

    // ─── Create PDF ───────────────────────────────────────────────
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      info: {
        Title: `ID4MAS Assessment Report ${assessment.assessment_year}`,
        Author: 'ID4MAS System',
        Subject: `Assessment Report for ${org.name_th}`,
      },
      bufferPages: true,
    });

    // Register fonts
    doc.registerFont('Thai', FONT_REGULAR);
    doc.registerFont('ThaiBold', FONT_BOLD);

    const filename = `ID4MAS_Report_${assessment.assessment_year}_${assessmentId}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    doc.pipe(res);

    const pageW = doc.page.width;
    const margins = doc.page.margins;
    const contentW = pageW - margins.left - margins.right;

    // ════════════════════════════════════════════════════════════
    // PAGE 1: COVER + SUMMARY
    // ════════════════════════════════════════════════════════════

    // Header gradient bar
    doc.rect(0, 0, pageW, 120).fillColor(COLORS.headerBg).fill();
    doc.rect(0, 120, pageW, 4).fillColor(COLORS.primaryLight).fill();

    // Title
    doc.font(FONT_BOLD).fontSize(22).fillColor(COLORS.white)
      .text('รายงานผลการประเมิน', margins.left, 30, { width: contentW, align: 'center' });
    doc.font(FONT_REGULAR).fontSize(11).fillColor('#bfdbfe')
      .text('Industry 4.0 Maturity Assessment System (ID4MAS)', margins.left, 58, { width: contentW, align: 'center' });

    // Org name under header
    doc.font(FONT_BOLD).fontSize(10).fillColor('#93c5fd')
      .text(org.name_th, margins.left, 80, { width: contentW, align: 'center' });
    doc.font(FONT_REGULAR).fontSize(8).fillColor('#93c5fd')
      .text(`ปีประเมิน ${assessment.assessment_year}  |  สถานะ: ${assessment.status === 'completed' ? 'เสร็จสิ้น' : 'ร่าง'}`, margins.left, 96, { width: contentW, align: 'center' });

    let y = 140;

    // ── Organization Info Section ────────────────────────────────
    // Section title
    doc.font(FONT_BOLD).fontSize(11).fillColor(COLORS.primary)
      .text('ข้อมูลสถานประกอบการ', margins.left, y);
    y += 18;

    // Info rows in a card-like box
    const infoRows = [
      ['ชื่อสถานประกอบการ (ไทย)', org.name_th],
      ['ชื่อสถานประกอบการ (อังกฤษ)', org.name_en || '-'],
      ['ผู้ลงทะเบียน', `${owner.first_name} ${owner.last_name} (${owner.email})`],
      ['ที่อยู่สำนักงาน', org.office_address || '-'],
      ['จังหวัด', org.office_province || '-'],
      ['ขนาดกิจการ', org.business_size || '-'],
      ['จำนวนพนักงาน', org.employee_count != null ? String(org.employee_count) : '-'],
      ['วันที่ประเมิน', assessment.assessment_date ? new Date(assessment.assessment_date).toLocaleDateString('th-TH') : '-'],
    ];

    // Draw info box
    const infoBoxH = infoRows.length * 18 + 4;
    doc.save();
    roundedRect(doc, margins.left, y, contentW, infoBoxH, 4);
    doc.lineWidth(0.5).strokeColor(COLORS.grayBorder).stroke();
    doc.restore();

    infoRows.forEach((row, i) => {
      const ry = y + 2 + i * 18;
      if (i % 2 === 0) {
        doc.rect(margins.left + 0.5, ry, contentW - 1, 18).fillColor(COLORS.grayLight).fill();
      }
      doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.dark)
        .text(row[0], margins.left + 10, ry + 5, { width: 160 });
      doc.font(FONT_REGULAR).fontSize(7.5).fillColor(COLORS.gray)
        .text(row[1], margins.left + 175, ry + 5, { width: contentW - 185 });
    });
    y += infoBoxH + 16;

    // ── Summary Stats Cards ─────────────────────────────────────
    const filledScores = scores.filter((s) => s.as_is_score != null);
    const filledToBe = scores.filter((s) => s.to_be_score != null);
    const avgAsIs = filledScores.length ? (filledScores.reduce((a, b) => a + b.as_is_score, 0) / filledScores.length).toFixed(2) : '-';
    const avgToBe = filledToBe.length ? (filledToBe.reduce((a, b) => a + b.to_be_score, 0) / filledToBe.length).toFixed(2) : '-';
    const gapAvg = avgAsIs !== '-' && avgToBe !== '-' ? (avgToBe - avgAsIs).toFixed(2) : '-';

    doc.font(FONT_BOLD).fontSize(11).fillColor(COLORS.primary)
      .text('สรุปผลการประเมิน', margins.left, y);
    y += 18;

    const cardW = (contentW - 20) / 3;
    drawStatCard(doc, margins.left, y, cardW, 52, avgAsIs, 'คะแนนเฉลี่ย As Is', COLORS.primaryLight, COLORS.primaryBg);
    drawStatCard(doc, margins.left + cardW + 10, y, cardW, 52, avgToBe, 'คะแนนเฉลี่ย To Be', COLORS.green, COLORS.greenBg);
    drawStatCard(doc, margins.left + (cardW + 10) * 2, y, cardW, 52, gapAvg, 'Gap เฉลี่ย', COLORS.orange, COLORS.orangeBg);
    y += 68;

    // Additional stats line
    doc.font(FONT_REGULAR).fontSize(7.5).fillColor(COLORS.gray)
      .text(`ตัวชี้วัดที่ประเมิน: ${filledScores.length} รายการ  |  แผนพัฒนา: ${plans.length} โครงการ  |  Priority OFI: ${priorities.length} รายการ`,
        margins.left, y, { width: contentW, align: 'center' });
    y += 20;

    // ── Radar Chart ─────────────────────────────────────────────
    const categoryMap = {};
    scores.forEach((s) => {
      const catName = s.indicator?.category?.name_th;
      if (!catName) return;
      if (!categoryMap[catName]) categoryMap[catName] = { asIs: [], toBe: [] };
      if (s.as_is_score != null) categoryMap[catName].asIs.push(s.as_is_score);
      if (s.to_be_score != null) categoryMap[catName].toBe.push(s.to_be_score);
    });

    const categories = Object.keys(categoryMap);
    const asIsAvgs = categories.map((c) => {
      const vals = categoryMap[c].asIs;
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    });
    const toBeAvgs = categories.map((c) => {
      const vals = categoryMap[c].toBe;
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    });

    if (categories.length >= 3) {
      doc.font(FONT_BOLD).fontSize(11).fillColor(COLORS.primary)
        .text('Spider Chart — คะแนนเฉลี่ยรายหมวด', margins.left, y);
      y += 16;

      const chartRadius = 90;
      const chartCX = pageW / 2;
      const chartCY = y + chartRadius + 20;

      drawRadarChart(doc, chartCX, chartCY, chartRadius, categories, asIsAvgs, toBeAvgs);
      y = chartCY + chartRadius + 50;
    }

    // ════════════════════════════════════════════════════════════
    // PAGE 2+: SCORE TABLE
    // ════════════════════════════════════════════════════════════
    doc.addPage();

    // Section header bar
    doc.rect(0, 0, pageW, 36).fillColor(COLORS.headerBg).fill();
    doc.font(FONT_BOLD).fontSize(12).fillColor(COLORS.white)
      .text('คะแนนรายตัวชี้วัด', margins.left, 10, { width: contentW, align: 'center' });

    const tableEndY = drawScoreTable(doc, scores, 48, pageW, margins);

    // ════════════════════════════════════════════════════════════
    // PAGE 3+: PRIORITY OFI (if exists)
    // ════════════════════════════════════════════════════════════
    if (priorities.length > 0) {
      doc.addPage();
      doc.rect(0, 0, pageW, 36).fillColor(COLORS.headerBg).fill();
      doc.font(FONT_BOLD).fontSize(12).fillColor(COLORS.white)
        .text('Priority OFI — ลำดับความสำคัญ', margins.left, 10, { width: contentW, align: 'center' });

      let py = 48;
      const priCols = [
        { label: 'ลำดับ', width: 35 },
        { label: 'รหัส', width: 42 },
        { label: 'ตัวชี้วัด', width: contentW - 35 - 42 - 55 - 55 - 55 },
        { label: 'Potential', width: 55 },
        { label: 'Resource', width: 55 },
        { label: 'P/R Ratio', width: 55 },
      ];

      // Header
      let px = margins.left;
      priCols.forEach((col) => {
        doc.rect(px, py, col.width, 22).fillColor(COLORS.headerBg).fill();
        doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.white)
          .text(col.label, px + 4, py + 6, { width: col.width - 8, align: 'center' });
        px += col.width;
      });
      py += 22;

      priorities.forEach((p, idx) => {
        if (py + 20 > doc.page.height - 50) {
          doc.addPage();
          py = 50;
        }

        const bg = idx % 2 === 0 ? COLORS.white : COLORS.rowAlt;
        doc.rect(margins.left, py, contentW, 20).fillColor(bg).fill();
        doc.moveTo(margins.left, py + 20).lineTo(margins.left + contentW, py + 20)
          .lineWidth(0.3).strokeColor('#e5e7eb').stroke();

        const isTop3 = idx < 3;
        const rankColor = isTop3 ? COLORS.orange : COLORS.gray;

        let rx = margins.left;
        const rowVals = [
          { v: `#${p.priority_rank || idx + 1}`, color: rankColor, font: FONT_BOLD },
          { v: p.indicator?.indicator_code || '', color: COLORS.primaryLight, font: FONT_BOLD },
          { v: p.indicator?.name_th || '', color: COLORS.dark, font: FONT_REGULAR },
          { v: p.potential != null ? String(p.potential) : '-', color: COLORS.dark, font: FONT_REGULAR },
          { v: p.resource != null ? String(p.resource) : '-', color: COLORS.dark, font: FONT_REGULAR },
          { v: p.pr_ratio != null ? String(Number(p.pr_ratio).toFixed(2)) : '-', color: COLORS.primary, font: FONT_BOLD },
        ];

        rowVals.forEach((cell, ci) => {
          const align = ci === 2 ? 'left' : 'center';
          doc.font(cell.font).fontSize(7).fillColor(cell.color)
            .text(cell.v, rx + 4, py + 6, { width: priCols[ci].width - 8, align, lineBreak: false });
          rx += priCols[ci].width;
        });

        py += 20;
      });
    }

    // ════════════════════════════════════════════════════════════
    // PAGE 4+: IMPROVEMENT PLANS (if exists)
    // ════════════════════════════════════════════════════════════
    if (plans.length > 0) {
      doc.addPage();
      doc.rect(0, 0, pageW, 36).fillColor(COLORS.headerBg).fill();
      doc.font(FONT_BOLD).fontSize(12).fillColor(COLORS.white)
        .text('แผนพัฒนา — Improvement Plans', margins.left, 10, { width: contentW, align: 'center' });

      let ply = 48;

      plans.forEach((plan, idx) => {
        // Check page break (each plan card ~100px)
        if (ply + 100 > doc.page.height - 50) {
          doc.addPage();
          ply = 50;
        }

        // Plan card
        const cardH = 88;
        doc.save();
        roundedRect(doc, margins.left, ply, contentW, cardH, 4);
        doc.lineWidth(0.5).strokeColor(COLORS.grayBorder).stroke();
        doc.restore();

        // Left accent
        doc.rect(margins.left, ply + 4, 3, cardH - 8).fillColor(COLORS.primaryLight).fill();

        // Plan number badge
        doc.circle(margins.left + 18, ply + 14, 8).fillColor(COLORS.primary).fill();
        doc.font(FONT_BOLD).fontSize(7).fillColor(COLORS.white)
          .text(String(idx + 1), margins.left + 12, ply + 10, { width: 12, align: 'center' });

        // Project name
        doc.font(FONT_BOLD).fontSize(9).fillColor(COLORS.dark)
          .text(plan.project_name, margins.left + 32, ply + 8, { width: contentW - 42 });

        // Indicator code
        doc.font(FONT_REGULAR).fontSize(7).fillColor(COLORS.primaryLight)
          .text(`ตัวชี้วัด: ${plan.indicator?.indicator_code || '-'} — ${plan.indicator?.name_th || '-'}`,
            margins.left + 32, ply + 22, { width: contentW - 42 });

        // Details grid
        const detY = ply + 38;
        const halfW = (contentW - 32) / 2;

        const details = [
          ['วัตถุประสงค์', plan.objective || '-'],
          ['ผลลัพธ์ที่คาดหวัง', plan.expected_outcome || '-'],
          ['วิธีดำเนินการ', plan.method || '-'],
          ['ระยะเวลา', `${plan.start_date ? new Date(plan.start_date).toLocaleDateString('th-TH') : '-'} ถึง ${plan.end_date ? new Date(plan.end_date).toLocaleDateString('th-TH') : '-'}`],
        ];

        details.forEach((d, di) => {
          const dx = margins.left + 12 + (di % 2) * halfW;
          const dy = detY + Math.floor(di / 2) * 22;
          doc.font(FONT_BOLD).fontSize(6.5).fillColor(COLORS.gray).text(d[0], dx, dy);
          doc.font(FONT_REGULAR).fontSize(7).fillColor(COLORS.dark)
            .text(d[1], dx, dy + 9, { width: halfW - 10, lineBreak: false });
        });

        ply += cardH + 8;
      });
    }

    // ════════════════════════════════════════════════════════════
    // FOOTER on all pages
    // ════════════════════════════════════════════════════════════
    const totalPages = doc.bufferedPageRange().count;
    for (let i = 0; i < totalPages; i++) {
      doc.switchToPage(i);
      // Footer line
      doc.moveTo(margins.left, doc.page.height - 35)
        .lineTo(pageW - margins.right, doc.page.height - 35)
        .lineWidth(0.5).strokeColor(COLORS.grayBorder).stroke();

      doc.font(FONT_REGULAR).fontSize(6.5).fillColor(COLORS.gray)
        .text('ID4MAS — Industry 4.0 Maturity Assessment System',
          margins.left, doc.page.height - 28, { width: contentW / 2, align: 'left' });
      doc.font(FONT_REGULAR).fontSize(6.5).fillColor(COLORS.gray)
        .text(`หน้า ${i + 1} / ${totalPages}`,
          pageW / 2, doc.page.height - 28, { width: contentW / 2, align: 'right' });
    }

    doc.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
