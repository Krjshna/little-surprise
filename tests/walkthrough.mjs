import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const OUT = path.resolve('tests/screenshots');
fs.mkdirSync(OUT, { recursive: true });

const width = Number(process.env.W || 390);
const height = Number(process.env.H || 844);
const label = process.env.LABEL || `${width}x${height}`;

const executablePath =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  permissions: ['camera'],
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; SM-S721B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
});
const page = await context.newPage();
const consoleIssues = [];
page.on('console', (msg) => {
  if (msg.text().startsWith('INFO: Created TensorFlow Lite')) return;
  if (msg.type() === 'error' || msg.type() === 'warning') consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));
page.on('requestfailed', (req) => consoleIssues.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`));

const shot = async (name) => {
  await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`), fullPage: false });
};
const clickText = async (text, timeout = 8000) => {
  const loc = page.locator('button').filter({ hasText: text }).first();
  await loc.waitFor({ state: 'visible', timeout });
  await loc.click();
};
const log = (...args) => console.log(`[${label}]`, ...args);

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(900);
await shot('01-welcome');
log('welcome', await page.evaluate(() => ({
  bodyScrollW: document.body.scrollWidth,
  innerW: innerWidth,
  innerH: innerHeight,
  brand: document.querySelector('.app-brand')?.textContent?.trim(),
})));

// Scene 02
await clickText('Open Your Surprise');
await page.waitForTimeout(1100);
await shot('01-opening-mid');
await page.waitForTimeout(1900);
await page.getByText('Hey Shanika!').waitFor({ state: 'visible', timeout: 6000 });
await page.waitForTimeout(900);
await shot('02-letter');
log('letter loaded');

await clickText("Let's See What You Made");
await page.waitForTimeout(950);
await page.getByText('Extreme boredom detected!').waitFor({ state: 'visible' });
await shot('03-mission-intro');

await clickText('Accept Mission');
await page.waitForTimeout(650);
await shot('03-smile-idle');
await clickText('Open Camera');
await page.waitForTimeout(1500);
await shot('03-smile-scanning');
await clickText('Continue without the camera');
await page.waitForTimeout(900);
await page.locator('.question-text').waitFor();
await page.waitForTimeout(550);
await shot('03-question');
await clickText('Watching reels for 5 hours');
await page.waitForTimeout(650);
await shot('03-question-answered');
await clickText('Next Mission');
await page.locator('.teddy-field').waitFor();
await shot('catch-teddy');
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Catch teddy' }).click();
await clickText('Next Mission');
await page.getByRole('button', { name: /Get My Prescription/ }).click();
await page.locator('.rx-stamp').waitFor();
await shot('clinic');
await page.getByRole('button', { name: /See My Award/ }).click();
await page.waitForTimeout(1300);
await shot('03-award');
await clickText('Claim My Reward');
await page.waitForTimeout(1300);

// Scene 04
await page.getByText('Okay, jokes apart...', { exact: true }).waitFor({ state: 'visible', timeout: 6000 });
await page.waitForTimeout(400);
await shot('04-hand-start');
await page.waitForTimeout(3300);
await shot('04-hand-holding');
await clickText('Show all the words');
await page.waitForTimeout(900);
await shot('04-hand-complete');
await clickText("There's Something More");
await page.waitForTimeout(2200);
await shot('05-memory');

await clickText('See What I Made');
await page.waitForTimeout(1800);
await shot('06-portrait-assembling-early');
await page.waitForTimeout(1800);
await shot('06-portrait-assembling-mid');
await page.waitForTimeout(2300);
await shot('06-portrait-revealed');
log('portrait', await page.evaluate(() => ({
  label: document.querySelector('.mosaic-zoom-label')?.textContent,
  canvas: (() => { const c = document.querySelector('.mosaic-canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { w: c.width, h: c.height, cssW: r.width, cssH: r.height }; })(),
})));

// zoom in via button
await page.getByRole('button', { name: 'Zoom in' }).click();
await page.waitForTimeout(500);
await shot('06-portrait-zoom-basic');
await page.getByRole('button', { name: 'Zoom in' }).click();
await page.waitForTimeout(600);
await shot('06-portrait-zoom-more');
log('zoom label after 2x +', await page.locator('.mosaic-zoom-label').textContent());
await page.getByRole('button', { name: 'Show full portrait' }).click();
await page.waitForTimeout(350);
log('zoom label after reset', await page.locator('.mosaic-zoom-label').textContent());

// double tap zoom on canvas
const canvasBox = await page.locator('.mosaic-canvas').boundingBox();
if (canvasBox) {
  const cx = canvasBox.x + canvasBox.width * 0.5;
  const cy = canvasBox.y + canvasBox.height * 0.42;
  await page.touchscreen.tap(cx, cy);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(cx, cy);
  await page.waitForTimeout(500);
  log('zoom label after double tap', await page.locator('.mosaic-zoom-label').textContent());
  await shot('06-portrait-doubletap');
  // drag to pan
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 70, cy + 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await shot('06-portrait-panned');
  await page.getByRole('button', { name: 'Show full portrait' }).click();
  await page.waitForTimeout(300);
}

await clickText("There's One More Thing");
await page.waitForTimeout(1400);
await shot('06-sketch-revealing');
await page.waitForTimeout(1800);
await shot('06-sketch-complete');
await clickText('One Last Surprise');
await page.waitForTimeout(1200);
await shot('07-gift-closed');
await clickText('Open It');
await page.waitForTimeout(1500);
await shot('07-gift-open');
await clickText('One Final Message');
await page.waitForTimeout(1300);
await shot('08-final-letter-top');
// scroll final scroll to bottom
await page.evaluate(() => {
  const el = document.querySelector('.final-letter-scroll');
  if (el) el.scrollTop = el.scrollHeight;
});
await page.waitForTimeout(500);
await shot('08-final-letter-bottom');
await clickText('One Last Thing');
await page.waitForTimeout(650);
await shot('08-finale-offer');
await page.waitForTimeout(1900);
await shot('08-finale-accepted');
await page.waitForTimeout(2600);
await shot('08-finale-wave');
log('finale buttons', await page.getByRole('button').allTextContents());

// Replay
await clickText('Repeat the Surprise');
await page.waitForTimeout(1300);
await shot('09-replay-welcome');
log('replay heading', await page.locator('.welcome-kicker').textContent());

console.log(`[${label}] console issues:`, JSON.stringify(consoleIssues, null, 2));
await browser.close();
