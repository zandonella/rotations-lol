// Writes crawler-visible per-route HTML into dist/ after `vite build` (runs
// via the "postbuild" npm script). Social and AI crawlers do not execute
// JavaScript, so for every indexable page this script bakes in
//   - the title, description, canonical, and OG/Twitter tags, including the
//     OG screenshot from Supabase storage,
//   - the page's structured data (breadcrumbs, FAQ, and site info),
//   - a plain HTML version of the page heading, intro, FAQ, and site links
//     inside #root, which React replaces as soon as it mounts.
// Each page is written to dist/<path>/index.html, which nginx serves through
// `try_files $uri $uri/index.html`. Unknown paths fall back to dist/200.html,
// a neutral app shell with no canonical or page copy.
//
// It also prerenders one page per catalog item (dist/skins/<slug>-<id>/ and
// so on) from a full export of the catalog and sale history, then writes
// the sitemaps (see scripts/sitemaps.ts). That needs VITE_SUPABASE_URL and
// VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY, and the build fails when the data
// cannot be loaded so a deploy never ships without item pages. Set
// SKIP_ITEM_PAGES=1 to build without them, for example offline.
//
// When VITE_ADSENSE_CLIENT is set, this also writes dist/ads.txt and adds the
// google-adsense-account meta tag that AdSense uses to verify the site.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import {
    OG_IMAGE_BASE,
    PAGES,
    ROUTES,
    SITE_NAME,
    pageUrl,
    type PageContent,
} from './routeMeta.ts';
import {
    breadcrumbTrail,
    jsonLdString,
    pageGraph,
} from '../src/content/structuredData.ts';
import {
    ITEM_TYPES,
    currencyName,
    formatDateRange,
    historyRows,
    itemPage,
    itemPath,
    usualPrice,
    type ItemKey,
} from '../src/content/items.ts';
import { loadItemEntries, type ItemEntry } from './itemData.ts';
import { writeSitemaps, type SitemapEntry } from './sitemaps.ts';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const distDir = fileURLToPath(new URL('../dist/', import.meta.url));
const template = readFileSync(`${distDir}index.html`, 'utf8');
const env = loadEnv('production', rootDir, 'VITE_');
const adsenseClient = env.VITE_ADSENSE_CLIENT?.trim();

// The static history table on item pages stops after this many rows.
const STATIC_HISTORY_ROWS = 40;

