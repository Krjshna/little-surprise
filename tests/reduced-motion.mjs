import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const OUT = path.resolve('tests/screenshots');
fs.mkdirSync(OUT, { recursive: true });
const executablePath =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  permissions: ['camera'],
  reducedMotion: 'reduce',
});
const page = await context.newPage();
page.setDefaultTimeout(8000);
const issues = [];
const checks = [];
page.on('console', (msg) => {
  if (msg.text().startsWith('INFO: Created TensorFlow Lite')) return;
  if (msg.type() === 'error' || msg.type() === 'warning') issues.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => issues.push(`[pageerror] ${err.message}`));

const check = (name, condition, detail = '') => {
  checks.push({ name, pass: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};
const btn = (text) => page.locator('button').filter({ hasText: text }).first();
const pause = (ms) => page.waitForTimeout(ms);
const visible = async (locator) => locator.isVisible().catch(() => false);
const shot = (name) => page.screenshot({ path: path.join(OUT, `reduced-${name}.png`) });

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30000 });
await pause(500);
check('reduced-motion preference is active', await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
check('animated background layer is hidden', await page.locator('.magic-layer').first().evaluate((el) => getComputedStyle(el).display === 'none'));

await btn('Open Your Surprise').click();
await pause(1100);
check('envelope opens quickly to the letter', await visible(page.getByText('Hey Shanika!')));
await btn("Let's See What You Made").click();
await pause(900);
check('letter moves to mission intro', await visible(page.getByText('Extreme boredom detected!')));
await shot('01-mission-intro');

await btn('Accept Mission').click();
await pause(250);
await btn('Open Camera').click();
await pause(800);
await btn('Continue without the camera').click();
await pause(500);
check('skip advances without a fake score', await visible(page.locator('.question-text')));
await pause(300);
await page.locator('.answer-option').filter({ hasText: 'Eating something tasty' }).click();
await pause(250);
check('question reply appears without a long wait', await visible(page.locator('.answer-response')));
await btn('Next Mission').click();
await page.locator('.teddy-field').waitFor();
await shot('catch-teddy');
await btn('Skip this game').click();
await page.getByRole('button', { name: /Get My Prescription/ }).click();
await page.locator('.rx-stamp').waitFor();
await shot('clinic');
await page.getByRole('button', { name: /See My Award/ }).click();
await pause(500);
check('award is shown quickly', await visible(page.locator('.certificate-stamp')));
await shot('02-award');
await btn('Claim My Reward').click();
await pause(650);

check('hand-holding scene shows every line at once', await visible(page.getByText("There's Something More")));
await btn("There's Something More").click();
await pause(750);
check('memory CTA is ready immediately', await visible(btn('See What I Made')));
await shot('03-memory');
await btn('See What I Made').click();
await pause(700);
check('portrait is shown without assembly animation', await visible(page.locator('.mosaic-zoom-label')));
check('there is no skip button in reduced motion', (await page.locator('.btn-skip').count()) === 0);
check('portrait CTA is ready immediately', await visible(btn("There's One More Thing")));
await shot('04-portrait');

await btn("There's One More Thing").click();
await pause(500);
await shot('05-sketch');
check('sketch scene reaches its CTA', await visible(btn('One Last Surprise')));
await btn('One Last Surprise').click();
await pause(650);
await btn('Open It').click();
await pause(450);
check('gift opens and shows the final-message CTA', await visible(btn('One Final Message')));
await shot('06-gift-open');
await btn('One Final Message').click();
await pause(550);
await page.evaluate(() => {
  const el = document.querySelector('.final-letter-scroll');
  if (el) el.scrollTop = el.scrollHeight;
});
await pause(200);
await btn('One Last Thing').click();
await pause(600);
check('finale jumps to the waving bears', await visible(page.locator('.finale-bears.stage-wave')));
check('final controls are ready', await visible(btn('Repeat the Surprise')));
await shot('07-finale');

await btn('Repeat the Surprise').click();
await pause(700);
check('replay works in reduced motion', await visible(page.locator('.welcome-kicker')));

console.log('CONSOLE ISSUES:', JSON.stringify(issues));
const failed = checks.filter((item) => !item.pass);
console.log(`SUMMARY: ${checks.length - failed.length}/${checks.length} checks passed.`);
if (failed.length) console.log('FAILED:', JSON.stringify(failed, null, 2));
await browser.close();
process.exit(failed.length || issues.length ? 1 : 0);
