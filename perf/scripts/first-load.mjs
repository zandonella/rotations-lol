// Sums the first-load JS and CSS for a URL path from the built dist/ folder.
// Parses the HTML nginx would serve for that path, collects the module script,
// modulepreloads and stylesheets, then resolves transitive static imports of
// each JS file. Sizes are raw bytes and gzip -9 bytes.
// Usage: node first-load.mjs <distDir> <path> [<path> ...]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const dist = path.resolve(process.argv[2]);
const urls = process.argv.slice(3);

function htmlFor(p) {
    const clean = p.replace(/\/+$/, '');
    const candidates = [path.join(dist, clean, 'index.html'), path.join(dist, '200.html')];
    for (const c of candidates) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
    throw new Error('no html for ' + p);
}
const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length;
const br = (buf) =>
    zlib.brotliCompressSync(buf, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
    }).length;

function staticImports(file) {
    // Vite emits static imports as `from"./x.js"` / `import"./x.js"`; dynamic ones are import("./x.js").
    const src = fs.readFileSync(file, 'utf8');
    const out = new Set();
    for (const m of src.matchAll(/(?:from|import)\s*["'](\.\/[^"']+\.js)["']/g)) out.add(m[1]);
    return [...out].map((r) => path.join(path.dirname(file), r));
}

const results = [];
for (const u of urls) {
    const htmlFile = htmlFor(u);
    const html = fs.readFileSync(htmlFile, 'utf8');
    const js = new Set();
    const css = new Set();
    for (const m of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) js.add(m[1]);
    for (const m of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) js.add(m[1]);
    for (const m of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) css.add(m[1]);
    const seen = new Set();
    const queue = [...js].map((r) => path.join(dist, r));
    while (queue.length) {
        const f = queue.pop();
        if (seen.has(f)) continue;
        seen.add(f);
        for (const i of staticImports(f)) queue.push(i);
    }
    const rows = [];
    for (const f of seen) rows.push({ kind: 'js', file: path.relative(dist, f).split(path.sep).join('/') });
    for (const r of css) rows.push({ kind: 'css', file: r.replace(/^\//, '') });
    let tot = { raw: 0, gzip: 0, br: 0, js_gzip: 0, css_gzip: 0, js_raw: 0, css_raw: 0 };
    for (const r of rows) {
        const buf = fs.readFileSync(path.join(dist, r.file));
        r.raw = buf.length; r.gzip = gz(buf); r.br = br(buf);
        tot.raw += r.raw; tot.gzip += r.gzip; tot.br += r.br;
        tot[r.kind + '_gzip'] += r.gzip; tot[r.kind + '_raw'] += r.raw;
    }
    results.push({ url: u, html: path.relative(dist, htmlFile).split(path.sep).join('/'), htmlBytes: fs.statSync(htmlFile).size, files: rows, total: tot });
}
console.log(JSON.stringify(results, null, 2));
