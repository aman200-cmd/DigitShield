import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  const errors = [], requests = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  await page.goto(new URL('../dist/DigitShield.html', import.meta.url).href);
  await page.locator('#scene canvas').waitFor();
  await page.getByRole('heading', { name: 'Valid checksum', exact: true }).waitFor();
  await page.locator('.orbit-settings summary').click();
  await page.locator('#scene-error').click();
  assert.match(await page.locator('#checksum-status').innerText(), /rejected/i);
  await page.locator('[data-key="mutate"]').click();
  await page.locator('#controls [name="type"]').selectOption('single');
  await page.locator('.run').click();
  await page.getByText('Export counts (JSON)').waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log('Offline file passed: 3D scene, validation, error injection and mutation worker. Zero HTTP requests.');
} finally {
  await browser.close();
}
