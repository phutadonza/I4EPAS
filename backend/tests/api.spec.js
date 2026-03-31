require('dotenv').config({ path: '../.env' });
const { test, expect } = require('@playwright/test');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const TEST_EMAIL = 'playwright_test@example.com';

let token = '';
let assessmentId = 0;
let planId = 0;
let validIndicatorId = 1;

// Helper function to deep clean the test user and all related data (Cascade Delete via Prisma)
async function cleanTestUser() {
  const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
  if (!user) return;

  const org = await prisma.organization.findUnique({ where: { user_id: user.user_id } });
  if (org) {
    const assessments = await prisma.assessment.findMany({ where: { org_id: org.org_id } });
    for (const a of assessments) {
      // 1. Delete all Improvement Plans under assessment
      await prisma.improvementPlan.deleteMany({ where: { assessment_id: a.assessment_id } });
      // 2. Delete all Assessment Scores under assessment
      await prisma.assessmentScore.deleteMany({ where: { assessment_id: a.assessment_id } });
      // 3. Delete all Priorities under assessment
      await prisma.priorityOfi.deleteMany({ where: { assessment_id: a.assessment_id } });
    }
    // 4. Delete Assessments under org
    await prisma.assessment.deleteMany({ where: { org_id: org.org_id } });
    // 5. Delete Org
    await prisma.organization.delete({ where: { user_id: user.user_id } });
  }
  // 6. Delete User
  await prisma.user.delete({ where: { email: TEST_EMAIL } });
}

test.describe.serial('API Full CRUD Flow Tests', () => {

  test.beforeAll(async () => {
    // Ensure clean state before start
    await cleanTestUser();
  });

  test.afterAll(async () => {
    // Delete the test data created after the test exactly as requested
    await cleanTestUser();
    await prisma.$disconnect();
  });

  test('1. Should register and login successfully', async ({ request }) => {
    // Register
    const regRes = await request.post('/api/auth/register', {
      data: {
        first_name: 'Test',
        last_name: 'Playwright',
        email: TEST_EMAIL,
        password: 'password123'
      }
    });
    const regJson = await regRes.json().catch(() => ({}));
    if (!regRes.ok()) console.error('Register failed:', regRes.status(), regJson);
    expect(regRes.ok()).toBeTruthy();

    // Login
    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: TEST_EMAIL,
        password: 'password123'
      }
    });
    expect(loginRes.ok()).toBeTruthy();
    
    const loginJson = await loginRes.json();
    expect(loginJson).toHaveProperty('token');
    token = loginJson.token;
  });

  test('2. Should create an organization', async ({ request }) => {
    const res = await request.post('/api/organizations', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name_th: 'บริษัท สมมติ จำกัด',
        same_as_office: true
      }
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.name_th).toBe('บริษัท สมมติ จำกัด');
  });

  test('3. Should create an assessment', async ({ request }) => {
    const res = await request.post('/api/assessments', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        assessment_year: 2026,
        assessment_date: '2026-04-01'
      }
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data).toHaveProperty('assessment_id');
    assessmentId = data.assessment_id;
  });

  test('4. Should create an improvement plan', async ({ request }) => {
    // Fetch valid indicator
    const catRes = await request.get('/api/master/categories');
    if (catRes.ok()) {
      const categories = await catRes.json();
      if (categories.length > 0 && categories[0].indicators.length > 0) {
        validIndicatorId = categories[0].indicators[0].indicator_id;
      }
    }

    // Create plan
    const res = await request.post(`/api/assessments/${assessmentId}/plans`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        indicator_id: validIndicatorId,
        project_name: 'โครงการเพิ่มประสิทธิภาพ',
        objective: 'เพือลดเวลาการทำงาน'
      }
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.project_name).toBe('โครงการเพิ่มประสิทธิภาพ');
    expect(data).toHaveProperty('plan_id');
    planId = data.plan_id;
  });

  test('5. Should read improvement plans', async ({ request }) => {
    const res = await request.get(`/api/assessments/${assessmentId}/plans`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(Array.isArray(data)).toBeTruthy();
    expect(data.length).toBe(1);
    expect(data[0].plan_id).toBe(planId);
  });

  test('6. Should update an improvement plan', async ({ request }) => {
    const res = await request.put(`/api/assessments/${assessmentId}/plans/${planId}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        project_name: 'โครงการเพิ่มประสิทธิภาพ Revised',
        expected_outcome: 'ประหยัดเวลา 50%'
      }
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.project_name).toBe('โครงการเพิ่มประสิทธิภาพ Revised');
    expect(data.expected_outcome).toBe('ประหยัดเวลา 50%');
  });

  test('7. Should delete an improvement plan', async ({ request }) => {
    const res = await request.delete(`/api/assessments/${assessmentId}/plans/${planId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.ok()).toBeTruthy();
    
    // Verify it is actually deleted
    const verifyRes = await request.get(`/api/assessments/${assessmentId}/plans`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await verifyRes.json();
    expect(data.find(p => p.plan_id === planId)).toBeUndefined();
  });

});
