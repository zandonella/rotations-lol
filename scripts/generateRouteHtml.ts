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
import { jsonLdString, pageGraph } from '../src/content/structuredData.ts';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const distDir = fileURLToPath(new URL('../dist/', import.meta.url));
const template = readFileSync(`${distDir}index.html`, 'utf8');
const env = loadEnv('production', rootDir, 'VITE_');
const adsenseClient = env.VITE_ADSENSE_CLIENT?.trim();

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
.prerender footer{margin-top:3rem;font-size:.85rem;opacity:.75}
</style>`;

function linkList(pages: PageContent[]): string {
    return pages
        .map((page) => `<a href="${page.path}">${esc(page.name)}</a>`)
        .join('');
}

function renderStaticBody(page: PageContent): string {
    const navPages = ROUTES.filter(
        (route) => route.path !== '/' && Number(route.priority) >= 0.7,
    );
    const footerPages = [PAGES.about, PAGES.privacy, PAGES.terms];
    const faqs = page.faqs?.length
        ? `<section><h2>Frequently asked questions</h2>${page.faqs
              .map(
                  (faq) =>
                      `<details><summary>${esc(faq.title)}</summary><p>${esc(faq.content)}</p></details>`,
              )
              .join('')}</section>`
        : '';

    return [
        '<div class="prerender">',
        `<header><nav aria-label="Main"><a href="/"><strong>${SITE_NAME}</strong></a>${linkList(navPages)}</nav></header>`,
        '<main>',
        `<h1>${esc(page.h1)}</h1>`,
        `<p>${esc(page.intro)}</p>`,
        faqs,
        '</main>',
        `<footer><nav aria-label="Footer">${linkList(footerPages)}</nav><p>${SITE_NAME} is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</p></footer>`,
        '</div>',
    ].join('');
}

function withAdsenseMeta(html: string): string {
    if (!adsenseClient) return html;
    return sub(
        html,
        /<\/head>/,
        `    <meta name="google-adsense-account" content="${esc(adsenseClient)}" />\n    </head>`,
    );
}

function renderRouteHtml(page: PageContent): string {
    const url = pageUrl(page);
    const image = `${OG_IMAGE_BASE}/${page.slug}.png`;
    const title = esc(page.title);
    const description = esc(page.description);

    let html = template;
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
        ['property', 'og:image', image],
        ['property', 'og:image:alt', esc(`${page.name} on ${SITE_NAME}`)],
        ['name', 'twitter:title', title],
        ['name', 'twitter:description', description],
        ['name', 'twitter:image', image],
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
        `<div id="root">${renderStaticBody(page)}</div>`,
    );
    return withAdsenseMeta(html);
}

// Neutral shell for client-only routes (wishlist, settings) and unknown
// URLs, so they never inherit the home page's canonical or copy.
function renderShellHtml(): string {
    let html = template;
    html = sub(html, /\s*<link\s+rel="canonical"[^>]*>/, '');
    html = sub(html, /\s*<meta\s+property="og:url"[^>]*>/, '');
    return withAdsenseMeta(html);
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
