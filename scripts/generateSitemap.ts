// Generates public/sitemap.xml from the shared route list in routeMeta.ts.
// Runs automatically before every build via the "prebuild" npm script:
//
//   node --experimental-strip-types scripts/generateSitemap.ts
//
// Add new pages in src/content/pages.ts. Content collections (for example
// a future blog) can push additional entries into the list below.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROUTES, pageUrl, type RouteMeta } from './routeMeta.ts';

type SitemapEntry = Pick<RouteMeta, 'path' | 'priority' | 'changefreq'> & {
    lastmod?: string; // ISO date; defaults to today
};

const entries: SitemapEntry[] = [...ROUTES];

const today = new Date().toISOString().slice(0, 10);

function renderEntry({
    path,
    priority,
    changefreq,
    lastmod,
}: SitemapEntry): string {
    return [
        '  <url>',
        `    <loc>${pageUrl({ path })}</loc>`,
        `    <lastmod>${lastmod ?? today}T00:00:00+00:00</lastmod>`,
        ...(changefreq ? [`    <changefreq>${changefreq}</changefreq>`] : []),
        `    <priority>${priority}</priority>`,
        '  </url>',
    ].join('\n');
}

const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset',
    '      xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"',
    '      xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9',
    '            http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">',
    '',
    entries.map(renderEntry).join('\n\n'),
    '',
    '</urlset>',
    '',
].join('\n');

const outPath = fileURLToPath(
    new URL('../public/sitemap.xml', import.meta.url),
);
writeFileSync(outPath, xml);
console.log(`sitemap.xml written: ${entries.length} routes`);
