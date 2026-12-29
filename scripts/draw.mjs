/** Text as outlines: GitHub shows SVGs as images, and an image can't load a font. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import wawoff from 'wawoff2';

const file = (path) => fileURLToPath(new URL(`../node_modules/@fontsource-variable/${path}`, import.meta.url));
const open = async (path) => fontkit.create(Buffer.from(await wawoff.decompress(readFileSync(file(path)))));

const sans = await open('mona-sans/files/mona-sans-latin-wdth-normal.woff2');
const mono = await open('sometype-mono/files/sometype-mono-latin-wght-normal.woff2');

/** The four voices of Plano. `track` is letter spacing in em. */
const VOICES = {
  text: { font: sans.getVariation({ wght: 420, wdth: 100 }), track: 0 },
  strong: { font: sans.getVariation({ wght: 600, wdth: 100 }), track: 0 },
  wide: { font: sans.getVariation({ wght: 700, wdth: 125 }), track: -0.02 },
  mono: { font: mono.getVariation({ wght: 450 }), track: 0 },
};

const n = (value) => String(Math.round(value * 100) / 100);
const CODES = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' };

function layout(string, voice, size) {
  const { font, track } = VOICES[voice];
  const scale = size / font.unitsPerEm;
  let x = 0;
  let d = '';
  const run = font.layout(string);
  run.glyphs.forEach((glyph, i) => {
    if (glyph.id === 0) throw new Error(`The font has no glyph for something in "${string}"`);
    const at = run.positions[i];
    for (const { command, args } of glyph.path.commands) {
      d += CODES[command] + args.map((value, k) => n(k % 2 ? -value * scale : x + (value + at.xOffset) * scale)).join(' ');
    }
    x += at.xAdvance * scale + track * size;
  });
  return { d, width: x - track * size };
}

export const measure = (string, voice, size) => layout(string, voice, size).width;

/** One line of text with its baseline at y. */
export function text(string, { x, y, size = 15, voice = 'text', fill, align = 'start' }) {
  const { d, width } = layout(string, voice, size);
  const left = align === 'end' ? x - width : align === 'middle' ? x - width / 2 : x;
  return `<path transform="translate(${n(left)} ${n(y)})" fill="${fill}" d="${d}"/>`;
}

/** Breaks a sentence into lines that fit, then draws them. */
export function paragraph(string, { width, leading, ...look }) {
  const lines = [''];
  for (const word of string.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (measure(longer, look.voice ?? 'text', look.size) <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return { lines: lines.length, svg: lines.map((line, i) => text(line, { ...look, y: look.y + i * leading })).join('') };
}

const escape = (string) => string.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function sheet({ width, height, title, style = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img"><title>${escape(title)}</title>${style && `<style>${style}</style>`}${body}</svg>\n`;
}

/** The drafting grid and the lettered axes that sit behind every Plano title. */
export function drafting(width, height, axes) {
  let grid = '';
  for (let x = 40.5; x < width; x += 40) grid += `M${x} 0V${height}`;
  for (let y = 40.5; y < height; y += 40) grid += `M0 ${y}H${width}`;
  const lines = axes
    .map((x, i) => `<path d="M${x} 47V${height}" stroke-dasharray="14 5 3 5"/><circle cx="${x}" cy="30" r="15"/>${text('ABCDE'[i], { x, y: 34.5, size: 13, voice: 'mono', fill: '#fff', align: 'middle' }).replace('<path', '<path stroke="none"')}`)
    .join('');
  return `<path d="${grid}" stroke="#fff" stroke-opacity=".055"/><g stroke="#fff" opacity=".15">${lines}</g>`;
}

/** Values copied from Plano 1.1.0. */
export const MODES = {
  light: { ink: '#15191d', soft: '#525c65', surface: '#ffffff', line: '#d8dee2', strong: '#7f8a94', accent: '#2b3a47' },
  dark: { ink: '#edf0f2', soft: '#a9b3bb', surface: '#1a1f23', line: '#333b42', strong: '#7d8892', accent: '#b4c5d3' },
};
export const DEEP = { fill: '#14181c', edge: '#333b42', on: '#ffffff', soft: '#c5cdd2', line: '#ffffff33', spark: '#8fd3f2' };