function esc(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Replaces exactly like String.replace, but throws when the pattern no
// longer matches so a reformat of index.html fails the build instead of
// silently shipping stale or mixed meta tags.
function sub(
    html: string,
    pattern: RegExp,
    replacement: string | ((match: string, ...groups: string[]) => string),
): string {
    if (!pattern.test(html)) {
        throw new Error(`generateRouteHtml: pattern not found: ${pattern}`);
    }
    // A function replacement keeps "$" in page copy from being treated as a
    // capture group reference.
    return html.replace(
        pattern,
        typeof replacement === 'string' ? () => replacement : replacement,
    );
}

function metaPattern(attr: string, name: string): RegExp {
    // Tags in index.html may be formatted across multiple lines by prettier,
    // so allow whitespace anywhere and any existing content value.
    return new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[\\s\\S]*?(")`);
}

function setMeta(html: string, attr: string, name: string, value: string) {
    return sub(
        html,
        metaPattern(attr, name),
        (_match, open, close) => `${open}${value}${close}`,
    );
}

// Hidden for the first two seconds so visitors with JavaScript never see it
// flash before React takes over. Without JavaScript it simply appears.
const PRERENDER_STYLE = `<style data-static-head>
.prerender{max-width:72rem;margin:0 auto;padding:1.5rem 1rem 4rem;line-height:1.65;animation:prerender-reveal 0s 2s both}
@keyframes prerender-reveal{from{visibility:hidden}to{visibility:visible}}
.prerender a{color:inherit}
.prerender header nav,.prerender footer nav{display:flex;flex-wrap:wrap;gap:.5rem 1.25rem;font-size:.9rem}
.prerender h1{font-size:2.25rem;line-height:1.15;margin:2.5rem 0 1rem;font-weight:800}
.prerender h2{font-size:1.4rem;margin:2.5rem 0 1rem}
.prerender details{border-bottom:1px solid rgba(127,127,127,.25);padding:.75rem 0}
.prerender summary{font-weight:600;cursor:pointer}
.prerender img{display:block;max-width:100%;height:auto;border-radius:1rem}
.prerender table{border-collapse:collapse;width:100%}
.prerender th,.prerender td{text-align:left;padding:.4rem 1rem .4rem 0;border-bottom:1px solid rgba(127,127,127,.25)}
.prerender ul.links{columns:14rem;padding-left:1.25rem}
.prerender footer{margin-top:3rem;font-size:.85rem;opacity:.75}
</style>`;

const DISCLAIMER = `${SITE_NAME} is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.`;

function linkList(pages: PageContent[]): string {
    return pages
        .map((page) => `<a href="${page.path}">${esc(page.name)}</a>`)
        .join('');
}

function faqHtml(page: PageContent): string {
    return page.faqs?.length
        ? `<section><h2>Frequently asked questions</h2>${page.faqs
              .map(
                  (faq) =>
                      `<details><summary>${esc(faq.title)}</summary><p>${esc(faq.content)}</p></details>`,
              )
              .join('')}</section>`
        : '';
}

function staticShell(main: string): string {
    const navPages = ROUTES.filter(
        (route) => route.path !== '/' && Number(route.priority) >= 0.7,
    );
    const footerPages = [PAGES.about, PAGES.privacy, PAGES.terms];
    return [
        '<div class="prerender">',
        `<header><nav aria-label="Main"><a href="/"><strong>${SITE_NAME}</strong></a>${linkList(navPages)}</nav></header>`,
        `<main>${main}</main>`,
        `<footer><nav aria-label="Footer">${linkList(footerPages)}</nav><p>${DISCLAIMER}</p></footer>`,
        '</div>',
    ].join('');
}

function renderStaticBody(page: PageContent): string {
    return staticShell(
        `<h1>${esc(page.h1)}</h1><p>${esc(page.intro)}</p>${faqHtml(page)}`,
    );
}

function withAdsenseMeta(html: string): string {
    if (!adsenseClient) return html;
    return sub(
        html,
        /<\/head>/,
        `    <meta name="google-adsense-account" content="${esc(adsenseClient)}" />\n    </head>`,
    );
}

type HeadOptions = {
    page: PageContent;
    image: string;
    imageAlt: string;
    smallImage?: boolean;
};

function renderHtml(
    base: string,
    { page, image, imageAlt, smallImage = false }: HeadOptions,
    body: string,
): string {
    const url = pageUrl(page);
    const title = esc(page.title);
    const description = esc(page.description);

    let html = base;
    html = sub(
        html,
        /(<title[^>]*>)[\s\S]*?(<\/title>)/,
        (_match, open, close) => `${open}${title}${close}`,
    );
    html = sub(
        html,
        /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
        (_match, open, close) => `${open}${url}${close}`,
    );

    const substitutions: [string, string, string][] = [
        ['name', 'description', description],
        ['property', 'og:title', title],
        ['property', 'og:description', description],
        ['property', 'og:url', url],
        ['property', 'og:image', esc(image)],
        ['property', 'og:image:alt', esc(imageAlt)],
        ['name', 'twitter:card', smallImage ? 'summary' : 'summary_large_image'],
        ['name', 'twitter:title', title],
        ['name', 'twitter:description', description],
        ['name', 'twitter:image', esc(image)],
    ];
    for (const [attr, name, value] of substitutions) {
        html = setMeta(html, attr, name, value);
    }

    const jsonLd = `<script type="application/ld+json" data-static-head>${jsonLdString(pageGraph(page))}</script>`;
    html = sub(
        html,
        /<\/head>/,
        `    ${PRERENDER_STYLE}\n    ${jsonLd}\n    </head>`,
    );
    html = sub(
        html,
        /<div id="root"><\/div>/,
        `<div id="root">${body}</div>`,
    );
    return withAdsenseMeta(html);
}

function renderRouteHtml(page: PageContent): string {
    return renderHtml(
        template,
        {
            page,
            image: `${OG_IMAGE_BASE}/${page.slug}.png`,
            imageAlt: `${page.name} on ${SITE_NAME}`,
        },
        renderStaticBody(page),
    );
}

// Neutral shell for client-only routes (wishlist, settings) and unknown
// URLs, so they never inherit the home page's canonical or copy.
function renderShellHtml(): string {
    let html = template;
    html = sub(html, /\s*<link\s+rel="canonical"[^>]*>/, '');
    html = sub(html, /\s*<meta\s+property="og:url"[^>]*>/, '');
    return withAdsenseMeta(html);
}

// Item pages are written about 16,000 times, so their copy of the template
// drops comments and indentation. Nothing in index.html depends on either.
// The OG image size tags describe the 1200x630 page screenshots and do not
// fit item tiles, so they are dropped too.
const itemTemplate = sub(
    template,
    /\s*<meta property="og:image:type"[^>]*>\s*<meta property="og:image:width"[^>]*>\s*<meta property="og:image:height"[^>]*>/,
    '',
)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n\s+/g, '\n')
    .replace(/>\n</g, '><');

function itemLinks(items: ItemKey[]): string {
    return `<ul class="links">${items
        .map((item) => `<li><a href="${itemPath(item)}">${esc(item.Name)}</a></li>`)
        .join('')}</ul>`;
}

function renderItemBody(entry: ItemEntry, page: ReturnType<typeof itemPage>) {
    const { facts } = entry;
    const { item } = facts;
    const type = ITEM_TYPES[item.ItemType] ?? ITEM_TYPES[1];
    const parts: string[] = [];

    const crumbs = breadcrumbTrail(page)
        .map((crumb) => `<a href="${esc(crumb.path)}">${esc(crumb.name)}</a>`)
        .join(' / ');
    parts.push(`<nav aria-label="Breadcrumb">${crumbs}</nav>`);
    parts.push(`<h1>${esc(page.h1)}</h1>`);
    if (page.image) {
        parts.push(
            `<img src="${esc(page.image)}" alt="${esc(item.Name)}" width="360" height="360">`,
        );
    }
    parts.push(`<p>${esc(page.intro)}</p>`);

    const details: [string, string][] = [['Type', esc(type.label)]];
    if (facts.parent) {
        details.push([
            'Chroma for',
            `<a href="${itemPath(facts.parent)}">${esc(facts.parent.Name)}</a>`,
        ]);
    }
    if (facts.champion) {
        details.push([
            'Champion',
            `<a href="/catalog?champion=${facts.champion.id}">${esc(facts.champion.Name)}</a>`,
        ]);
    }
    if (facts.skinline) {
        details.push([
            'Skinline',
            `<a href="/catalog?skinline=${facts.skinline.id}">${esc(facts.skinline.Name)}</a>`,
        ]);
    }
    if (facts.universe && facts.universe !== facts.skinline?.Name) {
        details.push(['Universe', esc(facts.universe)]);
    }
    const price = usualPrice(facts);
    if (price !== null) {
        details.push(['Usual price', `${price.toLocaleString('en-US')} RP`]);
    }
    if (item.ItemType === 1) {
        details.push(['Chromas', String(entry.chromas.length)]);
    }
    parts.push(
        `<dl>${details.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl>`,
    );

    const rows = historyRows(facts);
    parts.push(`<h2>${esc(item.Name)} sale history</h2>`);
    if (rows.length === 0) {
        parts.push('<p>No offers recorded yet.</p>');
    } else {
        const body = rows
            .slice(0, STATIC_HISTORY_ROWS)
            .map((row) => {
                const where = row.detail
                    ? `${row.where} (${row.detail})`
                    : row.where;
                let cost = 'Sanctum pulls';
                if (row.price !== null && row.currency) {
                    cost = `${row.price.toLocaleString('en-US')} ${currencyName(row.currency)}`;
                    if (row.percentOff !== null) {
                        cost += `, ${row.percentOff}% off`;
                    }
                }
                return `<tr><td>${formatDateRange(row.start, row.end)}</td><td>${esc(where)}</td><td>${esc(cost)}</td></tr>`;
            })
            .join('');
        parts.push(
            `<table><thead><tr><th>Dates</th><th>Where</th><th>Price</th></tr></thead><tbody>${body}</tbody></table>`,
        );
        if (rows.length > STATIC_HISTORY_ROWS) {
            parts.push(
                `<p>${rows.length - STATIC_HISTORY_ROWS} older offers are listed when the page loads.</p>`,
            );
        }
    }

    if (entry.chromas.length > 0) {
        const heading =
            item.ItemType === 1
                ? `${item.Name} chromas`
                : `Other ${facts.parent?.Name ?? ''} chromas`;
        parts.push(`<h2>${esc(heading)}</h2>${itemLinks(entry.chromas)}`);
    }
    if (entry.championSkins.length > 0 && facts.champion) {
        parts.push(
            `<h2>More ${esc(facts.champion.Name)} skins</h2>${itemLinks(entry.championSkins)}`,
        );
    }
    if (entry.skinlineItems.length > 0 && facts.skinline) {
        parts.push(
            `<h2>More ${esc(facts.skinline.Name)} skins</h2>${itemLinks(entry.skinlineItems)}`,
        );
    }
    parts.push(faqHtml(page));

    return staticShell(parts.join(''));
}

function renderItemHtml(entry: ItemEntry) {
    const page = itemPage(entry.facts);
    const html = renderHtml(
        itemTemplate,
        {
            page,
            image: page.image ?? `${OG_IMAGE_BASE}/catalog.png`,
            imageAlt: page.image
                ? entry.facts.item.Name
                : `${PAGES.catalog.name} on ${SITE_NAME}`,
            smallImage: !!page.image,
        },
        renderItemBody(entry, page),
    );
    return { path: page.path, html };
}

async function writeItemPages(): Promise<SitemapEntry[]> {
    if (process.env.SKIP_ITEM_PAGES === '1') {
        console.log('item pages skipped because SKIP_ITEM_PAGES=1');
        return [];
    }
    const url = env.VITE_SUPABASE_URL;
    const key = env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
    if (!url || !key) {
        throw new Error(
            'Item pages need VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY. Set SKIP_ITEM_PAGES=1 to build without them.',
        );
    }

    const entries = await loadItemEntries(url, key);
    const sitemap: SitemapEntry[] = [];
    let bytes = 0;
    for (const entry of entries) {
        const { path, html } = renderItemHtml(entry);
        const dir = `${distDir}${path.slice(1)}/`;
        mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}index.html`, html);
        bytes += Buffer.byteLength(html);
        sitemap.push({ path, lastmod: entry.lastmod });
    }
    sitemap.sort((a, b) => a.path.localeCompare(b.path));
    console.log(
        `item pages written: ${entries.length} pages, ${(bytes / 1024 / 1024).toFixed(1)} MB`,
    );
    return sitemap;
}

writeFileSync(`${distDir}200.html`, renderShellHtml());

for (const page of ROUTES) {
    const html = renderRouteHtml(page);
    const dir =
        page.path === '/' ? distDir : `${distDir}${page.path.slice(1)}/`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}index.html`, html);
}
console.log(`route html written: ${ROUTES.length} routes plus 200.html`);

if (adsenseClient) {
    // ads.txt lists the publisher ID without the "ca-" prefix.
    const publisherId = adsenseClient.replace(/^ca-/, '');
    writeFileSync(
        `${distDir}ads.txt`,
        `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`,
    );
    console.log('ads.txt written');
}

const today = new Date().toISOString().slice(0, 10);
const itemSitemap = await writeItemPages();
writeSitemaps(
    distDir,
    ROUTES.map((route) => ({
        path: route.path,
        lastmod: today,
        changefreq: route.changefreq,
        priority: route.priority,
    })),
    itemSitemap,
);
