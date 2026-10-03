// Public routes for the build scripts, derived from src/content/pages.ts so
// page titles, descriptions, and FAQs live in exactly one place.
// Consumed by:
//   - scripts/generateSitemap.ts   (sitemap.xml)
//   - scripts/generateRouteHtml.ts (per-route static HTML in dist/)
//   - scripts/generateOgImages.ts  (which pages get OG screenshots)
//
// Add new pages in src/content/pages.ts. Only pages marked indexable are
// listed here.
import {
    BASE_URL,
    OG_IMAGE_BASE,
    PAGES,
    SITE_NAME,
    pageUrl,
    type FAQ,
    type PageContent,
} from '../src/content/pages.ts';

export { BASE_URL, OG_IMAGE_BASE, PAGES, SITE_NAME, pageUrl };
export type { FAQ, PageContent };

export type RouteMeta = PageContent & {
    priority: string;
};

export const ROUTES: RouteMeta[] = Object.values(
    PAGES as Record<string, PageContent>,
)
    .filter((page) => page.indexable)
    .map((page) => ({ ...page, priority: page.priority ?? '0.50' }));
