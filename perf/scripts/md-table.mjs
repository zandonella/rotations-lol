// Markdown before/after table. Usage: node md-table.mjs <before.json> <after.json> [configs comma list]
import fs from 'node:fs';
const [b, a] = process.argv.slice(2, 4).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const only = process.argv[4]?.split(',');
const pct = (x, y) => (x === 0 ? 'n/a' : (((y - x) / x) * 100 >= 0 ? '+' : '') + (((y - x) / x) * 100).toFixed(0) + '%');
const s = (v) => (v / 1000).toFixed(2) + ' s';
console.log('| Config | Score | FCP | LCP | TBT | CLS | JS transferred |');
console.log('|---|---|---|---|---|---|---|');
for (const k of Object.keys(b).sort().reverse()) {
    if (only && !only.includes(k)) continue;
    const m = b[k].median, n = a[k].median;
    console.log(`| ${k.replace(':', ' ')} | ${m.score} → ${n.score} | ${s(m.fcp)} → ${s(n.fcp)} (${pct(m.fcp, n.fcp)}) | ${s(m.lcp)} → ${s(n.lcp)} (${pct(m.lcp, n.lcp)}) | ${Math.round(m.tbt)} → ${Math.round(n.tbt)} ms | ${m.cls.toFixed(3)} → ${n.cls.toFixed(3)} | ${(m.jsTransfer / 1000).toFixed(0)} → ${(n.jsTransfer / 1000).toFixed(0)} kB (${pct(m.jsTransfer, n.jsTransfer)}) |`);
}
