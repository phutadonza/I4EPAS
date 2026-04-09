const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');
const ExcelJS = require('exceljs');

const prisma = new PrismaClient();

// Helper: check ownership (same org or admin)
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

// GET /api/assessments/:id/export?format=excel
router.get('/:id/export', verifyToken, async (req, res, next) => {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await checkAccess(assessmentId, req.user.user_id, req.user.role);
    if (!assessment) return res.status(403).json({ error: 'ไม่มีสิทธิ์' });

    // Fetch all related data
    const [scores, plans] = await Promise.all([
      prisma.assessmentScore.findMany({
        where: { assessment_id: assessmentId },
        include: { indicator: { include: { category: true } } },
        orderBy: { indicator: { indicator_code: 'asc' } },
      }),
      prisma.improvementPlan.findMany({
        where: { assessment_id: assessmentId },
        include: { indicator: { include: { category: true } } },
        orderBy: { created_at: 'asc' },
      }),
    ]);

    const org = assessment.organization;
    const owner = org.user;

    // ─── Build Workbook ─────────────────────────────────────────────
    const wb = new ExcelJS.Workbook();
    wb.creator = 'ID4MAS';
    wb.created = new Date();

    // ── Styles ──────────────────────────────────────────────────────
    const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
    const subHeaderFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    const completedFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    const subHeaderFont = { bold: true, color: { argb: 'FF1E3A8A' }, size: 10 };
    const borderStyle = { style: 'thin', color: { argb: 'FFD1D5DB' } };
    const allBorders = { top: borderStyle, left: borderStyle, bottom: borderStyle, right: borderStyle };

    // ══════════════════════════════════════════════════════════════
    // SHEET 1: สรุปการประเมิน
    // ══════════════════════════════════════════════════════════════
    const ws1 = wb.addWorksheet('สรุปการประเมิน', { views: [{ showGridLines: false }] });
    ws1.columns = [
      { key: 'label', width: 30 },
      { key: 'value', width: 50 },
    ];

    // Title
    ws1.mergeCells('A1:B1');
    const titleCell = ws1.getCell('A1');
    titleCell.value = 'รายงานผลการประเมิน ID4MAS';
    titleCell.font = { bold: true, size: 16, color: { argb: 'FF1E3A8A' } };
    titleCell.alignment = { horizontal: 'center' };
    ws1.getRow(1).height = 30;

    ws1.mergeCells('A2:B2');
    ws1.getCell('A2').value = `ระบบประเมินสถานประกอบการเข้าสู่อุตสาหกรรม 4.0`;
    ws1.getCell('A2').alignment = { horizontal: 'center' };
    ws1.getCell('A2').font = { italic: true, color: { argb: 'FF6B7280' } };
    ws1.getRow(2).height = 20;

    // Section: ข้อมูลสถานประกอบการ
    const addSectionHeader = (ws, row, label) => {
      ws.mergeCells(`A${row}:B${row}`);
      const cell = ws.getCell(`A${row}`);
      cell.value = label;
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: 'left', indent: 1 };
      ws.getRow(row).height = 22;
    };

    const addInfoRow = (ws, row, label, value) => {
      const lCell = ws.getCell(`A${row}`);
      const vCell = ws.getCell(`B${row}`);
      lCell.value = label;
      lCell.font = { bold: true, color: { argb: 'FF374151' } };
      lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
      lCell.border = allBorders;
      vCell.value = value ?? '-';
      vCell.border = allBorders;
      vCell.alignment = { wrapText: true };
    };

    let r = 4;
    addSectionHeader(ws1, r++, '📋 ข้อมูลสถานประกอบการ');
    addInfoRow(ws1, r++, 'ชื่อสถานประกอบการ (ไทย)', org.name_th);
    addInfoRow(ws1, r++, 'ชื่อสถานประกอบการ (อังกฤษ)', org.name_en);
    addInfoRow(ws1, r++, 'เจ้าของ / ผู้ลงทะเบียน', `${owner.first_name} ${owner.last_name} (${owner.email})`);
    addInfoRow(ws1, r++, 'ที่อยู่สำนักงาน', org.office_address);
    addInfoRow(ws1, r++, 'จังหวัด', org.office_province);
    addInfoRow(ws1, r++, 'ขนาดกิจการ', org.business_size);
    addInfoRow(ws1, r++, 'จำนวนพนักงาน', org.employee_count);
    addInfoRow(ws1, r++, 'รหัส ISIC', org.isic_code);
    r++;

    addSectionHeader(ws1, r++, '📊 ข้อมูลการประเมิน');
    addInfoRow(ws1, r++, 'ปีที่ประเมิน', assessment.assessment_year);
    addInfoRow(ws1, r++, 'วันที่ประเมิน', assessment.assessment_date?.toLocaleDateString('th-TH') ?? '-');
    addInfoRow(ws1, r++, 'สถานะ', assessment.status === 'completed' ? 'เสร็จสิ้น ✓' : 'ร่าง');
    r++;

    // Summary stats
    const filledScores = scores.filter((s) => s.as_is_score);
    const avgAsIs = filledScores.length
      ? (filledScores.reduce((a, b) => a + b.as_is_score, 0) / filledScores.length).toFixed(2)
      : '-';
    const filledToBe = scores.filter((s) => s.to_be_score);
    const avgToBe = filledToBe.length
      ? (filledToBe.reduce((a, b) => a + b.to_be_score, 0) / filledToBe.length).toFixed(2)
      : '-';

    addSectionHeader(ws1, r++, '📈 สรุปคะแนน');
    addInfoRow(ws1, r++, 'จำนวนตัวชี้วัดที่ประเมิน', `${filledScores.length} ตัวชี้วัด`);
    addInfoRow(ws1, r++, 'คะแนนเฉลี่ย As Is', avgAsIs);
    addInfoRow(ws1, r++, 'คะแนนเฉลี่ย To Be', avgToBe);
    addInfoRow(ws1, r++, 'Gap เฉลี่ย', avgAsIs !== '-' && avgToBe !== '-' ? (avgToBe - avgAsIs).toFixed(2) : '-');
    addInfoRow(ws1, r++, 'จำนวนแผนพัฒนา', `${plans.length} โครงการ`);

    // ══════════════════════════════════════════════════════════════
    // SHEET 2: คะแนนรายตัวชี้วัด
    // ══════════════════════════════════════════════════════════════
    const ws2 = wb.addWorksheet('คะแนนรายตัวชี้วัด', { views: [{ showGridLines: false }] });
    ws2.columns = [
      { key: 'cat', header: 'หมวด', width: 30 },
      { key: 'code', header: 'รหัส', width: 12 },
      { key: 'name', header: 'ตัวชี้วัด', width: 50 },
      { key: 'asIs', header: 'As Is', width: 10 },
      { key: 'toBe', header: 'To Be', width: 10 },
      { key: 'gap', header: 'Gap', width: 10 },
      { key: 'evidence', header: 'หลักฐาน / บันทึก', width: 40 },
    ];

    // Table header
    const ws2Header = ws2.getRow(1);
    ws2Header.height = 24;
    ['cat', 'code', 'name', 'asIs', 'toBe', 'gap', 'evidence'].forEach((k) => {
      const cell = ws2Header.getCell(ws2.getColumn(k).number);
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = allBorders;
    });

    // Group by category for sub-headers
    const catGroups = {};
    scores.forEach((s) => {
      const catName = s.indicator?.category?.name_th ?? 'ไม่ระบุ';
      if (!catGroups[catName]) catGroups[catName] = [];
      catGroups[catName].push(s);
    });

    let rowIdx = 2;
    for (const [catName, catScores] of Object.entries(catGroups)) {
      // Category sub-header
      const subRow = ws2.getRow(rowIdx++);
      subRow.height = 20;
      const merged = subRow.getCell(1);
      ws2.mergeCells(`A${rowIdx - 1}:G${rowIdx - 1}`);
      merged.value = `📁 ${catName}`;
      merged.fill = subHeaderFill;
      merged.font = subHeaderFont;
      merged.alignment = { horizontal: 'left', indent: 1 };

      for (const s of catScores) {
        const gap = s.to_be_score && s.as_is_score ? s.to_be_score - s.as_is_score : null;
        const dataRow = ws2.getRow(rowIdx++);
        dataRow.height = 18;

        dataRow.getCell(1).value = '';  // cat (already shown in sub-header)
        dataRow.getCell(2).value = s.indicator?.indicator_code ?? '';
        dataRow.getCell(3).value = s.indicator?.name_th ?? '';
        dataRow.getCell(4).value = s.as_is_score ?? '-';
        dataRow.getCell(5).value = s.to_be_score ?? '-';
        dataRow.getCell(6).value = gap !== null ? gap : '-';
        dataRow.getCell(7).value = s.evidence_note ?? '';

        // Style
        [1, 2, 3, 4, 5, 6, 7].forEach((col) => {
          const c = dataRow.getCell(col);
          c.border = allBorders;
          c.alignment = { vertical: 'middle', wrapText: col === 3 || col === 7 };
          if (col === 4 || col === 5 || col === 6) c.alignment.horizontal = 'center';
        });

        // Color gap
        if (gap !== null && gap > 0) {
          dataRow.getCell(6).font = { color: { argb: 'FFEA580C' }, bold: true };
        }

        // Zebra stripe
        if ((rowIdx - 1) % 2 === 0) {
          [1, 2, 3, 4, 5, 6, 7].forEach((col) => {
            dataRow.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
          });
        }
      }
    }

    ws2.autoFilter = { from: 'A1', to: 'G1' };
    ws2.views = [{ state: 'frozen', ySplit: 1 }];

    // ══════════════════════════════════════════════════════════════
    // SHEET 3: แผนพัฒนา
    // ══════════════════════════════════════════════════════════════
    const ws3 = wb.addWorksheet('แผนพัฒนา', { views: [{ showGridLines: false }] });
    ws3.columns = [
      { key: 'no', header: 'ที่', width: 6 },
      { key: 'code', header: 'ตัวชี้วัด', width: 12 },
      { key: 'project', header: 'ชื่อโครงการ', width: 40 },
      { key: 'projCode', header: 'รหัสโครงการ', width: 15 },
      { key: 'objective', header: 'วัตถุประสงค์', width: 35 },
      { key: 'outcome', header: 'ผลลัพธ์ที่คาดหวัง', width: 35 },
      { key: 'method', header: 'วิธีดำเนินการ', width: 35 },
      { key: 'start', header: 'วันเริ่ม', width: 14 },
      { key: 'end', header: 'วันสิ้นสุด', width: 14 },
      { key: 'type', header: 'ลักษณะโครงการ', width: 30 },
      { key: 'support', header: 'ต้องการความช่วยเหลือ', width: 30 },
    ];

    const ws3Header = ws3.getRow(1);
    ws3Header.height = 24;
    ws3.columns.forEach((_, i) => {
      const cell = ws3Header.getCell(i + 1);
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = allBorders;
    });

    plans.forEach((plan, idx) => {
      const types = [
        plan.improve_productivity && 'Productivity',
        plan.improve_efficiency && 'Efficiency',
        plan.improve_safety && 'Safety',
        plan.other_type && `อื่นๆ (${plan.other_type_detail || ''})`,
      ].filter(Boolean).join(', ');

      const supports = [
        plan.need_funding && 'เงินทุน',
        plan.need_consultant && 'ที่ปรึกษา',
        plan.need_rd && 'R&D',
        plan.need_other && `อื่นๆ (${plan.need_other_detail || ''})`,
      ].filter(Boolean).join(', ');

      const dataRow = ws3.getRow(idx + 2);
      dataRow.height = 20;
      dataRow.getCell(1).value = idx + 1;
      dataRow.getCell(2).value = plan.indicator?.indicator_code ?? '';
      dataRow.getCell(3).value = plan.project_name;
      dataRow.getCell(4).value = plan.project_code ?? '';
      dataRow.getCell(5).value = plan.objective ?? '';
      dataRow.getCell(6).value = plan.expected_outcome ?? '';
      dataRow.getCell(7).value = plan.method ?? '';
      dataRow.getCell(8).value = plan.start_date ? new Date(plan.start_date).toLocaleDateString('th-TH') : '';
      dataRow.getCell(9).value = plan.end_date ? new Date(plan.end_date).toLocaleDateString('th-TH') : '';
      dataRow.getCell(10).value = types || '-';
      dataRow.getCell(11).value = supports || '-';

      ws3.columns.forEach((_, i) => {
        const c = dataRow.getCell(i + 1);
        c.border = allBorders;
        c.alignment = { vertical: 'middle', wrapText: true };
        if (i === 0 || i === 1) c.alignment.horizontal = 'center';
      });

      if (idx % 2 === 0) {
        ws3.columns.forEach((_, i) => {
          dataRow.getCell(i + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        });
      }
    });

    ws3.autoFilter = { from: 'A1', to: 'K1' };
    ws3.views = [{ state: 'frozen', ySplit: 1 }];

    // ─── Send response ────────────────────────────────────────────
    const filename = `ID4MAS_Assessment_${assessment.assessment_year}_${assessmentId}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
