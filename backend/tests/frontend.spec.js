require('dotenv').config({ path: '../.env' });
const { test, expect } = require('@playwright/test');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const FRONTEND_URL = 'http://localhost:5173';
const TEST_EMAIL = 'ui_full_test@example.com';

async function cleanTestUser() {
  const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
  if (!user) return;
  const org = await prisma.organization.findUnique({ where: { user_id: user.user_id } });
  if (org) {
    const assessments = await prisma.assessment.findMany({ where: { org_id: org.org_id } });
    for (const a of assessments) {
      await prisma.improvementPlan.deleteMany({ where: { assessment_id: a.assessment_id } });
      await prisma.assessmentScore.deleteMany({ where: { assessment_id: a.assessment_id } });
      await prisma.priorityOfi.deleteMany({ where: { assessment_id: a.assessment_id } });
    }
    await prisma.assessment.deleteMany({ where: { org_id: org.org_id } });
    await prisma.organization.delete({ where: { user_id: user.user_id } });
  }
  await prisma.user.delete({ where: { email: TEST_EMAIL } });
}

test.describe.serial('Full-Scale Frontend UI E2E Test Flow', () => {

  test.beforeAll(async () => {
    await cleanTestUser();
  });

  test.afterAll(async () => {
    await cleanTestUser();
    await prisma.$disconnect();
  });

  test('Flow 1: Standard User Journey (Pure Clicks)', async ({ page }) => {
    // 1. Initial Page Load 
    await page.goto(FRONTEND_URL);
    await expect(page).toHaveURL(/.*\/login/);

    // 2. Click Register Link
    await page.click('a:has-text("สมัครสมาชิก")');
    await expect(page).toHaveURL(/.*\/register/);

    // 3. Fill Register Form
    await page.fill('input[name="first_name"]', 'FullFlow');
    await page.fill('input[name="last_name"]', 'UITester');
    await page.fill('input[name="email"]', TEST_EMAIL);
    await page.fill('input[name="password"]', 'password123');
    await page.fill('input[name="confirm"]', 'password123');
    await page.click('button[type="submit"]:has-text("สมัครสมาชิก")');
    
    // 4. Expect to be on dashboard
    await expect(page.locator('text=กรุณากรอกข้อมูลสถานประกอบการก่อนเริ่มประเมิน')).toBeVisible({ timeout: 15000 });

    // 5. Click Sidebar link for Organization
    await page.locator('nav a:has-text("ข้อมูลสถานประกอบการ")').click();
    await expect(page.locator('h1', { hasText: 'ข้อมูลสถานประกอบการ' })).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1000); // Wait for React Query reset
    
    // 6. Fill Org Profile
    await page.fill('input[name="name_th"]', 'บริษัท จัดเต็มการทดสอบ จำกัด');
    
    const checkbox = page.locator('input[name="same_as_office"]');
    if (!(await checkbox.isChecked())) await checkbox.check();

    const orgRespPromise = page.waitForResponse(r => r.url().includes('/api/organizations') && r.request().method() === 'POST');
    await page.click('button[type="submit"]:has-text("บันทึกข้อมูล")');
    await orgRespPromise;
    await expect(page.locator('text=บันทึกข้อมูลสำเร็จ')).toBeVisible({ timeout: 10000 });

    // 7. Click Sidebar link back to Dashboard
    await page.locator('nav a:has-text("ภาพรวม")').click();
    await expect(page.locator('button:has-text("สร้างการประเมินใหม่")')).toBeVisible({ timeout: 15000 });

    // 8. Click Create Assessment
    await page.click('button:has-text("สร้างการประเมินใหม่")');
    await page.click('button:has-text("เริ่มประเมิน")');

    // Expected to navigate to Questionnaire
    await page.waitForURL(/\/assessments\/\d+\/scores/, { timeout: 15000 });
    await expect(page.locator('h1:has-text("แบบประเมิน ID4MAS")')).toBeVisible();

    // 9. Fill Questionnaire
    const asIsBtn = page.locator('button:has-text("-- เลือกระดับ --")').nth(0);
    await asIsBtn.click();
    await page.locator('button:has-text("Level 1")').nth(0).click();

    const toBeBtn = page.locator('button:has-text("-- เลือกระดับ --")').nth(0);
    await toBeBtn.click();
    await page.locator('button:has-text("Level 3")').nth(0).click();

    await page.locator('textarea[placeholder^="ระบุหลักฐานที่มี"]').nth(0).fill('E2E Evidence Check');

    const scoreRespPromise = page.waitForResponse(r => r.url().includes('/scores') && r.request().method() === 'PUT');
    await page.click('button:has-text("บันทึก")');
    const scoreResp = await scoreRespPromise;
    const reqBody = scoreResp.request().postDataJSON();
    console.log('Scores PUT payload:', reqBody);
    await expect(page.locator('text=บันทึกคะแนนสำเร็จ')).toBeVisible({ timeout: 10000 });

    // 10. Navigate to Result
    await page.click('button:has-text("ดูผลการประเมิน →")');
    await expect(page.locator('h1:has-text("ผลการประเมิน")')).toBeVisible();

    // 11. View Result and Complete Assessment
    await expect(page.locator('text=Spider Chart — คะแนนเฉลี่ยรายหมวด')).toBeVisible();
    await page.click('button:has-text("ยืนยันการประเมิน")');
    await expect(page.locator('button:has-text("ยืนยันการประเมิน")')).toBeHidden({ timeout: 10000 });

    // Navigate to OFI
    await page.click('button:has-text("จัดลำดับ OFI →")');
    await expect(page.locator('h1:has-text("จัดลำดับโอกาสเพื่อการปรับปรุง (OFI)")')).toBeVisible({ timeout: 10000 });

    // 12. Priority OFI
    await page.locator('select').nth(0).selectOption('5');
    await page.locator('select').nth(1).selectOption('3');
    
    const priorityRespPromise = page.waitForResponse(r => r.url().includes('/priority') && r.request().method() === 'PUT');
    await page.click('button:has-text("บันทึก")');
    await priorityRespPromise;
    await expect(page.locator('text=บันทึกสำเร็จ')).toBeVisible({ timeout: 10000 });

    // Navigate to Plans
    await page.click('button:has-text("วางแผนปรับปรุง →")');
    await expect(page.locator('h1:has-text("แผนปรับปรุง / โครงการ")')).toBeVisible({ timeout: 10000 });

    // 13. Create Plan
    await page.click('button:has-text("เพิ่มแผนใหม่")');
    await expect(page.locator('h3:has-text("เพิ่มแผนปรับปรุงใหม่")')).toBeVisible();

    await page.fill('input[name="project_name"]', 'โครงการ Full E2E');
    await page.waitForSelector('select[name="indicator_id"] option:nth-child(2)', { state: 'attached' });
    await page.selectOption('select[name="indicator_id"]', { index: 1 });
    await page.fill('textarea[name="objective"]', 'ลุยตรวจครบวงจร');

    const planRespPromise = page.waitForResponse(r => r.url().includes('/plans') && r.request().method() === 'POST');
    await page.click('button[type="submit"]:has-text("บันทึก")');
    await planRespPromise;

    await expect(page.locator('h3:has-text("โครงการ Full E2E")')).toBeVisible({ timeout: 10000 });

    // 14. Edit Plan
    page.on('dialog', dialog => dialog.accept()); // Prepare for step 15
    await page.locator('button.text-blue-500').nth(0).click();
    await expect(page.locator('h3:has-text("แก้ไขแผนปรับปรุง")')).toBeVisible();
    await page.fill('input[name="project_name"]', 'โครงการ Full E2E (แก้ไขแล้ว)');
    
    const planEditRespPromise = page.waitForResponse(r => r.url().includes('/plans/') && r.request().method() === 'PUT');
    await page.click('button[type="submit"]:has-text("บันทึก")');
    const planEditResp = await planEditRespPromise;
    if (!planEditResp.ok()) {
      console.log('Plan Edit Failed:', await planEditResp.json());
    }
    await expect(page.locator('h3:has-text("โครงการ Full E2E (แก้ไขแล้ว)")')).toBeVisible({ timeout: 10000 });

    // 15. Delete Plan
    const planDelResp = page.waitForResponse(r => r.url().includes('/plans/') && r.request().method() === 'DELETE');
    await page.locator('button.text-red-500').nth(0).click();
    await planDelResp;
    await expect(page.locator('text=ยังไม่มีแผนปรับปรุง กดปุ่ม "เพิ่มแผนใหม่" เพื่อเริ่ม')).toBeVisible({ timeout: 10000 });

    // 16. Logout
    await page.locator('button:has-text("ออกจากระบบ")').click();
    await expect(page).toHaveURL(/.*\/login/, { timeout: 15000 });
  });

  test('Flow 2: Admin Dashboard Flow', async ({ page }) => {
    // 1. Initial Page Load
    await page.goto(FRONTEND_URL);
    await expect(page).toHaveURL(/.*\/login/);

    // 2. Login as Admin
    await page.fill('input[type="email"]', 'admin@id4mas.local');
    await page.fill('input[type="password"]', 'Admin@1234');
    await page.click('button:has-text("เข้าสู่ระบบ")');
    
    // 3. Wait for Admin dashboard redirect
    await expect(page).toHaveURL(/.*\/admin/, { timeout: 15000 });
    await expect(page.locator('h1:has-text("Admin Dashboard")')).toBeVisible({ timeout: 10000 });

    // 4. Verify Admin stat cards are visible
    await expect(page.locator('text=สถานประกอบการทั้งหมด')).toBeVisible();
    await expect(page.locator('text=สมาชิกทั้งหมด')).toBeVisible();

    // 5. Logout
    await page.locator('button:has-text("ออกจากระบบ")').click();
    await expect(page).toHaveURL(/.*\/login/, { timeout: 15000 });
  });
});
