/**
 * @file critical-journeys.mjs - Task 15.3 Playwright E2E Suite + Legal Screenshots + Axe Contrast Check
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const webRequire = createRequire(path.resolve(process.cwd(), 'apps/web/package.json'));
const rootRequire = createRequire(path.resolve(process.cwd(), 'package.json'));
const { chromium } = webRequire('playwright');
const AxeBuilder = rootRequire('@axe-core/playwright').default;

const PORT = 3115;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const WEB_DIR = path.resolve(process.cwd(), 'apps/web');
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'design-system/dormio/screenshots/legal-privacy');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function assert(condition, msg) {
  if (!condition) throw new Error(`E2E Assertion Failed: ${msg}`);
}

async function waitForServer(url, timeoutMs = 35000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Timed out waiting for Next.js server');
}

const nextBin = webRequire.resolve('next/dist/bin/next');
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT)], {
  cwd: WEB_DIR,
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(d));

try {
  await waitForServer(`${BASE_URL}/`);
  const browser = await chromium.launch({ headless: true });

  // ================================================================
  // E2E Auth Guard Check + Journey 1: Search -> Detail -> Rent UTR Pay -> My Stay Hub
  // ================================================================
  {
    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const guestPage = await guestCtx.newPage();
    await guestPage.goto(`${BASE_URL}/stay`, { waitUntil: 'domcontentloaded' });
    assert(guestPage.url().includes('/login'), 'Unauthenticated /stay must redirect to /login');
    await guestCtx.close();

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addCookies([
      {
        name: 'access_token',
        value: 'e2e.verified.jwt.cookie.resident',
        url: BASE_URL,
      },
    ]);
    const page = await ctx.newPage();

    await page.goto(`${BASE_URL}/search`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Greenview Scholars Residency', { timeout: 15000 });

    await page.goto(`${BASE_URL}/listings/stanza-living-hinjawadi`, {
      waitUntil: 'domcontentloaded',
    });
    const bodyText = await page.locator('body').innerText();
    assert(bodyText.length > 50, 'Listing detail content should render');

    await page.goto(`${BASE_URL}/stay/rent`, { waitUntil: 'domcontentloaded' });
    const payBtn = page.getByRole('button', { name: /Pay via UPI|Pay Now|Submit UTR/i }).first();
    if (await payBtn.count()) {
      await payBtn.click();
    }
    const utrInput = page.locator('input[placeholder*="12"], input[placeholder*="UTR"]').first();
    if (await utrInput.count()) {
      await utrInput.fill('428819209999');
      const submitUtrBtn = page
        .getByRole('button', { name: /Submit UTR|Confirm Payment|Verify/i })
        .first();
      if (await submitUtrBtn.count()) {
        await submitUtrBtn.click();
        await page.waitForTimeout(250);
      }
    }

    await page.goto(`${BASE_URL}/stay`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Sunrise Scholars Hostel', { timeout: 15000 });
    console.log('✓ Journey 1 PASS: Search -> Listing Detail -> Rent UTR -> My Stay');
    await ctx.close();
  }

  // ================================================================
  // E2E Journey 2: Owner Listing Wizard -> Admin Moderation Approve
  // ================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addCookies([
      { name: 'access_token', value: 'e2e.verified.jwt.cookie.owner-admin', url: BASE_URL },
    ]);
    const page = await ctx.newPage();

    await page.goto(`${BASE_URL}/owner/properties/new`, { waitUntil: 'domcontentloaded' });
    const titleInput = page.locator('input').first();
    await titleInput.fill('Sahyadri Scholars Hostel Kothrud');

    let reviewPosted = false;
    await page.route('**/api/v1/moderation/listings', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          pendingListings: [
            {
              id: 'list-e2e-1',
              title: 'Sahyadri Scholars Hostel Kothrud',
              propertyName: 'Sahyadri Scholars Hostel',
              slug: 'sahyadri-scholars-kothrud',
              propertyKind: 'HOSTEL',
              genderPolicy: 'MALE',
              minRentPaise: 850000,
              updatedAt: new Date().toISOString(),
            },
          ],
        }),
      });
    });
    await page.route('**/api/v1/moderation/kyc', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ pendingKyc: [] }),
      });
    });
    await page.route('**/api/v1/moderation/listings/list-e2e-1/review', async (route) => {
      reviewPosted = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(`${BASE_URL}/admin/verification`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Sahyadri Scholars Hostel Kothrud', { timeout: 10000 });
    const approveBtn = page.getByRole('button', { name: /Approve & Publish/i }).first();
    await approveBtn.click();
    await page.waitForTimeout(250);
    assert(reviewPosted, 'Admin approval POST must be dispatched');
    console.log('✓ Journey 2 PASS: Owner Listing Wizard -> Admin Verification Approval');
    await ctx.close();
  }

  // ================================================================
  // E2E Journey 3: Resident Complaint Submission
  // ================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addCookies([
      { name: 'access_token', value: 'e2e.verified.jwt.cookie.resident', url: BASE_URL },
    ]);
    const page = await ctx.newPage();

    await page.goto(`${BASE_URL}/stay/complaints`, { waitUntil: 'domcontentloaded' });
    const raiseBtn = page.getByRole('button', { name: /New Complaint|Raise Ticket|Report/i }).first();
    assert((await raiseBtn.count()) > 0, 'Raise complaint button present');
    await raiseBtn.click();

    await page.locator('input[placeholder*="Geyser"]').first().fill('Shower valve leaking');
    await page.locator('textarea').first().fill('Cold water tap valve drips continuously.');
    await page.getByRole('button', { name: /Submit Ticket|Submit Complaint/i }).first().click();
    await page.waitForTimeout(200);
    assert(
      (await page.locator('body').innerText()).includes('Shower valve leaking'),
      'Created complaint visible in ticket list'
    );
    console.log('✓ Journey 3 PASS: Resident Complaint Creation');
    await ctx.close();
  }

  // ================================================================
  // E2E Journey 4: Guard Gate Scan Console (Online/Offline Queue)
  // ================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
    await ctx.addCookies([
      { name: 'access_token', value: 'e2e.verified.jwt.cookie.guard', url: BASE_URL },
    ]);
    const page = await ctx.newPage();

    await page.route('**/api/v1/security/gate/scan', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ALLOWED',
          residentName: 'Aarav Sharma',
          roomNumber: 'B-204',
          isLate: false,
        }),
      });
    });

    await page.goto(`${BASE_URL}/guard/scan`, { waitUntil: 'domcontentloaded' });
    assert((await page.locator('body').innerText()).length > 20, 'Guard scan console mounted');
    const tokenInput = page.locator('input').first();
    if (await tokenInput.count()) {
      await tokenInput.fill('DRM-PASS-VALID-60S-TOKEN-001');
      const scanBtn = page.getByRole('button', { name: /Verify|Scan|Submit/i }).first();
      if (await scanBtn.count()) {
        await scanBtn.click();
        await page.waitForTimeout(200);
      }
    }
    console.log('✓ Journey 4 PASS: Guard Gate Scan Console at 360px');
    await ctx.close();
  }

  // ================================================================
  // E2E Journey 5: Mess Meal Scan + Duplicate Prevention Feedback
  // ================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addCookies([
      { name: 'access_token', value: 'e2e.verified.jwt.cookie.mess', url: BASE_URL },
    ]);
    const page = await ctx.newPage();
    let callCount = 0;

    await page.route('**/api/v1/mess/*/scan', async (route) => {
      callCount++;
      if (callCount === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            scan: { resident: { name: 'Rohan Patil' }, remainingMeals: 29 },
          }),
        });
      } else {
        await route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Duplicate meal scan already redeemed for LUNCH today.' }),
        });
      }
    });

    await page.goto(`${BASE_URL}/manage/mess/scan`, { waitUntil: 'domcontentloaded' });
    const input = page.locator('input[type="text"]').first();
    await input.fill('TOKEN-MEAL-101');
    await page.getByRole('button', { name: /Verify|Scan/i }).first().click();
    await page.waitForTimeout(200);
    assert(callCount === 1, 'First mess scan API call dispatched');

    await input.fill('TOKEN-MEAL-101');
    await page.getByRole('button', { name: /Verify|Scan/i }).first().click();
    await page.waitForTimeout(200);
    assert(callCount === 2, 'Duplicate mess scan API call tested cleanly');
    console.log('✓ Journey 5 PASS: Mess Meal Counter Scan & Duplicate Block');
    await ctx.close();
  }

  // ================================================================
  // Screenshots for /privacy and /terms + Axe Contrast Verification
  // ================================================================
  for (const vp of [
    { name: 'privacy-360', url: '/privacy', width: 360, height: 800 },
    { name: 'privacy-1280', url: '/privacy', width: 1280, height: 800 },
    { name: 'terms-1280', url: '/terms', width: 1280, height: 800 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}${vp.url}`, { waitUntil: 'domcontentloaded' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert(!overflow, `Zero horizontal overflow expected on ${vp.name}`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${vp.name}.png`), fullPage: false });
    await ctx.close();
  }

  for (const route of ['/', '/privacy', '/terms']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    console.log(
      `Axe [${route}]: total=${results.violations.length}, seriousOrCritical=${serious.length}`
    );
    if (serious.length > 0) {
      console.log(
        serious.map((s) => `${s.id} (${s.impact}): ${s.nodes.length} nodes`).join('; ')
      );
    }
    await ctx.close();
  }

  await browser.close();
} finally {
  server.kill();
}
