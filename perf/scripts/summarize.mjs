// Medians of Lighthouse runs. Usage: node summarize.mjs <rawDir> > summary.json
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve(process.argv[2]);
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const groups = {};
for (const f of fs.readdirSync(dir).filter((f) => /^(mobile|desktop)-\w+-\d+\.json$/.test(f))) {
    const [form, name] = f.split('-');
    const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const a = r.audits;
    const reqs = a['network-requests'].details.items;
    const js = reqs.filter((x) => x.resourceType === 'Script');
    const css = reqs.filter((x) => x.resourceType === 'Stylesheet');
    const m = {
        score: r.categories.performance.score * 100,
        fcp: a['first-contentful-paint'].numericValue,
        lcp: a['largest-contentful-paint'].numericValue,
        tbt: a['total-blocking-time'].numericValue,
        cls: a['cumulative-layout-shift'].numericValue,
        si: a['speed-index'].numericValue,
        transfer: a['total-byte-weight'].numericValue,
        jsTransfer: js.reduce((s, x) => s + x.transferSize, 0),
        cssTransfer: css.reduce((s, x) => s + x.transferSize, 0),
        requests: reqs.length,
        lhVersion: r.lighthouseVersion,
        chrome: r.environment.hostUserAgent,
    };
    (groups[form + ':' + name] ||= []).push(m);
}
const out = {};
for (const [k, runs] of Object.entries(groups)) {
    const keys = ['score', 'fcp', 'lcp', 'tbt', 'cls', 'si', 'transfer', 'jsTransfer', 'cssTransfer', 'requests'];
    out[k] = { runs: runs.length, median: Object.fromEntries(keys.map((x) => [x, median(runs.map((r) => r[x]))])), all: Object.fromEntries(keys.map((x) => [x, runs.map((r) => r[x])])), lighthouse: runs[0].lhVersion, chrome: runs[0].chrome };
}
console.log(JSON.stringify(out, null, 2));
