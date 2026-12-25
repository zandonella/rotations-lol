import { useLayoutEffect } from 'react';
import {
    OG_IMAGE_BASE,
    SITE_NAME,
    pageUrl,
    type PageContent,
} from '@/content/pages';
import { jsonLdString, pageGraph } from '@/content/structuredData';
import { removeStaticHead } from '@/lib/staticPage';

type SeoProps = {
    page: PageContent;
    // Extra schema.org nodes for this page, merged into one @graph.
    jsonLd?: Record<string, unknown>[];
    image?: string;
    imageAlt?: string;
    // Square or small images, such as item tiles, get the small Twitter card.
    smallImage?: boolean;
};

// Renders every head tag for a route. React 19 hoists <title>, <meta>, and
// <link> into <head>. The matching static tags in index.html are removed once
// these are in place, so each page ends up with exactly one of each and is
// never left without a canonical while it loads.
export default function Seo({
    page,
    jsonLd = [],
    image,
    imageAlt,
    smallImage = false,
}: SeoProps) {
    useLayoutEffect(removeStaticHead, []);

    const url = pageUrl(page);
    const ogImage = image ?? `${OG_IMAGE_BASE}/${page.slug}.png`;
    const robots = page.indexable
        ? 'index, follow, max-image-preview:large'
        : 'noindex, follow';

    const graph = pageGraph(page, jsonLd);

    return (
        <>
            <title>{page.title}</title>
            <meta name="description" content={page.description} />
            <meta name="robots" content={robots} />
            <link rel="canonical" href={url} />

            <meta property="og:type" content="website" />
            <meta property="og:site_name" content={SITE_NAME} />
            <meta property="og:title" content={page.title} />
            <meta property="og:description" content={page.description} />
            <meta property="og:url" content={url} />
            <meta property="og:image" content={ogImage} />
            <meta
                property="og:image:alt"
                content={imageAlt ?? `${page.name} on ${SITE_NAME}`}
            />

            <meta
                name="twitter:card"
                content={smallImage ? 'summary' : 'summary_large_image'}
            />
            <meta name="twitter:title" content={page.title} />
            <meta name="twitter:description" content={page.description} />
            <meta name="twitter:image" content={ogImage} />

            {graph.length > 0 && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: jsonLdString(graph) }}
                />
            )}
        </>
    );
}
