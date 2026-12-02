// schema.org structured data shared by the <Seo /> component and the static
// HTML build script, so crawlers that skip JavaScript see the same graph as
// Google's renderer. Like pages.ts, this file must stay importable from Node
// with `--experimental-strip-types`.
import {
    BASE_URL,
    PAGES,
    SITE_NAME,
    pageUrl,
    type PageContent,
} from './pages.ts';

type Node = Record<string, unknown>;

// Gives Google the site name it shows above results and ties every page to
// one publisher. Only emitted on the home page.
const siteNodes: Node[] = [
    {
        '@type': 'WebSite',
        '@id': `${BASE_URL}/#website`,
        url: `${BASE_URL}/`,
        name: SITE_NAME,
        alternateName: ['Rotations', 'rotations lol'],
        description: PAGES.home.description,
        inLanguage: 'en',
    },
    {
        '@type': 'Organization',
        '@id': `${BASE_URL}/#organization`,
        name: SITE_NAME,
        url: `${BASE_URL}/`,
        logo: `${BASE_URL}/favicon/web-app-manifest-512x512.png`,
    },
];

type Crumb = { name: string; path: string };

// Home, then any parent pages, then the page itself. Shared with the visible
// breadcrumbs in PageHeader so both always match.
export function breadcrumbTrail(page: PageContent): Crumb[] {
    const home = { name: PAGES.home.name, path: PAGES.home.path };
    if (page.trail) return [home, ...page.trail];
    // Nested pages like /mythic/history get their parent in the trail.
    const parent = Object.values(PAGES as Record<string, PageContent>).find(
        (candidate) =>
            candidate.path !== '/' &&
            candidate.path !== page.path &&
            page.path.startsWith(`${candidate.path}/`),
    );
    return parent ? [home, { name: parent.name, path: parent.path }] : [home];
}

function breadcrumbs(page: PageContent): Node {
    const trail = [...breadcrumbTrail(page), page];
    return {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl(page)}#breadcrumb`,
        itemListElement: trail.map((crumb, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.name,
            item:
                crumb.path === '/' ? `${BASE_URL}/` : `${BASE_URL}${crumb.path}`,
        })),
    };
}

export function pageGraph(page: PageContent, extra: Node[] = []): Node[] {
    const graph: Node[] = [...extra];

    if (page.path === '/') {
        graph.unshift(...siteNodes);
    } else {
        graph.push(breadcrumbs(page));
    }

    if (page.faqs?.length) {
        graph.push({
            '@type': 'FAQPage',
            '@id': `${pageUrl(page)}#faq`,
            mainEntity: page.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.title,
                acceptedAnswer: { '@type': 'Answer', text: faq.content },
            })),
        });
    }

    return graph;
}

export function jsonLdString(graph: Node[]): string {
    // Escape "<" so page copy can never close the surrounding script tag.
    return JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
    }).replace(/</g, '\\u003c');
}
