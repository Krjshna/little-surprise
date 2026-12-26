import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

// Exercise real inference with a file-backed camera. No photo leaves the browser.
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
page.on('response', response => {
  if (/wasm|landmarker|vision_bundle/.test(response.url())) console.log(response.status(), response.url());
});
const posts = [];
page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
page.on('console', (msg) => {
  if (msg.type() === 'error' && !msg.text().startsWith('INFO: Created TensorFlow Lite')) issues.push(msg.text());
});
page.on('pageerror', (err) => issues.push(err.message));

const btn = (text) => page.locator('button').filter({ hasText: text }).first();

await page.goto(BASE, { waitUntil: 'networkidle' });
await btn('Open Your Surprise').click();
await page.getByText('Hey Shanika!').waitFor();
await btn("Let's See What You Made").click();
await btn('Accept Mission').click();
await btn('Open Camera').click();
await page.waitForFunction(() => document.querySelector('video')?.srcObject?.active);
const handle = await page.evaluateHandle(() => document.querySelector('video').srcObject);

const photo = page.locator('img.snapshot');
await photo.waitFor({ timeout: 165000 });
const details = await photo.evaluate(async img => {
  await img.decode();
  const blob = await (await fetch(img.src)).blob();
  return [img.naturalWidth, img.naturalHeight, blob.type, blob.size];
});
if (await handle.evaluate(stream => stream.active)) throw Error('Camera still active');
console.log('Local snapshot', details);
if (!details[0] || !details[1] || details[2] !== 'image/jpeg' || details[3] > 300000) throw Error('Bad photo');
await btn('Retake photo').click();
await page.locator('video').waitFor({ state: 'visible' });
await photo.waitFor({ timeout: 165000 });
await btn('Next Mission').click();
await page.getByText('What is the best medicine for boredom?').waitFor();
if (await photo.count() || issues.length || posts.length) throw Error(JSON.stringify({issues, posts}));
await browser.close();
