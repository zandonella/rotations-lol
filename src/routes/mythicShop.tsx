import { useMythicStatus } from '@/lib/mythicStatus';
import MythicShopNotice from '@/components/MythicShopNotice';
import { useState, useEffect, useMemo } from 'react';
import { NavLink } from 'react-router';
import supabase from '../lib/supabase.ts';
import type { MythicSaleWithItemRecord } from '@/lib/types';
import ItemCard from '@/components/itemCard';
import { calculateTimeUntilEnd, getNextOfferEndLabel } from '@/lib/utils.ts';
import { useWishlist } from '@/providers/WishlistContext.tsx';
import FAQAccordion from '@/components/FAQAccordion.tsx';
import PageTitle from '@/components/PageTitle.tsx';

const mythicFAQs = [
    {
        title: 'What is the League of Legends Mythic Shop?',
        content:
            'The Mythic Shop is a rotating store in League of Legends (LoL) that offers Mythic skins, Prestige skins, chromas, and other exclusive cosmetics. These items are not always available in the standard store and rotate in on a schedule.',
    },
    {
        title: 'What is the current Mythic Shop in LoL?',
        content:
            'This page shows the featured offers in the current League of Legends Mythic Shop, including Mythic skins, Prestige skins, and other featured cosmetics. Featured offers are the same for every player, and the page updates automatically when they change.',
    },
    {
        title: 'Why does Rotations.lol only show featured Mythic Shop offers?',
        content:
            'Since Patch 26.22, Riot personalizes the daily, weekly, and biweekly Mythic Shop rotations for each player, so two players can see different offers on the same day. The featured offers are still the same for everyone, so those are the offers Rotations.lol tracks. You can see your own rotations in the Mythic Shop in the League client.',
    },
    {
        title: 'What items appear in the Mythic Shop?',
        content:
            'The Mythic Shop includes Mythic skins, Prestige skins, chromas, and other limited-time cosmetics. These are often older or exclusive items that return through the Mythic Shop rotation.',
    },
    {
        title: 'Can I track Mythic Shop skins?',
        content:
            'Yes. You can wishlist Mythic Shop skins and receive an email notification when they appear as a featured offer in the League of Legends Mythic Shop.',
    },
    {
        title: 'Do Mythic Shop skins come back?',
        content:
            'Some Mythic Shop skins return in future rotations, but availability is controlled by Riot Games and is not guaranteed. Certain Mythic and Prestige skins may only appear rarely.',
    },
    {
        title: 'Does the Mythic Shop include discounted skins?',
        content:
            'No. The Mythic Shop uses a separate system from League of Legends skin sales and does not typically include discounted skins. For discounts, check the current LoL skin sales rotation.',
    },
    {
        title: 'Do I need an account to track the Mythic Shop?',
        content:
            'No account is required to view the current Mythic Shop in League of Legends. An account is only needed if you want to wishlist items and get notifications when they return.',
    },
    {
        title: 'Where can I check the Mythic Shop today in LoL?',
        content:
            'You can check the featured offers in the League of Legends Mythic Shop on this page, including live Mythic skins and Prestige skins. Your personalized daily, weekly, and biweekly offers are shown in the League client.',
    },
];

const faqJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: mythicFAQs.map((faq) => ({
        '@type': 'Question',
        name: faq.title,
        acceptedAnswer: { '@type': 'Answer', text: faq.content },
    })),
});

