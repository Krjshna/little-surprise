# A Little Surprise for Shanika 💗

An eight-scene mobile surprise with four short missions, a word portrait and a final letter.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

- Local: `http://localhost:5173/`
- Phone on the same Wi-Fi: open the **Network** URL printed by `npm run dev` (for example `http://10.137.38.110:5173/`). The address can change when you reconnect to Wi-Fi.
- If the phone cannot connect, allow Node.js on **Private networks** in the Windows Firewall prompt, and make sure the phone and computer use the same Wi-Fi network. Guest Wi-Fi networks often block device-to-device connections.
- Some security tools and agent sandboxes force every Node listener onto `127.0.0.1`, even when the server prints a Network URL. If `netstat -ano` shows `127.0.0.1:5173` instead of `0.0.0.0:5173`, run `npm run dev` from a normal PowerShell or Terminal window outside that tool.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 5173 with network access. |
| `npm run build` | Type-check and build the production site into `dist/`. |
| `npm run preview` | Serve the production build on port 4173 with network access. |
| `npm run typecheck` | Run the TypeScript check only. |

## Phone test checklist (Wi-Fi)

Run these steps in a normal terminal, not inside an agent sandbox.

1. Run `npm run dev`. Wait for the **Network** URL, for example `http://10.137.38.110:5173/`.
2. In a second terminal, run `netstat -ano | findstr :5173`. It must show `0.0.0.0:5173`, not `127.0.0.1:5173`.
3. Put the phone on the same Wi-Fi. Open the Network URL in Chrome or Safari.
4. If it does not load: allow Node.js on **Private networks** in the Windows firewall, turn off any VPN, and check that the Wi-Fi is not a guest network.
5. On the phone, check: the envelope opens, the letter button works, all four answers work, the portrait assembles and zooms with a pinch, the pages do not scroll sideways, and the music pill plays sound.
6. Turn the phone to landscape and back. The layout must still fit.
7. Tap the gift, read the final letter, replay once, and check that the music toggle works.

If the phone still cannot connect, run `npm run build` and `npm run preview` and open `http://<network-ip>:4173/` instead. The preview uses the same network access.

## Privacy before you share

This site contains a personal photo, a personal sketch, and personal messages. Read this before you publish it:

- The front camera runs locally. Holding a smile for about a second takes a single mirrored JPEG. Skipping or declining sends nothing. The result screen offers sharing only with a private invitation and a configured endpoint. The separate answer button shares only option D.
- Approved photos stay in memory during delivery. Failed deliveries can be retried for up to 15 minutes. Closing the page can interrupt a transfer. A confirmed delivery makes a deletion request available at the end.
- **A public website is public.** If you deploy to GitHub Pages on a free account, the site is reachable by anyone with the link, even if the repository is private. The photos and messages can be downloaded. Search engines are asked not to index the site with a `noindex` tag, but that tag is not access control.
- **A secret link is not private.** Only share it with people you trust.
- **Get Shanika's okay first.** These are her photo and her words.
- If you want access control, use a host that supports private pages or password protection instead of public GitHub Pages.

## What to edit

| What | Where |
| --- | --- |
| Names, letter, missions, hand-holding lines, memory, portrait text, gift text, final letter | `src/config/story.ts` |
| Soundtrack, scene volumes and effects | `src/config/music.ts` |
| Words inside the portrait, featured notes, mosaic layout settings | `src/config/mosaicWords.ts` |
| Portrait photo | Replace `public/assets/images/shanika-photo.webp` with another portrait (portrait crop, WebP recommended). |
| Eye sketch | Replace `public/assets/images/eye-sketch.webp`. |
| Page title and description tags | `index.html` |

The hand-holding meaning and the exact saree sentence are intentionally kept as written.

## Optional private delivery

Keep the Drive folder named in `backend/Code.gs` owner-only. Deploy that file as a Google Apps Script web app executing as the owner with access set to Anyone. Set the public /exec URL as the GitHub Actions repository variable `VITE_SMILE_ENDPOINT` and redeploy. For local testing use an ignored `.env.local`.

