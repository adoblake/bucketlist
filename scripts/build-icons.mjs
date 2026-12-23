// Builds the app icons from the pin artwork in public/icons/bucketlist.svg:
// a dark pin with an orange ball on an orange square.
//   public/icons/app-icon.svg              the full-bleed source (phones round the corners themselves)
//   public/icons/favicon.svg               the browser-tab icon, with rounded corners
//   public/icons/icon-180/192/512.png      home screen and app library icons
//   public/icons/icon-maskable-192/512.png Android icons, with the pin inside the safe zone that masks keep
// Run: node scripts/build-icons.mjs   (set BROWSER_EXECUTABLE to use a local Chromium)
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const ORANGE = '#f15a29', DARK = '#231f20';
const icons = new URL('../public/icons/', import.meta.url);
const mark = await readFile(new URL('bucketlist.svg', icons), 'utf8');
const viewBox = /viewBox="([^"]+)"/.exec(mark)[1];
const inner = mark.slice(mark.indexOf('>') + 1, mark.lastIndexOf('</svg>'))
  // The pin becomes solid dark and the ball shows orange between its dark lines.
  .replace(`fill="${ORANGE}" stroke="${DARK}"`, `fill="${DARK}" stroke="${DARK}"`)
  .replace(/<circle /, `<circle fill="${ORANGE}" `);
if (!inner.includes(`fill="${DARK}" stroke="${DARK}"`) || !inner.includes(`<circle fill="${ORANGE}"`)) throw Error('bucketlist.svg no longer has the expected pin artwork');

// pinHeight is the share of the icon the pin's height takes up: 0.817 matches the design.
function icon({size = 512, pinHeight = 0.817, radius = 0} = {}) {
  const [, , vbWidth, vbHeight] = viewBox.split(/\s+/).map(Number);
  const height = size * pinHeight * vbHeight / (vbHeight - 10), width = height * vbWidth / vbHeight;
  const round = n => Math.round(n * 100) / 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">`
    + `<rect width="${size}" height="${size}"${radius ? ` rx="${round(size * radius)}"` : ''} fill="${ORANGE}"/>`
    + `<svg x="${round((size - width) / 2)}" y="${round((size - height) / 2)}" width="${round(width)}" height="${round(height)}" viewBox="${viewBox}">${inner}</svg></svg>`;
}

const appIcon = icon(), favicon = icon({radius: 0.1}), maskable = icon({pinHeight: 0.66});
await writeFile(new URL('app-icon.svg', icons), appIcon + '\n');
await writeFile(new URL('favicon.svg', icons), favicon + '\n');

const browser = await chromium.launch({...(process.env.BROWSER_EXECUTABLE ? {executablePath: process.env.BROWSER_EXECUTABLE} : {}), args: ['--no-sandbox']});
try {
  const page = await browser.newPage();
  for (const [name, svg, size] of [['icon-180.png', appIcon, 180], ['icon-192.png', appIcon, 192], ['icon-512.png', appIcon, 512], ['icon-maskable-192.png', maskable, 192], ['icon-maskable-512.png', maskable, 512]]) {
    await page.setViewportSize({width: size, height: size});
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await writeFile(new URL(name, icons), await page.screenshot({omitBackground: false}));
  }
} finally { await browser.close(); }
console.log('Built app-icon.svg, favicon.svg and the PNG icons in public/icons/.');
