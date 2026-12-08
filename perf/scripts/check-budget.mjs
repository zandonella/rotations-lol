// Fails when the first-load JS plus CSS of the home page, measured at gzip -9,
// exceeds the budget in perf/budget.json. Run after `npx vite build`.
// Usage: node perf/scripts/check-budget.mjs [distDir]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = process.argv[2] || 'dist';
const budget = JSON.parse(fs.readFileSync(path.join(here, '..', 'budget.json'), 'utf8'));
const out = JSON.parse(execFileSync(process.execPath, [path.join(here, 'first-load.mjs'), dist, budget.url], { encoding: 'utf8' }));
const used = out[0].total.gzip;
const limit = budget.maxFirstLoadGzipBytes;
const kb = (n) => (n / 1000).toFixed(1) + ' kB';
console.log(`First-load JS + CSS for ${budget.url}: ${kb(used)} gzip -9 (budget ${kb(limit)})`);
for (const f of out[0].files) console.log(`  ${f.kind}  ${kb(f.gzip).padStart(9)}  ${f.file}`);
if (used > limit) {
    console.error(`FAIL: over budget by ${kb(used - limit)}`);
    process.exit(1);
}
console.log('OK: within budget');