Run `invite` in the private editor to email yourself a seven-day invitation. Each invitation replaces the previous one and allows one photo, one answer notification and a deletion request. Forward the link privately. Set the script property `disabled` to `true` to stop submissions. The public site works without an invitation. Never commit invite links or credentials.

## Soundtrack

The supplied MP3 plays continuously after opening the envelope. The top controls pause or mute playback. Each scene changes the gain, and the finale fades it out.

## Word-mosaic portrait

The portrait is drawn live on a canvas from words. It is not a filtered photo. The photo's colours choose each word's colour, and the featured notes sit on calm parts of the image. The words stay sharp at every zoom level.

- Controls: `+`, `−`, Reset, double-tap, pinch, drag, mouse wheel, and keyboard `+`, `-`, `0`.
- The assembly takes about 5 seconds. There is a **Skip the assembly** button.
- Edit words in `mosaicTokens` and the larger notes in `featuredPhrases` in `src/config/mosaicWords.ts`.
- The featured notes stay inside the portrait and stay readable when zoomed.

## Testing

Run `npm run typecheck` and `npm run build`. For the camera test set `FAKE_VIDEO` to a local Y4M smiling test clip and run `node tests/smile-camera.mjs`. Use `BASE_URL` to select the deployed site. Run `node tests/sharing.mjs` only against a local build configured with the documented test URL.

To run the browser checks with the dev server running:

```bash
W=390 H=844 LABEL=390x844 node tests/walkthrough.mjs
node tests/edge-check.mjs
node tests/reduced-motion.mjs
```

On Windows, set `CHROME_PATH` if Chrome is not at `C:/Program Files/Google/Chrome/Application/chrome.exe`. Set `BASE_URL` to test another server, for example `BASE_URL=http://127.0.0.1:4173/`.

## Deploy to GitHub Pages

A ready workflow is in `.github/workflows/deploy.yml`. The build uses relative asset paths (`base: './'`), so it works at a project URL such as `https://<user>.github.io/<repo>/`.

1. In the repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Push to `main`, or run the workflow from the **Actions** tab. The workflow runs `npm ci` and `npm run build`, then publishes `dist/`.
3. Open the URL shown in the workflow's deploy step and check it on a phone.
4. To update the site, edit, commit, and push to `main`; the site redeploys.

If you later want a private link instead, host `dist/` on a service with access control. The build output is a static folder.

## Assets and licences

| Asset | Source | Licence / note |
| --- | --- | --- |
| `public/assets/images/shanika-photo.webp` | Supplied by Krishna | Personal photo. Get consent before publishing. |
| `public/assets/images/eye-sketch.webp` | Supplied by Krishna | Personal sketch. Get consent before publishing. |
| `public/assets/audio/song.mp3` | Supplied audio file | Background soundtrack. |
| `public/assets/audio/open-whoosh.mp3`, `pop.mp3`, `sparkle.mp3`, `gift-pop.mp3` | Generated for this project | Original sound effects. |
| Fonts: Caveat, Nunito, Quicksand (in `src/assets/fonts/`) | Self-hosted | SIL Open Font License 1.1. |
| Teddy bears, envelope, gift box, paper crafts, icons | Original SVG / CSS in `src/` | Made for this project. Icons from Lucide (ISC licence). |

## Project layout

```text
src/config/       story, music, and mosaic word configuration
src/components/   envelope, letter, bears, gift, mosaic canvas, music controls
src/scenes/       the eight story scenes
src/hooks/        audio engine, reduced-motion detection, mosaic loader
src/utils/        image colour sampling and row packing for the portrait
src/styles/       design system and scene styles
src/assets/fonts/ self-hosted web fonts
public/assets/    images and audio used by the site
tests/            optional Playwright checks (screenshots are git-ignored)
.github/workflows/deploy.yml  GitHub Pages deployment
```
