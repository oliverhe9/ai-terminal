// Draws the store artwork: the icons, the small promo tile and the marquee, in the product's look
// (amber and near-black, square, no gradients). Screenshots come from the browser tests.
//   node scripts/build-listing.mjs        writes icons/icon{16,48,128}.png and store/listing/*.png
// Uses the installed Chrome through puppeteer-core, a development dependency. Nothing is fetched.
import { mkdirSync } from 'node:fs';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../', import.meta.url);
const AMBER = '#f5a524';
const INK = '#0e1012';
const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));

/** Three rising bars: [x, top] for each, with a shared width and bottom. */
const bars = (list, width, bottom, color = INK) => list.map(([x, top]) => `<div style="position:absolute;left:${x}px;top:${top}px;width:${width}px;height:${bottom - top}px;background:${color}"></div>`).join('');
const box = (x, y, w, h, color) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${color}"></div>`;
const text = (x, baseline, size, color, words, weight = 700) => `<div style="position:absolute;left:${x}px;top:${baseline - size * 0.8}px;font:${weight} ${size}px/1 'Cascadia Mono',Consolas,monospace;color:${color};white-space:nowrap;letter-spacing:.02em">${words}</div>`;

const ART = {
  // Icons: amber square with near-black bars. At 128 the art is 96x96 with 16 px of transparent room.
  'icons/icon16.png': [16, 16, box(0, 0, 16, 16, AMBER) + bars([[3, 9], [7, 6], [11, 3]], 2, 13)],
  'icons/icon48.png': [48, 48, box(0, 0, 48, 48, AMBER) + bars([[9, 27], [21, 18], [33, 9]], 6, 39)],
  'icons/icon128.png': [128, 128, box(16, 16, 96, 96, AMBER) + bars([[34, 70], [58, 52], [82, 34]], 12, 94)],
  'store/listing/tile-440x280.png': [440, 280, box(0, 0, 440, 280, INK) + box(0, 0, 160, 280, AMBER) + bars([[28, 158], [68, 104], [108, 50]], 24, 230)
    + text(184, 132, 48, AMBER, 'AI') + text(184, 188, 48, AMBER, 'TERMINAL')],
  'store/listing/marquee-1400x560.png': [1400, 560, box(0, 0, 1400, 560, INK) + box(0, 0, 420, 560, AMBER) + bars([[60, 316], [180, 208], [300, 100]], 60, 460)
    + text(500, 282, 112, AMBER, 'AI TERMINAL') + text(500, 362, 38, '#e6e8ea', 'The AI industry in every new tab', 400)],
};

mkdirSync(new URL('store/listing/', ROOT), { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, pipe: true, args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'] });
const page = await browser.newPage();
for (const [file, [width, height, body]] of Object.entries(ART)) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><body style="margin:0;width:${width}px;height:${height}px;position:relative;overflow:hidden;background:transparent">${body}</body></html>`);
  // Only the 128 px icon may be transparent; the store rejects transparent promo images.
  await page.screenshot({ path: new URL(file, ROOT).pathname.replace(/^\/([a-z]:)/i, '$1').replaceAll('%20', ' '), omitBackground: file === 'icons/icon128.png' });
  console.log(file);
}
await browser.close();
