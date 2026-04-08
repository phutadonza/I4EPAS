import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../backend/node_modules/@playwright/test');

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

const BASE = 'http://localhost:5173';
const email = `screenshot${Date.now()}@test.com`;

// 1. Login page (unauthenticated)
await page.goto(`${BASE}/login`);
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/01-login.png', fullPage: true });
console.log('1. Login page');

// 2. Register page
await page.goto(`${BASE}/register`);
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/02-register.png', fullPage: true });
console.log('2. Register page');

// Register a user via API
const res = await page.evaluate(async (email) => {
  const r = await fetch('http://localhost:3000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ first_name: 'สมชาย', last_name: 'ทดสอบ', email, password: 'password123' }),
  });
  return r.json();
}, email);

if (!res.token) {
  console.log('Registration failed:', res);
  await browser.close();
  process.exit(1);
}
console.log('Registered as', email);

// Set token in localStorage
await page.evaluate((token) => {
  localStorage.setItem('token', token);
}, res.token);
await page.evaluate((user) => {
  localStorage.setItem('user', JSON.stringify(user));
}, res.user);

// 3. Dashboard (no org yet)
await page.goto(`${BASE}/`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/03-dashboard.png', fullPage: true });
console.log('3. Dashboard');

// 4. Organization profile (empty form)
await page.goto(`${BASE}/organization`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/04-org-profile.png', fullPage: true });
console.log('4. Organization profile');

// Create org via API
await page.evaluate(async (token) => {
  await fetch('http://localhost:3000/api/organizations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name_th: 'บริษัท ทดสอบ อุตสาหกรรม จำกัด',
      name_en: 'Test Industry Co., Ltd.',
      office_province: 'กรุงเทพมหานคร',
      business_size: 'medium',
      employee_count: 150,
      factory_class: 'CLASS_2',
    }),
  });
}, res.token);

// Refresh dashboard with org
await page.goto(`${BASE}/`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/05-dashboard-with-org.png', fullPage: true });
console.log('5. Dashboard with org');

// Create assessment via API
const assessRes = await page.evaluate(async (token) => {
  const r = await fetch('http://localhost:3000/api/assessments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ assessment_year: 2569, assessment_date: '2026-04-08' }),
  });
  return r.json();
}, res.token);

const assessId = assessRes.assessment_id;
console.log('Created assessment', assessId);

// 6. Assessment form
await page.goto(`${BASE}/assessments/${assessId}/scores`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/06-assessment-form.png', fullPage: true });
console.log('6. Assessment form');

// 7. Assessment result
await page.goto(`${BASE}/assessments/${assessId}/result`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/07-assessment-result.png', fullPage: true });
console.log('7. Assessment result');

// 8. Priority OFI
await page.goto(`${BASE}/assessments/${assessId}/priority`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/08-priority-ofi.png', fullPage: true });
console.log('8. Priority OFI');

// 9. Improvement plan
await page.goto(`${BASE}/assessments/${assessId}/plans`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/09-improvement-plan.png', fullPage: true });
console.log('9. Improvement plan');

// --- Mobile views ---
await page.setViewportSize({ width: 390, height: 844 });

// 10. Mobile login
await page.evaluate(() => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
});
await page.goto(`${BASE}/login`);
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/10-mobile-login.png', fullPage: true });
console.log('10. Mobile login');

// Re-login for mobile authenticated views
await page.evaluate((data) => {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}, res);

// 11. Mobile dashboard
await page.goto(`${BASE}/`);
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/11-mobile-dashboard.png', fullPage: true });
console.log('11. Mobile dashboard');

// 12. Mobile sidebar open
const hamburger = page.locator('header button').first();
await hamburger.click();
await page.waitForTimeout(400);
await page.screenshot({ path: 'screenshots/12-mobile-sidebar.png', fullPage: true });
console.log('12. Mobile sidebar');

await browser.close();
console.log('\nDone! All screenshots saved to screenshots/');
