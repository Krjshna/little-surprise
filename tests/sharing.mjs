// Set VITE_SMILE_ENDPOINT=https://script.google.com/macros/s/local-test/exec
// in .env.local and FAKE_VIDEO to a smiling Y4M fixture. All POSTs are intercepted.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
assert.equal(new URL(base).hostname, '127.0.0.1');
assert(process.env.FAKE_VIDEO);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    '--use-file-for-fake-video-capture=' + process.env.FAKE_VIDEO],
});
try {
  for (const decision of ['decline', 'send']) {
    const page = await browser.newPage({
      reducedMotion: 'reduce', isMobile: true, hasTouch: true, permissions: ['camera'],
      viewport: { width: 360, height: 640 },
    });
    page.setDefaultTimeout(20000);
    const requests = [];
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const request = route.request();
      if (request.method() !== 'POST') return route.continue();
      assert.equal(request.url(), 'https://script.google.com/macros/s/local-test/exec');
      const { kind, id, jpeg, answer } = JSON.parse(request.postData());
      requests.push({ kind, id, jpeg, answer });
      if (kind === 'photo' && requests.length === 1) {
        await pending;
        return route.fulfill({ status: 200, body: 'not a receipt', headers: { 'access-control-allow-origin': '*' } });
      }
      return route.fulfill({ json: { ok: true, id, kind }, headers: { 'access-control-allow-origin': '*' } });
    });
    const click = text => page.locator('button').filter({ hasText: text }).first().click();
    await page.goto(base + '#invite=' + randomBytes(32).toString('hex'));
    for (const step of ['Open Your Surprise', "Let's See What You Made", 'Accept Mission', 'Open Camera']) {
      await click(step);
    }
    await page.locator('.snapshot').waitFor({ timeout: 60000 });
    assert.equal(requests.length, 0);
    assert.equal(new URL(page.url()).hash, '');
    if (decision === 'decline') {
      await click('No, keep it mine');
      await click('Annoying Krishna');
      await click('Next Mission');
      await page.locator('.runner').waitFor();
      assert.equal(requests.length, 0);
      await page.close();
      continue;
    }
    await click('Yes, send my smile');
    await click('Annoying Krishna');
    assert.equal(requests.length, 1);
    assert.match(requests[0].jpeg, /^\/9j\//);
    await page.getByRole('checkbox', { name: /Email this answer to Krishna/ }).check();
    assert.equal(requests.length, 1);
    await click('Next Mission');
    await page.locator('.runner').waitFor();
    assert.deepEqual(requests.map(r => r.kind), ['photo', 'answer']);
    assert.equal(requests[1].answer, 'd');
    release();
    for (const step of ['Skip this game', 'Get My Prescription', 'See My Award', 'Claim My Reward',
      "There's Something More", 'See What I Made', "There's One More Thing", 'One Last Surprise',
      'Open It', 'One Final Message', 'One Last Thing', 'Try Again']) await click(step);
    await page.getByText('Ask Krishna to delete my shared photo').waitFor();
    assert.deepEqual(requests[2], requests[0]);
    await click('Repeat the Surprise');
    await page.locator('.welcome-kicker').waitFor();
    assert.equal(requests.length, 3);
    await page.close();
  }
  console.log('Consent, decline, background transfer, answer, unconfirmed delivery, retry and replay passed.');
} finally {
  await browser.close();
}
