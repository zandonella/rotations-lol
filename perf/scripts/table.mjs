// Prints before/after medians. Usage: node table.mjs <beforeSummary.json> <afterSummary.json>
import fs from 'node:fs';
const [b, a] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const pct = (x, y) => (x === 0 ? '-' : (((y - x) / x) * 100).toFixed(0) + '%');
for (const k of Object.keys(b).sort()) {
    const m = b[k].median, n = a[k].median;
    console.log(k.padEnd(14), ['score', 'fcp', 'lcp', 'tbt', 'cls', 'si', 'jsTransfer'].map((f) => `${f} ${f === 'cls' ? m[f].toFixed(3) + '->' + n[f].toFixed(3) : Math.round(m[f]) + '->' + Math.round(n[f]) + ' (' + pct(m[f], n[f]) + ')'}`).join(' | '));
}
