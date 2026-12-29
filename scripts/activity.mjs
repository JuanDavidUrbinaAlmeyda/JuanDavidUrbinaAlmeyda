/** Draws what GitHub knows about the public repositories. A daily workflow runs it. */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { measure, MODES, sheet, text } from './draw.mjs';

const USER = 'JuanDavidUrbinaAlmeyda';
const EMAIL = 'jurbina148@unab.edu.co';
const FEATURED = ['plano-design-system', 'travel-expenses-ai', 'kpi-portal', 'field-timesheets'];

/** The accents of the five Plano themes. A language keeps its color, whatever its place. */
const COLORS = {
  light: { TypeScript: '#2450ab', Python: '#11654e', CSS: '#a3264c', JavaScript: '#9c410f', Other: '#7f8a94' },
  dark: { TypeScript: '#8fb1ff', Python: '#63cba7', CSS: '#f795af', JavaScript: '#f3a677', Other: '#7d8892' },
};

async function github(path) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com${path}`, { headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) } });
  return { status: response.status, body: await response.json() };
}

/** Whole percentages that always add up to 100. Languages without a color of their own, or under 1%, go to Other. */
export function shares(languages) {
  const total = Object.values(languages).reduce((sum, bytes) => sum + bytes, 0);
  const groups = {};
  for (const [name, bytes] of Object.entries(languages)) {
    const group = name in COLORS.light && bytes / total >= 0.01 ? name : 'Other';
    groups[group] = (groups[group] ?? 0) + bytes;
  }
  const result = Object.entries(groups).map(([name, bytes]) => ({ name, exact: (bytes / total) * 100, percent: Math.floor((bytes / total) * 100) }));
  let left = 100 - result.reduce((sum, share) => sum + share.percent, 0);
  for (const share of [...result].sort((a, b) => b.exact - b.percent - (a.exact - a.percent))) if (left-- > 0) share.percent++;
  return result.filter((share) => share.percent > 0).sort((a, b) => (a.name === 'Other') - (b.name === 'Other') || b.exact - a.exact).map(({ name, percent }) => ({ name, percent }));
}

/** Null while a featured repository isn't public, so a partial picture never replaces a complete one. */
export async function collect(get = github) {
  const ask = async (path, quiet = []) => {
    const { status, body } = await get(path);
    if (status !== 200 && !quiet.includes(status)) throw new Error(`GitHub answered ${status} to ${path}`);
    return status === 200 ? body : [];
  };
  const repos = (await ask(`/users/${USER}/repos?per_page=100`)).filter((repo) => !repo.fork && repo.name !== USER);
  if (!FEATURED.every((name) => repos.some((repo) => repo.name === name))) return null;

  const since = new Date(Date.now() - 365 * 86_400_000).toISOString();
  const languages = {};
  let commits = 0;
  for (const { name } of repos) {
    for (const [language, bytes] of Object.entries(await ask(`/repos/${USER}/${name}/languages`))) languages[language] = (languages[language] ?? 0) + bytes;
    for (let page = 1; ; page++) {
      const found = await ask(`/repos/${USER}/${name}/commits?since=${since}&per_page=100&page=${page}`, [409]); // 409: no commits yet
      commits += found.filter((entry) => entry.author?.login === USER || entry.commit.author.email === EMAIL).length;
      if (found.length < 100) break;
    }
  }
  return { languages, commits, repos: repos.length };
}

const plural = (count, word) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

export function drawActivity({ languages, commits, repos }, mode, narrow) {
  const c = MODES[mode];
  const found = shares(languages);
  const [width, pad] = narrow ? [400, 20] : [846, 24];
  const inner = width - pad * 2;
  const where = repos === 1 ? '1 public repository' : `${repos} public repositories`;
  const facts = commits > 0 ? [`${plural(commits, 'commit')} in the last 12 months`, `across ${where}`] : [`Measured across ${where}`];

  let bar = '';
  let x = pad;
  const room = inner - (found.length - 1) * 3;
  for (const { name, percent } of found) {
    const w = (room * percent) / 100;
    bar += `<rect x="${x.toFixed(2)}" y="60" width="${w.toFixed(2)}" height="14" fill="${COLORS[mode][name]}"/>`;
    x += w + 3;
  }

  let legend = '';
  let [left, y] = [pad, 106];
  for (const { name, percent } of found) {
    const nameWidth = measure(name, 'text', 15);
    const w = 18 + nameWidth + 7 + measure(`${percent}%`, 'strong', 15);
    if (left + w > width - pad) [left, y] = [pad, y + 28];
    legend += `<rect x="${left}" y="${y - 10.5}" width="10" height="10" rx="2" fill="${COLORS[mode][name]}"/>${text(name, { x: left + 18, y, size: 15, fill: c.ink })}${text(`${percent}%`, { x: left + 25 + nameWidth, y, size: 15, voice: 'strong', fill: c.ink })}`;
    left += w + 26;
  }

  const lines = narrow ? facts : [facts.join(' ')];
  const height = y + 34 + lines.length * 22;
  return sheet({
    width, height,
    title: `${found.map(({ name, percent }) => `${name} ${percent}%`).join(', ')}. ${facts.join(' ')}.`,
    body: `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="15.5" fill="${c.surface}" stroke="${c.line}"/>${text('Languages', { x: pad, y: 40, size: 16, voice: 'wide', fill: c.ink })}<clipPath id="b"><rect x="${pad}" y="60" width="${inner}" height="14" rx="7"/></clipPath><g clip-path="url(#b)">${bar}</g>${legend}${lines.map((line, i) => text(line, { x: pad, y: y + 34 + i * 22, size: 15, fill: c.soft })).join('')}`,
  });
}

export function save(data) {
  for (const mode of ['light', 'dark']) {
    for (const narrow of [false, true]) writeFileSync(new URL(`../assets/activity-${narrow ? 'narrow-' : ''}${mode}.svg`, import.meta.url), drawActivity(data, mode, narrow));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = await collect();
  if (data) save(data);
  else console.log('::warning::A featured repository is not public yet, so the last drawing stays.');
}
