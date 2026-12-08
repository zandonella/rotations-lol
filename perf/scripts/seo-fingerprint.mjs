// Hashes every prerendered page's <title>, meta tags and canonical, plus the
// sitemaps, so a before/after build can be compared. Usage: node seo-fingerprint.mjs <distDir>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dist = path.resolve(process.argv[2]);
const h = crypto.createHash('sha256');
let pages = 0;
function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) { if (e.name !== 'assets') walk(p); }
        else if (e.name === 'index.html' || e.name === '200.html') {
            const html = fs.readFileSync(p, 'utf8');
            const head = html.slice(0, html.indexOf('</head>'));
            const tags = [...head.matchAll(/<title[\s\S]*?<\/title>|<meta[^>]*>|<link[^>]*rel="canonical"[^>]*>|<script type="application\/ld\+json"[\s\S]*?<\/script>/g)].map((m) => m[0].replace(/\s+/g, ' '));
            h.update(path.relative(dist, p) + '\n' + tags.join('\n') + '\n');
            pages++;
        }
    }
}
walk(dist);
const sm = crypto.createHash('sha256');
for (const f of ['sitemap.xml', 'sitemap-pages.xml', 'sitemap-items.xml']) sm.update(fs.readFileSync(path.join(dist, f), 'utf8').replace(/<lastmod>[^<]*<[/]lastmod>/g, ''));
console.log(JSON.stringify({ htmlPages: pages, headHash: h.digest('hex').slice(0, 16), sitemapHash: sm.digest('hex').slice(0, 16) }));
