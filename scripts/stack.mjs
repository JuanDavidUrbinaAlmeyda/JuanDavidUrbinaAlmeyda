import { readFileSync } from 'node:fs';
import * as brands from 'simple-icons';
import { measure, MODES, sheet, text } from './draw.mjs';

export const STACK = [
  ['Front end', [['React', 'siReact'], ['TypeScript', 'siTypescript'], ['Tailwind CSS', 'siTailwindcss'], ['Next.js', 'siNextdotjs'], ['Three.js', 'siThreedotjs']]],
  ['Back end', [['Node.js', 'siNodedotjs'], ['Fastify', 'siFastify'], ['Python', 'siPython'], ['FastAPI', 'siFastapi'], ['Drizzle ORM', 'siDrizzle']]],
  ['Data', [['PostgreSQL', 'siPostgresql'], ['SQLite', 'siSqlite'], ['Neon', 'siNeon'], ['pandas', 'siPandas'], ['Apache ECharts', 'siApacheecharts']]],
  ['AI and automation', [['Claude API', 'siClaude'], ['Claude Agent SDK', 'siAnthropic'], ['Power Automate', 'workflow'], ['GitHub Actions', 'siGithubactions'], ['Electron', 'siElectron']]],
];

export function lucide(name) {
  const source = readFileSync(new URL(`../node_modules/lucide-static/icons/${name}.svg`, import.meta.url), 'utf8');
  return source.replace(/[\s\S]*?<svg[\s\S]*?>/, '').replace('</svg>', '').replace(/\s+/g, ' ').trim();
}

export function icon(name, x, y, size, color) {
  const place = `transform="translate(${x} ${y}) scale(${size / 24})"`;
  if (!name.startsWith('si')) return `<g ${place} stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucide(name)}</g>`;
  if (!brands[name]) throw new Error(`simple-icons has no ${name}`);
  return `<path ${place} fill="${color}" d="${brands[name].path}"/>`;
}

function stack(mode, narrow) {
  const c = MODES[mode];
  const [width, column, columns] = narrow ? [400, 200, 2] : [846, 211.5, 4];
  const block = 238;
  const height = block * (STACK.length / columns);
  const body = STACK.map(([heading, items], i) => {
    const left = (i % columns) * column + (narrow ? 20 : 24);
    const top = Math.floor(i / columns) * block;
    return text(heading, { x: left, y: top + 40, size: narrow ? 15.5 : 16, voice: 'wide', fill: c.ink }) + items.map(([label, name], k) => icon(name, left, top + 62 + k * 32, 18, c.accent) + text(label, { x: left + 28, y: top + 76 + k * 32, size: 15, fill: c.ink })).join('');
  }).join('');
  let rules = '';
  for (let i = 1; i < columns; i++) rules += `M${i * column} 0V${height}`;
  for (let y = block; y < height; y += block) rules += `M0 ${y}H${width}`;
  return sheet({
    width, height,
    title: STACK.map(([heading, items]) => `${heading}: ${items.map(([label]) => label).join(', ')}.`).join(' '),
    body: `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="15.5" fill="${c.surface}" stroke="${c.line}"/><path d="${rules}" stroke="${c.line}"/>${body}`,
  });
}

function link(mode, label, name) {
  const c = MODES[mode];
  const width = Math.ceil(measure(label, 'strong', 14.5) + 58);
  return sheet({ width, height: 44, title: label, body: `<rect x=".5" y=".5" width="${width - 1}" height="43" rx="7.5" fill="${c.surface}" stroke="${c.strong}"/>${icon(name, 16, 13, 18, c.accent)}${text(label, { x: 42, y: 27, size: 14.5, voice: 'strong', fill: c.ink })}` });
}

export const panels = {};
for (const mode of ['light', 'dark']) {
  panels[`stack-${mode}.svg`] = stack(mode, false);
  panels[`stack-narrow-${mode}.svg`] = stack(mode, true);
  panels[`link-linkedin-${mode}.svg`] = link(mode, 'LinkedIn', 'arrow-up-right');
  panels[`link-gmail-${mode}.svg`] = link(mode, 'juanchitourbinaalmeyda@gmail.com', 'mail');
  panels[`link-unab-${mode}.svg`] = link(mode, 'jurbina148@unab.edu.co', 'mail');
}
