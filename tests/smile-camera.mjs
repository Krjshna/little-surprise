import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

// Feeds a still smiling face to Chrome's fake camera and checks that the
// smile detector rates it and unlocks the next mission.
const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const OUT = path.resolve('tests/screenshots');
fs.mkdirSync(OUT, { recursive: true });
const executablePath =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const videoFile = process.env.FAKE_VIDEO;
if (!videoFile) {
  console.error('Set FAKE_VIDEO to a .y4m file with a smiling face.');
  process.exit(2);
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    '--no-sandbox',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    `--use-file-for-fake-video-capture=${videoFile}`,
  ],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  permissions: ['camera'],
});
const page = await context.newPage();
const issues = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') issues.push(msg.text());
});
page.on('pageerror', (err) => issues.push(err.message));

const btn = (text) => page.locator('button').filter({ hasText: text }).first();

await page.goto(BASE, { waitUntil: 'networkidle' });
await btn('Open Your Surprise').click();
await page.getByText('Hey Shanika!').waitFor();
await btn("Let's See What You Made").click();
await btn('Accept Mission').click();
await btn('Open Camera').click();

await page.waitForTimeout(9000);
await page.screenshot({ path: path.join(OUT, 'camera-smile-live.png') });
const rating = await page.locator('.smile-rating-value').textContent().catch(() => null);
console.log('rating shown:', rating);

const advanced = await page
  .getByText('What is the best medicine for boredom?')
  .isVisible()
  .catch(() => false);
console.log('advanced to next mission:', advanced);
console.log('console issues:', JSON.stringify(issues));
await browser.close();
process.exit(advanced && issues.length === 0 ? 0 : 1);
