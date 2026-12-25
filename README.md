# A Little Surprise for Shanika 💗

A small, mobile-first surprise website made by Krishna for Shanika. It has eight short scenes: an opening envelope, a letter, three playful "secret missions", a hand-holding moment, a memory, a word-mosaic portrait built from her photo, an eye-sketch reveal, a gift box, and one sincere final message. It takes about two to three minutes.

There is no proposal button, no yes/no question, no countdown, and no reply request. The smile mini-mission uses the camera inside the browser only to rate a smile from 70 to 100; the picture is not recorded or sent anywhere. The site does not use a microphone, analytics, or any personal-data collection. It works fully without music.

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
5. On the phone, check: the envelope opens, the letter button works, both quiz answers work, the portrait assembles and zooms with a pinch, the pages do not scroll sideways, and the music pill plays sound.
6. Turn the phone to landscape and back. The layout must still fit.
7. Tap the gift, read the final letter, replay once, and check that the music toggle works.

If the phone still cannot connect, run `npm run build` and `npm run preview` and open `http://<network-ip>:4173/` instead. The preview uses the same network access.

## Privacy before you share

This site contains a personal photo, a personal sketch, and personal messages. Read this before you publish it:

- **Nothing is uploaded by the site itself.** Everything runs in the browser, and the site makes no network requests to outside services. Fonts and audio are stored in the project. The camera is used only for the smile mini-mission, in the browser, and is turned off when that mission ends.
- **A public website is public.** If you deploy to GitHub Pages on a free account, the site is reachable by anyone with the link, even if the repository is private. The photos and messages can be downloaded. Search engines are asked not to index the site with a `noindex` tag, but that tag is not access control.
- **A secret link is not private.** Only share it with people you trust.
- **Get Shanika's okay first.** These are her photo and her words.
- If you want access control, use a host that supports private pages or password protection instead of public GitHub Pages.

## What to edit

| What | Where |
| --- | --- |
| Names, letter, missions, hand-holding lines, memory, portrait text, gift text, final letter | `src/config/story.ts` |
| Song choice, placeholder, cue points, sound effects | `src/config/music.ts` |
| Words inside the portrait, featured notes, mosaic layout settings | `src/config/mosaicWords.ts` |
| Portrait photo | Replace `public/assets/images/shanika-photo.webp` with another portrait (portrait crop, WebP recommended). |
| Eye sketch | Replace `public/assets/images/eye-sketch.webp`. |
| Page title and description tags | `index.html` |

The hand-holding meaning and the exact saree sentence are intentionally kept as written.

## Music: placeholder and how to use the real song

The intended song is **"Until I Found You" by Stephen Sanchez**. A licensed recording is **not** included, because it needs a licence. The site ships with an original 90-second instrumental placeholder made for this project. The site works with music off, and a missing or broken audio file never breaks the story.

To use a licensed copy:

1. Put the licensed audio file at `public/assets/audio/until-i-found-you.mp3`.
2. In `src/config/music.ts`, set `usingPlaceholder: false`.
3. Set your own song's section start times and volumes in `cuePoints`. The current cue points (0, 2, 8, 21, 28, 45, 57, 60, 62 seconds) were written for the 90-second placeholder. **Do not reuse them for the real song.** Listen to the track and choose a start time for each scene: welcome, letter, missions, hand-holding, memory, portrait, sketch, gift, and final. The finale fades the music out over `finale.fadeMs` (3 seconds).
4. Use the top-right music pill to play/pause and mute. SFX play only when music is on and not muted.
5. Test in the browser. If you cannot obtain a licence, keep the placeholder.

The four short sound effects (`open-whoosh.mp3`, `pop.mp3`, `sparkle.mp3`, `gift-pop.mp3`) and the placeholder instrumental were generated for this project. They are free to use with the project.

## Word-mosaic portrait

The portrait is drawn live on a canvas from words. It is not a filtered photo. The photo's colours choose each word's colour, and the featured notes sit on calm parts of the image. The words stay sharp at every zoom level.

