import sharp from 'sharp';
import { drafting, paragraph, sheet, text } from './draw.mjs';

const PROJECTS = [
  { file: 'travel-expenses', shot: 'travel-expenses-ai/docs/trip.png', title: 'Travel expenses', about: 'AI reads each receipt. Clear rules decide what gets paid, and a person signs off.', tools: 'React, Fastify, PostgreSQL, Claude', deep: '#0e3a2f', soft: '#b9d0c7' },
  { file: 'kpi-portal', shot: 'kpi-portal/docs/overview.png', title: 'KPI portal', about: 'Messy exports go in. Every figure that comes out leads back to its source.', tools: 'Python, FastAPI, pandas, ECharts', deep: '#142a52', soft: '#bccae6' },
  { file: 'field-timesheets', shot: 'field-timesheets/docs/sheet.png', crop: { left: 384, top: 84, width: 1656, height: 1190 }, title: 'Field timesheets', about: 'A crew’s hours survive a dead signal, and nobody’s correction gets overwritten.', tools: 'React, Dexie, Fastify, PostgreSQL', deep: '#4d2412', soft: '#e6c9b8' },
  { file: 'plano', shot: 'plano-design-system/docs/gallery.png', title: 'Plano', about: 'The design system behind the demos: five themes, two languages, light and dark.', tools: 'React, Tailwind CSS', deep: '#14181c', soft: '#c5cdd2' },
];

/** The screenshots are 1440 wide and their first 256 are the app's menu, which would blend into the strip. Other sizes bring their own `crop`. */
const CROP = { left: 256, top: 0, width: 1440 - 256, height: 900 };

/** WebP and not SVG, because each strip carries a real screenshot. Drawn at twice its size. */
async function strip({ shot, crop = CROP, title, about, tools, deep, soft }, narrow) {
  const [width, height] = narrow ? [400, 396] : [846, 264];
  const photo = narrow ? { x: 24, y: 192 } : { x: 400, y: 36 };
  const x = narrow ? 24 : 32;
  const copy = paragraph(about, { x, y: 96, size: 16, leading: 24, width: narrow ? 340 : 320, fill: '#fff' });
  const svg = sheet({
    width, height, title,
    body: `<rect width="${width}" height="${height}" fill="${deep}"/>${drafting(width, height, [])}${text(title, { x, y: 58, size: 26, voice: 'wide', fill: '#fff' })}${copy.svg}${text(tools, { x, y: narrow ? 96 + copy.lines * 24 + 8 : height - 34, size: 14, fill: soft })}`,
  });
  const at = (value) => Math.round(value * 2);
  const [w, h] = [at(width - photo.x), at(height - photo.y)];
  const rounded = Buffer.from(`<svg width="${w}" height="${h}"><path d="M0 ${h}V20A20 20 0 0 1 20 0H${w}V${h}Z"/></svg>`);
  const picture = await sharp(new URL(`../../${shot}`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')).extract(crop).resize({ width: w }).extract({ left: 0, top: 0, width: w, height: h }).ensureAlpha().composite([{ input: rounded, blend: 'dest-in' }]).png().toBuffer();
  const frame = Buffer.from(`<svg width="${w}" height="${h}"><path d="M1 ${h}V20A19 19 0 0 1 20 1H${w}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/></svg>`);
  const mask = Buffer.from(`<svg width="${at(width)}" height="${at(height)}"><rect width="100%" height="100%" rx="32"/></svg>`);
  const edge = Buffer.from(`<svg width="${at(width)}" height="${at(height)}"><rect x="1" y="1" width="${at(width) - 2}" height="${at(height) - 2}" rx="31" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2"/></svg>`);
  return sharp(Buffer.from(svg), { density: 144 }).resize(at(width), at(height)).composite([{ input: picture, left: at(photo.x), top: at(photo.y) }, { input: frame, left: at(photo.x), top: at(photo.y) }, { input: edge }, { input: mask, blend: 'dest-in' }]).webp({ quality: 88 }).toBuffer();
}

export async function projects() {
  const all = PROJECTS.flatMap((project) => [false, true].map(async (narrow) => [`${project.file}${narrow ? '-narrow' : ''}.webp`, await strip(project, narrow)]));
  return Object.fromEntries(await Promise.all(all));
}
