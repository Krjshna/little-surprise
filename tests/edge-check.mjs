import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const OUT = path.resolve('tests/screenshots');
fs.mkdirSync(OUT, { recursive: true });
const executablePath =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const context = await browser.newContext({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  permissions: ['camera'],
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; SM-S721B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
});
const page = await context.newPage();
page.setDefaultTimeout(9000);
const issues = [];
const checks = [];
page.on('console', (msg) => {
  if (msg.text().startsWith('INFO: Created TensorFlow Lite')) return;
  if (msg.type() === 'error' || msg.type() === 'warning') issues.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => issues.push(`[pageerror] ${err.message}`));
page.on('requestfailed', (req) => issues.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`));

await page.addInitScript(() => {
  window.__audioEvents = [];
  const originalPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function patchedPlay(...args) {
    window.__audioEvents.push({ type: 'play', src: this.src.split('/').pop(), at: Math.round(performance.now()) });
    const result = originalPlay.apply(this, args);
    if (result && result.catch) {
      result.catch((error) => window.__audioEvents.push({ type: 'play-error', src: this.src.split('/').pop(), msg: String(error) }));
    }
    return result;
  };
  const originalPause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause = function patchedPause(...args) {
    window.__audioEvents.push({ type: 'pause', src: this.src.split('/').pop(), at: Math.round(performance.now()) });
    return originalPause.apply(this, args);
  };
});

const check = (name, condition, detail = '') => {
  checks.push({ name, pass: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};
const shot = (name) => page.screenshot({ path: path.join(OUT, `edge-${name}.png`) });
const btn = (text) => page.locator('button').filter({ hasText: text }).first();
const pause = (ms) => page.waitForTimeout(ms);
const visible = async (locator) => locator.isVisible().catch(() => false);

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30000 });
await pause(900);

// ---- Music controls on the welcome scene ----
await page.getByRole('button', { name: 'Play music' }).click();
await pause(1300);
check('music plays after tap', (await page.locator('.music-label').textContent()) === 'Music on');
let audioEvents = await page.evaluate(() => window.__audioEvents);
check('music element requested playback', audioEvents.some((event) => event.type === 'play' && event.src?.includes('song.mp3')), JSON.stringify(audioEvents));
await page.getByRole('button', { name: 'Mute music' }).click();
await pause(500);
check('mute switches label', await visible(page.getByRole('button', { name: 'Unmute music' })));
await page.getByRole('button', { name: 'Unmute music' }).click();
await pause(500);
check('unmute switches label back', await visible(page.getByRole('button', { name: 'Mute music' })));

// ---- Envelope tap itself (not the button) ----
await page.locator('.env-float').click({ force: true });
await pause(3800);
check('tapping the envelope opens scene 2', await visible(page.getByText('Hey Shanika!')));
await pause(900);
await shot('01-letter-settled');
const letterCta = btn("Let's See What You Made");
const letterCtaBox = await letterCta.boundingBox();
check('letter CTA is fully in the 360x640 viewport', Boolean(letterCtaBox && letterCtaBox.y + letterCtaBox.height <= 640), JSON.stringify(letterCtaBox));

// ---- Mission ----
await letterCta.click();
await pause(1650);
await page.getByText('Extreme boredom detected!').waitFor();
await pause(700);
await shot('02-mission-intro-settled');
check('mission title uses story config', (await page.locator('.mission-title').innerText()).replace(/\s+/g, ' ').includes('OPERATION: DEFEAT BOREDOM'));

await btn('Accept Mission').click();
await pause(450);
check('accepted toast appears', await visible(page.locator('.mission-toast')));
await btn('Open Camera').click();
await pause(600);
check('accepted toast hides when scanning starts', !(await visible(page.locator('.mission-toast'))));
await pause(1200);
await btn('Continue without the camera').click();
await pause(800);
check('skip goes straight to question', await visible(page.locator('.question-text')));
await shot('04-question');

// Every answer responds and none blocks progress.
const optionExpectations = [
  ['Sleeping again', 'sleeping champion'],
  ['Watching reels for 5 hours', 'screen time report'],
  ['Eating something tasty', 'intelligent decision'],
  ['Annoying Krishna', 'accepted this job permanently'],
];
for (const [optionText, expected] of optionExpectations) {
  const option = page.locator('.answer-option').filter({ hasText: optionText }).first();
  await option.click();
  await pause(350);
  const response = await page.locator('.answer-response p').innerText();
  check(`answer "${optionText}" gives its own playful reply`, response.toLowerCase().includes(expected.toLowerCase()), response);
  const nextVisible = await visible(btn('Next Mission'));
  check(`answer "${optionText}" allows progression`, nextVisible);
}
await shot('05-question-annoying-krishna');
await btn('Next Mission').click();
await page.locator('.teddy-field').waitFor();
await shot('catch-teddy');
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Catch teddy' }).click();
await btn('Next Mission').click();
await page.getByRole('button', { name: /Get My Prescription/ }).click();
await page.locator('.rx-stamp').waitFor();
await shot('clinic');
await page.getByRole('button', { name: /See My Award/ }).click();
await pause(1500);
await shot('06-award-settled');
check('award stamp is visible', await visible(page.locator('.certificate-stamp')));
const stampBox = await page.locator('.certificate-stamp').boundingBox();
const certBox = await page.locator('.certificate').boundingBox();
check('award stamp sits in the certificate top-right', Boolean(stampBox && certBox && stampBox.x > certBox.x + certBox.width * 0.55 && stampBox.y < certBox.y + certBox.height * 0.35), JSON.stringify({ stampBox, certBox }));
await btn('Claim My Reward').click();
await pause(1500);

// ---- Hand holding ----
await page.locator('.hand-line-moment').waitFor();
await pause(350);
await btn('Show all the words').click();
await pause(700);
await btn("There's Something More").click();
await pause(2800);
await shot('07-memory-settled');
const memoryCta = btn('See What I Made');
check('memory CTA is visible and fully faded in', await visible(memoryCta), JSON.stringify(await memoryCta.evaluate((el) => ({ opacity: getComputedStyle(el).opacity, box: el.getBoundingClientRect().toJSON() }))));
await memoryCta.click();
await pause(1900);
await shot('08-portrait-assembling');
await page.getByRole('button', { name: 'Skip the assembly' }).click();
await pause(500);
check('skip finishes the portrait assembly', (await page.locator('.mosaic-zoom-label').textContent()) === '1.0×');
check('portrait CTA appears after skip', await visible(btn("There's One More Thing")));
await shot('09-portrait-revealed');

// ---- Pinch zoom with real touch events through CDP ----
const client = await context.newCDPSession(page);
const canvasBox = await page.locator('.mosaic-canvas').boundingBox();
const cx = canvasBox.x + canvasBox.width / 2;
const cy = canvasBox.y + canvasBox.height * 0.42;
const touchPoint = (x, y, id) => ({ x: Math.round(x), y: Math.round(y), id, radiusX: 8, radiusY: 8, force: 1 });
await client.send('Input.dispatchTouchEvent', {
  type: 'touchStart',
  touchPoints: [touchPoint(cx - 22, cy, 1), touchPoint(cx + 22, cy, 2)],
});
for (let step = 1; step <= 8; step += 1) {
  const spread = 22 + step * 13;
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [touchPoint(cx - spread, cy - 4 * step, 1), touchPoint(cx + spread, cy + 4 * step, 2)],
  });
  await pause(28);
}
await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await pause(500);
const pinchLabel = await page.locator('.mosaic-zoom-label').textContent();
check('two-finger pinch zooms the live portrait', parseFloat(pinchLabel) > 1.5, pinchLabel);
await shot('10-portrait-pinched');
await page.getByRole('button', { name: 'Show full portrait' }).click();
await pause(400);
check('reset button returns to the full portrait', (await page.locator('.mosaic-zoom-label').textContent()) === '1.0×');

// ---- Sketch, gift, final ----
await btn("There's One More Thing").click();
await pause(2600);
await shot('11-sketch-settled');
await btn('One Last Surprise').click();
await pause(1400);
await btn('Open It').click();
await pause(1300);
await shot('12-gift-open');
const giftLayout = await page.evaluate(() => {
  const heading = document.querySelector('.gift-heading')?.getBoundingClientRect();
  const cta = document.querySelector('.gift-after .gift-footer .btn-primary')?.getBoundingClientRect();
  const scroller = document.querySelector('.gift-scroll');
  return { heading, cta, scrollTop: scroller?.scrollTop, scrollHeight: scroller?.scrollHeight, clientHeight: scroller?.clientHeight };
});
check('opened gift keeps heading below the header', Boolean(giftLayout.heading && giftLayout.heading.top >= 55), JSON.stringify(giftLayout));
check('opened gift CTA is reachable without hidden overlap', Boolean(giftLayout.cta && giftLayout.cta.bottom <= 646), JSON.stringify(giftLayout.cta));

await btn('One Final Message').click();
await pause(1400);
await page.evaluate(() => {
  const el = document.querySelector('.final-letter-scroll');
  if (el) el.scrollTop = el.scrollHeight;
});
await pause(450);
await btn('One Last Thing').click();
await pause(4700);
await shot('13-finale-wave');
const headerMusicLabel = await page.locator('.music-label').textContent();
check('music fades out at the finale', headerMusicLabel === 'Music off', headerMusicLabel);
check('finale offers Music On after fade', await visible(page.locator('.finale-controls .btn-secondary').filter({ hasText: 'Music On' })));
check('finale offers replay', await visible(btn('Repeat the Surprise')));

// Re-enable music inside the finale, then replay.
await page.locator('.finale-controls .btn-secondary').click();
await pause(1000);
check('final Music On control starts music again', (await page.locator('.music-label').textContent()) === 'Music on');
await btn('Repeat the Surprise').click();
await pause(1400);
check('replay returns to the welcome scene', await visible(page.locator('.welcome-kicker')));
check('music keeps playing on replay', (await page.locator('.music-label').textContent()) === 'Music on');
audioEvents = await page.evaluate(() => window.__audioEvents);
check('no audio play errors', !audioEvents.some((event) => event.type === 'play-error'), JSON.stringify(audioEvents.filter((event) => event.type === 'play-error')));

console.log('\nAUDIO EVENTS:', JSON.stringify(audioEvents.slice(0, 24)));
console.log('CONSOLE ISSUES:', JSON.stringify(issues));
const failed = checks.filter((item) => !item.pass);
console.log(`\nSUMMARY: ${checks.length - failed.length}/${checks.length} checks passed.`);
if (failed.length) console.log('FAILED:', JSON.stringify(failed, null, 2));
await browser.close();
process.exit(failed.length || issues.length ? 1 : 0);
