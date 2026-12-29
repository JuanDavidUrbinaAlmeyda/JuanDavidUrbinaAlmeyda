import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { collect, drawActivity, shares } from './activity.mjs';

const root = new URL('../', import.meta.url);

/** A pretend GitHub: a path without its query gives a status and a body. */
const github = (routes) => async (path) => routes[path.split('?')[0]] ?? { status: 404, body: null };
const mine = { author: { login: 'JuanDavidUrbinaAlmeyda' }, commit: { author: { email: 'x@example.com' } } };
const bot = { author: { login: 'github-actions[bot]' }, commit: { author: { email: 'bot@example.com' } } };
const repo = (name, extra = {}) => ({ name, fork: false, ...extra });
const FEATURED = ['plano-design-system', 'travel-expenses-ai', 'kpi-portal', 'field-timesheets'];
const routes = {
  '/users/JuanDavidUrbinaAlmeyda/repos': { status: 200, body: [...FEATURED.map((name) => repo(name)), repo('a-fork', { fork: true }), repo('JuanDavidUrbinaAlmeyda')] },
  ...Object.fromEntries(FEATURED.flatMap((name) => [
    [`/repos/JuanDavidUrbinaAlmeyda/${name}/languages`, { status: 200, body: { TypeScript: 80, Python: 20 } }],
    [`/repos/JuanDavidUrbinaAlmeyda/${name}/commits`, { status: 200, body: [mine, bot] }],
  ])),
};

test('shares add up to 100 and small languages are grouped', () => {
  const result = shares({ TypeScript: 600, Python: 300, CSS: 50, JavaScript: 30, HTML: 12, Shell: 8 });
  assert.deepEqual(result.map((share) => share.name), ['TypeScript', 'Python', 'CSS', 'JavaScript', 'Other']);
  assert.equal(result.reduce((sum, share) => sum + share.percent, 0), 100);
});

test('counts own commits, without forks, bots or this repository', async () => {
  const data = await collect(github(routes));
  assert.deepEqual(data, { languages: { TypeScript: 320, Python: 80 }, commits: 4, repos: 4 });
});

test('keeps the last drawing while a featured repository is private', async () => {
  const some = { ...routes, '/users/JuanDavidUrbinaAlmeyda/repos': { status: 200, body: [repo('kpi-portal')] } };
  assert.equal(await collect(github(some)), null);
});

test('an error from GitHub stops the run instead of drawing zeros', async () => {
  const broken = { ...routes, '/repos/JuanDavidUrbinaAlmeyda/kpi-portal/commits': { status: 403, body: {} } };
  await assert.rejects(collect(github(broken)), /403/);
});

test('an empty repository counts as zero commits', async () => {
  const empty = { ...routes, '/repos/JuanDavidUrbinaAlmeyda/kpi-portal/commits': { status: 409, body: {} } };
  assert.equal((await collect(github(empty))).commits, 3);
});

test('the drawing leaves out a sentence about zero commits', () => {
  const svg = drawActivity({ languages: { Python: 10 }, commits: 0, repos: 1 }, 'light', false);
  assert.doesNotMatch(svg, /commits/);
});

test('every image in the README exists and has a description, and none is left over', () => {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const used = new Set([...readme.matchAll(/(?:src|srcset)="assets\/([^"]+)"/g)].map((match) => match[1]));
  assert.deepEqual([...used].sort(), readdirSync(new URL('assets/', root)).sort());
  for (const [tag] of readme.matchAll(/<img[^>]*>/g)) assert.match(tag, /alt="[^"]+"/);
});

test('no SVG depends on a font or a file from outside', () => {
  for (const name of readdirSync(new URL('assets/', root)).filter((file) => file.endsWith('.svg'))) {
    assert.doesNotMatch(readFileSync(new URL(`assets/${name}`, root), 'utf8'), /<text|<image|href=|url\((?!#)/, name);
  }
});
