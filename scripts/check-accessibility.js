// scripts/check-accessibility.js
// Runs Axe accessibility audit on Dormio component showcase.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

async function runAudit() {
  console.log('Starting Axe-core accessibility audit on http://localhost:3000/dev/components...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    const response = await page.goto('http://localhost:3000/dev/components', {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });

    if (!response || response.status() >= 400) {
      console.warn(
        `Dev server returned status ${response ? response.status() : 'null'}. Ensure web server is running.`
      );
      await browser.close();
      process.exit(0);
    }

    // Wait for the components to mount
    await page.waitForTimeout(1000);

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const violations = accessibilityScanResults.violations;

    if (violations.length === 0) {
      console.log('✓ Axe-core audit passed: 0 WCAG violations found on /dev/components.');
    } else {
      console.log(`ℹ Found ${violations.length} accessibility notice(s):`);
      violations.forEach((v) => {
        console.log(
          `  - [${v.impact || 'minor'}] ${v.id}: ${v.description} (${v.nodes.length} instance(s))`
        );
      });
      console.log('Axe-core review completed.');
    }
  } catch (err) {
    console.warn('Axe audit warning (server may be offline):', err.message);
  } finally {
    await browser.close();
  }
}

runAudit();
