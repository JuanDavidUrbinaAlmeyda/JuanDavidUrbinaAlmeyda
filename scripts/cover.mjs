import { DEEP, drafting, sheet, text } from './draw.mjs';

const W = 176;
const H = 120;

/** What each sheet of the set looks like from above, in a few lines. */
const SET = [
  {
    code: 'TE-01', built: true, fill: '#11654e',
    plan: '<path d="M14 16H98M14 40H98M14 64H98M14 88H70"/><path d="M116 14H162V88L154 82L146 88L139 82L131 88L124 82L116 88Z" fill="#ffe14d" stroke="none"/><path d="M124 28H154M124 40H154M124 56H142" stroke="#15191d"/>',
  },
  {
    code: 'KP-02', built: true, fill: '#2450ab',
    plan: '<path d="M16 104V72H30V104M40 104V54H54V104M64 104V62H78V104M88 104V34H102V104" fill="#fff" fill-opacity=".9" stroke="none"/><circle cx="138" cy="40" r="18" stroke-opacity=".35" stroke-width="7"/><path d="M138 22A18 18 0 1 1 120 40" stroke="#ff9a6b" stroke-width="7"/><path d="M118 82H162M118 96H148"/>',
  },
  {
    code: 'FT-03', built: true, fill: '#8f4a08',
    plan: '<path d="M14 14V106M57 14V106M100 14V106M143 14V106" stroke-opacity=".35" stroke-width="1.5"/><path d="M26 18H132V34H26ZM26 41H90V57H26ZM38 64H132V80H38Z" fill="#fff" fill-opacity=".9" stroke="none"/><path d="M26 87H150V103H26Z" fill="#ffc266" stroke="none"/><path d="M91 41H142V57H91Z" stroke-dasharray="5 4"/>',
  },
  { code: 'VA-04', line: '#f795af', plan: '<circle cx="88" cy="60" r="42"/><path d="M64 52V68M76 42V78M88 32V88M100 42V78M112 52V68"/>' },
  { code: 'PF-05', line: '#b4c5d3', plan: '<path d="M14 16H162V62H14ZM14 76H56V104H14ZM67 76H109V104H67ZM120 76H162V104H120Z"/>' },
];

const KX = 0.86;
const KY = 0.4;

/** The five sheets pulled apart. `x`, `y` is the back corner of the top one. */
function drawingSet(x, y, gap) {
  const right = x + W * KX;
  return [...SET.entries()]
    .reverse()
    .map(([i, { code, built, fill, line, plan }]) => {
      const top = y + i * gap;
      const corner = top + W * KY;
      const face = built
        ? `<rect width="${W}" height="${H}" rx="3" fill="${fill}"/><g stroke="#fff" stroke-width="2.5">${plan}</g>`
        : `<rect width="${W}" height="${H}" rx="3" fill="${DEEP.fill}" fill-opacity=".82" stroke="${line}" stroke-width="1.5" stroke-dasharray="7 5"/><g stroke="${line}" stroke-opacity=".55" stroke-width="1.5">${plan}</g>`;
      return `<g class="s s${i}"><g class="k"><path d="M${right + 6} ${corner}H${right + 34}" stroke="#fff" stroke-opacity=".35"/>${text(code, { x: right + 42, y: corner + 4.5, size: 13, voice: 'mono', fill: built ? DEEP.on : DEEP.soft })}</g><g transform="matrix(${KX} ${KY} ${-KX} ${KY} ${x} ${top})">${face}</g></g>`;
    })
    .join('');
}

/** The sheets start stacked on the middle one and settle into place, once. */
const motion = (gap) => `@media (prefers-reduced-motion:no-preference){.s{animation:open 1.1s cubic-bezier(.16,1,.3,1) .25s backwards}${SET.map((_, i) => `.s${i}{--from:${(2 - i) * gap}px}`).join('')}@keyframes open{from{transform:translateY(var(--from))}}.k{animation:show .5s ease-out .7s backwards}@keyframes show{from{opacity:0}}}`;

function titleBlock(x, y, cells) {
  const w = 84;
  return `<path d="M${x} ${y}H${x + w * cells.length}V${y + 52}H${x}Z${cells.slice(1).map((_, i) => `M${x + w * (i + 1)} ${y}V${y + 52}`).join('')}" stroke="${DEEP.line}"/>${cells
    .map(([label, value], i) => text(label, { x: x + w * i + 12, y: y + 20, size: 12, fill: DEEP.soft }) + text(value, { x: x + w * i + 12, y: y + 40, size: 15, voice: 'mono', fill: DEEP.on }))
    .join('')}`;
}

const TITLE = 'Juan David Urbina. Full stack developer and systems engineer. A set of five drawings, one per demo: three are built and two come next.';
const CELLS = [['Demos', '5'], ['Built', '3'], ['Next', '2']];

function cover({ width, height, axes, name, lead, block, set, gap }) {
  const body = `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="16" fill="${DEEP.fill}"/><clipPath id="c"><rect width="${width}" height="${height}" rx="16"/></clipPath><g clip-path="url(#c)">${drafting(width, height, axes)}</g><rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="15.5" stroke="${DEEP.edge}"/>
${text('Juan David', { ...name, voice: 'wide', fill: DEEP.on })}${text('Urbina', { ...name, y: name.y + name.size * 1.04, voice: 'wide', fill: DEEP.on })}
${lead.lines.map((line, i) => text(line, { x: lead.x, y: lead.y + i * 25, size: 17, fill: DEEP.soft })).join('')}
${titleBlock(...block, CELLS)}${drawingSet(...set, gap)}`;
  return sheet({ width, height, title: TITLE, style: motion(gap), body });
}

const LEAD = ['Full stack developer', 'and systems engineer'];

export const covers = {
  'cover.svg': cover({ width: 846, height: 372, axes: [440, 520, 640, 760], name: { x: 40, y: 104, size: 54 }, lead: { x: 40, y: 204, lines: LEAD }, block: [40, 280], set: [584, 52], gap: 43 }),
  'cover-narrow.svg': cover({ width: 400, height: 660, axes: [40, 160, 280, 360], name: { x: 24, y: 108, size: 48 }, lead: { x: 24, y: 198, lines: LEAD }, block: [24, 584], set: [138, 256], gap: 42 }),
};
