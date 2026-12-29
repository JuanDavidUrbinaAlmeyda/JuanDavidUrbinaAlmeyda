/** Draws everything that only changes by hand. The demos must sit next to this folder, for their screenshots. */
import { writeFileSync } from 'node:fs';
import { covers } from './cover.mjs';
import { projects } from './projects.mjs';
import { panels } from './stack.mjs';

for (const [name, content] of Object.entries({ ...covers, ...panels, ...(await projects()) })) {
  writeFileSync(new URL(`../assets/${name}`, import.meta.url), content);
  console.log(name, `${Math.round(content.length / 1024)} KB`);
}