- Controls: `+`, `−`, Reset, double-tap, pinch, drag, mouse wheel, and keyboard `+`, `-`, `0`.
- The assembly takes about 5 seconds. There is a **Skip the assembly** button.
- Edit words in `mosaicTokens` and the larger notes in `featuredPhrases` in `src/config/mosaicWords.ts`.
- The featured notes stay inside the portrait and stay readable when zoomed.

## Checks already run

These checks used the installed Google Chrome in headless mode with phone emulation. They are automated scripts in `tests/`, not part of the website.

- `npm run build` passes.
- Full walkthrough at 360×640, 375×667, 390×844, 412×915, and 430×932: no console errors, no horizontal scroll, and replay returns to the first scene.
- Interactions: tapping the envelope, music play/pause/mute, sound effects, all four quiz answers, smile retry, certificate layout, skip assembly, button/double-tap/keyboard/pinch/wheel zoom, gift open, music fade at the finale, and replay.
- Reduced-motion mode: 17/17 checks pass; portrait appears without the assembly animation and the CTA is available immediately.
- Production build served from `dist/`.

**Not checked:** a real phone, iPhone Safari, Firefox, Samsung Internet, screen readers, and slow mobile networks. In the build session, every local Node listener was forced onto `127.0.0.1`, so the phone-on-Wi-Fi URL could not be opened or verified. Please test that URL on the actual phone before sharing.

To rerun the browser checks with the dev server running:

```bash
W=390 H=844 LABEL=390x844 node tests/walkthrough.mjs
node tests/edge-check.mjs
node tests/reduced-motion.mjs
```

On Windows, set `CHROME_PATH` if Chrome is not at `C:/Program Files/Google/Chrome/Application/chrome.exe`. Set `BASE_URL` to test another server, for example `BASE_URL=http://127.0.0.1:4173/`.

## Deploy to GitHub Pages

A ready workflow is in `.github/workflows/deploy.yml`. The build uses relative asset paths (`base: './'`), so it works at a project URL such as `https://<user>.github.io/<repo>/`.

1. Create a GitHub repository. **Choose visibility carefully:** a public site is readable by anyone with the link, and Pages on private repositories needs a paid GitHub plan.
2. This folder is already a Git repository on branch `main`, with no commits and no remote yet. If Git has no identity on this computer, set it once with `git config user.name "Your Name"` and `git config user.email "you@example.com"`. Then commit locally, connect the remote, and push `main`. Do not push unless you and Shanika are comfortable with the files in `public/assets/images/` and `README.md` being on GitHub.
3. In the repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. Push to `main`, or run the workflow from the **Actions** tab. The workflow runs `npm ci` and `npm run build`, then publishes `dist/`.
5. Open the URL shown in the workflow's deploy step and check it on a phone.
6. To update the site, edit, commit, and push to `main`; the site redeploys.

If you later want a private link instead, host `dist/` on a service with access control. The build output is a static folder.

## Assets and licences

| Asset | Source | Licence / note |
| --- | --- | --- |
| `public/assets/images/shanika-photo.webp` | Supplied by Krishna | Personal photo. Get consent before publishing. |
| `public/assets/images/eye-sketch.webp` | Supplied by Krishna | Personal sketch. Get consent before publishing. |
| `public/assets/audio/placeholder-instrumental.mp3` | Generated for this project | Original placeholder; no third-party recording. |
| `public/assets/audio/open-whoosh.mp3`, `pop.mp3`, `sparkle.mp3`, `gift-pop.mp3` | Generated for this project | Original sound effects. |
| Fonts: Caveat, Nunito, Quicksand (in `src/assets/fonts/`) | Self-hosted | SIL Open Font License 1.1. |
| Teddy bears, envelope, gift box, paper crafts, icons | Original SVG / CSS in `src/` | Made for this project. Icons from Lucide (ISC licence). |
| "Until I Found You" by Stephen Sanchez | Not included | Needs a licence. Do not add an unlicensed recording. |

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