export default function MythicShop() {
    const { canShowOffers, paused } = useMythicStatus();
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [mythicSales, setMythicSales] = useState<MythicSaleWithItemRecord[]>(
        [],
    );
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        if (!canShowOffers) return;
        let active = true;
        // Only fetch offers while the live-patch check permits tracking.
        async function fetchMythicSales() {
            setLoading(true);
            const { data, error } = await supabase
                .from('MythicSale')
                .select('*, CatalogItem(*)')
                .eq('IsActive', true);
            if (!active) return;
            if (error) {
                setErrorMsg('Failed to load mythic rotations.');
                setMythicSales([]);
            } else {
                setMythicSales(data || []);
            }
            setLoading(false);
        }
        fetchMythicSales();
        return () => {
            active = false;
        };
    }, [canShowOffers]);

    // Only featured offers are shared between players since Patch 26.22.
    const featured = useMemo(
        () =>
            mythicSales
                .filter((sale) => sale.Section === 'FEATURED')
                .sort(
                    (a, b) =>
                        new Date(b.SaleEndAt).getTime() -
                        new Date(a.SaleEndAt).getTime(),
                ),
        [mythicSales],
    );

    function renderSection(title: string, sales: MythicSaleWithItemRecord[]) {
        if (sales.length === 0) return null;
        const subtitle = getNextOfferEndLabel(sales);
        return (
            <div className="flex w-full flex-col items-center gap-4">
                <div className="mt-2 w-full text-center md:text-left">
                    <h2 className="text-3xl font-bold tracking-tight">
                        {title}
                    </h2>

                    {subtitle && (
                        <p className="text-muted-foreground mt-1 max-w-xl text-sm leading-6">
                            {subtitle}
                        </p>
                    )}
                </div>
                <div className="grid w-fit grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {sales.map((sale) => {
                        const item = sale.CatalogItem;
                        return (
                            <ItemCard
                                className="max-w-[250px]"
                                key={sale.OfferID}
                                name={item.Name}
                                itemType={item.ItemType}
                                imageUrl={item.ImageURL}
                                wishlisted={isWishlisted(item.ItemID)}
                                onToggleWishlist={() =>
                                    toggleWishlist(
                                        item.ItemID,
                                        item.Name,
                                        item.ItemType <= 6,
                                    )
                                }
                                sale={{
                                    SaleEndAt: calculateTimeUntilEnd(
                                        sale.SaleEndAt,
                                    ),
                                    SalePrice: sale.Price,
                                    Currency: sale.Currency,
                                }}
                            />
                        );
                    })}
                </div>
            </div>
        );
    }

    if (!canShowOffers)
        return (
            <>
                <title>
                    {paused
                        ? 'Mythic Shop Update | Rotations.lol'
                        : 'Mythic Shop Status | Rotations.lol'}
                </title>
                <meta
                    name="description"
                    content="Follow updates on Mythic Shop personalization and tracking availability."
                />
                <link rel="canonical" href="https://rotations.lol/mythic" />
                <MythicShopNotice />
            </>
        );

    let content: React.ReactNode;

    if (loading) {
        content = <FeaturedSkeleton />;
    } else if (errorMsg) {
        content = (
            <p className="text-foreground bg-destructive/30 border-destructive rounded border-2 p-2 text-sm">
                {errorMsg}
            </p>
        );
    } else {
        content = (
            <>
                {renderSection('Featured', featured)}
                {featured.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                        There are no featured Mythic Shop offers right now.
                    </p>
                )}
            </>
        );
    }

    return (
        <>
            <title>
                League of Legends Current Mythic Shop Rotation | Rotations.lol
            </title>

            <meta
                name="description"
                content="View the featured offers in the current League of Legends Mythic Shop, including Mythic skins, Prestige skins, chromas, and other limited-time content."
            />

            <link rel="canonical" href="https://rotations.lol/mythic" />

            <meta
                property="og:title"
                content="League of Legends Current Mythic Shop Rotation"
            />
            <meta
                property="og:description"
                content="Track the current League of Legends Mythic Shop rotation."
            />
            <meta property="og:type" content="website" />
            <meta property="og:url" content="https://rotations.lol/mythic" />

            <meta name="twitter:card" content="summary_large_image" />
            <meta
                name="twitter:title"
                content="League of Legends Current Mythic Shop Rotation"
            />
            <meta
                name="twitter:description"
                content="Track the current League of Legends Mythic Shop rotation."
            />

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: faqJsonLd }}
            />

            <div className="flex flex-col items-center gap-6 py-4 pb-0">
                <PageTitle
                    title="Current League of Legends Mythic Shop Rotation"
                    description="View the featured offers in the current League of Legends
                    Mythic Shop, including Mythic skins, Prestige skins, chromas,
                    and other limited-time content. Featured offers are the same
                    for every player, and this page updates automatically so you
                    can track them and wishlist the items you want to watch."
                />
                {content}
                <section
                    aria-labelledby="personalized-rotations"
                    className="border-chart-5/30 bg-chart-5/5 w-full max-w-3xl rounded-xl border p-6"
                >
                    <h2
                        id="personalized-rotations"
                        className="text-xl font-bold tracking-tight"
                    >
                        Why daily and weekly rotations are not listed
                    </h2>
                    <p className="text-muted-foreground mt-3 text-sm leading-6">
                        Since Patch 26.22, Riot personalizes the daily, weekly,
                        and biweekly Mythic Shop rotations for each player, so
                        no single list is accurate for everyone. Rotations.lol
                        tracks the featured offers, which every player sees. If
                        Riot makes the rotations shared again, we will track
                        them again. You can check your own rotations in the
                        Mythic Shop in the League client.
                    </p>
                </section>
            </div>

            <div className="mx-auto mt-6 w-full max-w-3xl rounded-lg">
                <p className="text-muted-foreground mb-4 text-center text-sm">
                    Eyeing an Exalted skin? Work out the real cost with the{' '}
                    <NavLink
                        to="/sanctum-calculator"
                        className="text-primary underline underline-offset-4"
                    >
                        Sanctum pity calculator
                    </NavLink>
                    .
                </p>
                <FAQAccordion FAQs={mythicFAQs} />
            </div>
        </>
    );
}
function FeaturedSkeleton() {
    return (
        <div className="flex w-full flex-col items-center gap-4">
            <div className="flex flex-col items-center gap-2">
                <h2 className="text-2xl font-semibold">Featured</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 20 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-muted h-[330px] w-[250px] animate-pulse rounded-lg"
                    />
                ))}
            </div>
        </div>
    );
}
