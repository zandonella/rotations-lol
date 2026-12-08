// Writes the sitemaps into dist/ at the end of generateRouteHtml.ts.
//
//   dist/sitemap.xml         index that points at the two files below
//   dist/sitemap-pages.xml   every indexable page in src/content/pages.ts
//   dist/sitemap-items.xml   one URL per catalog item page
//
// robots.txt points crawlers at /sitemap.xml. One sitemap file may hold up
// to 50,000 URLs, so the item sitemap has plenty of room.
import { writeFileSync } from 'node:fs';
import { BASE_URL, pageUrl } from './routeMeta.ts';

export type SitemapEntry = {
    path: string;
    // YYYY-MM-DD.
    lastmod: string;
    changefreq?: string;
    priority?: string;
};

function renderUrl({ path, lastmod, changefreq, priority }: SitemapEntry) {
    return [
        '<url>',
        `<loc>${pageUrl({ path })}</loc>`,
        `<lastmod>${lastmod}</lastmod>`,
        changefreq ? `<changefreq>${changefreq}</changefreq>` : '',
        priority ? `<priority>${priority}</priority>` : '',
        '</url>',
    ].join('');
}

function urlset(entries: SitemapEntry[]) {
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries.map(renderUrl),
        '</urlset>',
        '',
    ].join('\n');
}

export function writeSitemaps(
    distDir: string,
    pages: SitemapEntry[],
    items: SitemapEntry[],
) {
    const today = new Date().toISOString().slice(0, 10);
    const files: [string, SitemapEntry[]][] = [['sitemap-pages.xml', pages]];
    if (items.length > 0) files.push(['sitemap-items.xml', items]);

    for (const [name, entries] of files) {
        writeFileSync(`${distDir}${name}`, urlset(entries));
    }

    const index = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...files.map(([name, entries]) => {
            const lastmod = entries.reduce(
                (latest, entry) =>
                    entry.lastmod > latest ? entry.lastmod : latest,
                '',
            );
            return `<sitemap><loc>${BASE_URL}/${name}</loc><lastmod>${lastmod || today}</lastmod></sitemap>`;
        }),
        '</sitemapindex>',
        '',
    ].join('\n');
    writeFileSync(`${distDir}sitemap.xml`, index);

    console.log(
        `sitemaps written: ${pages.length} pages and ${items.length} items`,
    );
}
