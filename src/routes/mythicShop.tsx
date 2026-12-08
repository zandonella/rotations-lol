import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { LuCalendarClock, LuDices, LuUsers } from 'react-icons/lu';
import supabase from '../lib/supabase.ts';
import type { MythicSaleWithItemRecord } from '@/lib/types';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import { absoluteUrl, soonestEnd } from '@/lib/utils.ts';
import { itemPath } from '@/content/items';
import { useWishlist } from '@/providers/WishlistContext.tsx';
import { useNow } from '@/hooks/useNow';
import { PAGES, pageUrl } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import {
    CardStack,
    CountdownChip,
    EmptyState,
    ErrorNotice,
    SectionHeader,
} from '@/components/Section';
import MEIcon from '@/assets/MEIcon.png';
import WishlistButton from '@/components/WishlistButton';
import CrossLink from '@/components/CrossLink';

const page = PAGES.mythic;

export default function MythicShop() {
    const { isWishlisted, toggleWishlist } = useWishlist();
    const now = useNow();
    const [mythicSales, setMythicSales] = useState<MythicSaleWithItemRecord[]>(
        [],
    );
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    function retry() {
        setLoading(true);
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
        let active = true;
        async function fetchMythicSales() {
            const { data, error } = await supabase
                .from('MythicSale')
                .select('*, CatalogItem(*)')
                .eq('IsActive', true)
                .eq('Section', 'FEATURED');
            if (!active) return;
            if (error) {
                setErrorMsg(
                    'The Mythic Shop could not be loaded right now. Please try again in a moment.',
                );
                setMythicSales([]);
            } else {
                setErrorMsg(null);
                setMythicSales((data || []) as MythicSaleWithItemRecord[]);
            }
            setLoading(false);
        }
        fetchMythicSales();
        return () => {
            active = false;
        };
    }, [reloadKey]);

    // Featured offers each end on their own date, so only offers that are
    // still running count and the countdown follows the soonest one.
    const featured = useMemo(
        () =>
            mythicSales
                .filter((sale) => Date.parse(sale.SaleEndAt) > now)
                .sort(
                    (a, b) =>
                        b.Price - a.Price ||
                        a.CatalogItem.Name.localeCompare(b.CatalogItem.Name),
                ),
        [mythicSales, now],
    );
    const endsAt = soonestEnd(featured);

    const itemList = useMemo(
        () => ({
            '@type': 'ItemList',
            '@id': `${pageUrl(page)}#current-rotation`,
            name: 'Featured League of Legends Mythic Shop offers',
            numberOfItems: featured.length,
            itemListElement: featured.slice(0, 30).map((sale, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: sale.CatalogItem.Name,
                image: absoluteUrl(sale.CatalogItem.ImageURL),
            })),
        }),
        [featured],
    );

    function toggle(sale: MythicSaleWithItemRecord) {
        const item = sale.CatalogItem;
        toggleWishlist(item.ItemID, item.Name, item.ItemType <= 6);
    }

    let content: React.ReactNode;

    if (loading) {
        content = <ItemGridSkeleton count={5} />;
    } else if (errorMsg) {
        content = <ErrorNotice message={errorMsg} onRetry={retry} />;
    } else if (featured.length === 0) {
        content = (
            <EmptyState
                icon={<LuCalendarClock className="size-6" />}
                title="No featured Mythic Shop offers right now"
            >
                <p>
                    There are no featured Mythic Shop offers live at the moment.
                    This page updates automatically when Riot adds a new
                    featured offer, so check back soon.
                </p>
            </EmptyState>
        );
    } else {
        content = (
            <section
                id="featured"
                aria-labelledby="featured-title"
                className="flex flex-col gap-5"
            >
                <SectionHeader
                    title={<span id="featured-title">Featured offers</span>}
                    count={featured.length}
                    subtitle="Featured offers are the same for every player and each one ends on its own date."
                    action={
                        endsAt && <CountdownChip endsAt={endsAt} now={now} />
                    }
                />
                {featured.length <= 2 ? (
                    <div className="grid gap-4 md:grid-cols-2">
                        {featured.map((sale) => (
                            <SpotlightCard
                                key={sale.OfferID}
                                sale={sale}
                                now={now}
                                wishlisted={isWishlisted(
                                    sale.CatalogItem.ItemID,
                                )}
                                onToggleWishlist={() => toggle(sale)}
                            />
                        ))}
                    </div>
                ) : (
                    <ItemGrid>
                        {featured.map((sale, i) => {
                            const item = sale.CatalogItem;
                            return (
                                <ItemCard
                                    key={sale.OfferID}
                                    name={item.Name}
                                    itemType={item.ItemType}
                                    imageUrl={item.ImageURL}
                                    href={itemPath(item)}
                                    subtitle={sale.IsBundle ? 'Bundle' : null}
                                    wishlisted={isWishlisted(item.ItemID)}
                                    onToggleWishlist={() => toggle(sale)}
                                    now={now}
                                    priority={i < 4}
                                    sale={{
                                        endsAt: sale.SaleEndAt,
                                        price: sale.Price,
                                        currency: sale.Currency,
                                    }}
                                />
                            );
                        })}
                    </ItemGrid>
                )}
            </section>
        );
    }

    return (
        <>
            <Seo page={page} jsonLd={[itemList]} />

            <PageHeader page={page} />

            <div className="mt-8 flex flex-col gap-16">
                {content}

                <AdSlot placement="content" />

                <section
                    aria-labelledby="personalized-rotations"
                    className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-6 sm:p-8"
                >
                    <h2
                        id="personalized-rotations"
                        className="flex items-center gap-2 text-2xl font-bold tracking-tight"
                    >
                        <LuUsers className="text-mythic size-6 shrink-0" />
                        Why daily and weekly rotations are not listed
                    </h2>
                    <p className="text-muted-foreground max-w-3xl leading-7">
                        Since Patch 26.22, Riot personalizes the daily, weekly,
                        and biweekly Mythic Shop rotations for each player. Two
                        players can see different offers on the same day, so no
                        single list is accurate for everyone.
                    </p>
                    <p className="text-muted-foreground max-w-3xl leading-7">
                        Rotations.lol tracks the featured offers, which every
                        player sees. If Riot makes those listings shared again,
                        rotation tracking will return. You can check your own
                        daily, weekly, and biweekly rotations in the Mythic Shop
                        tab of the League client.
                    </p>
                </section>

                <CardStack>
                    <WishlistCta
                        location="mythic"
                        title="Get an email when a Mythic skin comes back"
                        body="Add the skins you are waiting for to your wishlist. When one of them returns as a featured Mythic Shop offer, we send you an email."
                    />

                    <CrossLink
                        to="/sanctum-calculator"
                        icon={<LuDices className="size-5" />}
                        title="Sanctum rotation and pity calculator"
                        body="See the current Sanctum banners and how much RP it takes to reach the guaranteed reward."
                    />

                    <SupportCard location="mythic" />
                </CardStack>

                <FAQSection FAQs={page.faqs} title="Mythic Shop FAQ" />
            </div>
        </>
    );
}

function SpotlightCard({
    sale,
    now,
    wishlisted,
    onToggleWishlist,
}: {
    sale: MythicSaleWithItemRecord;
    now: number;
    wishlisted: boolean;
    onToggleWishlist: () => void;
}) {
    const item = sale.CatalogItem;
    return (
        <article className="border-border bg-card hover:border-mythic/50 relative flex overflow-hidden rounded-2xl border transition-colors">
            <div className="relative aspect-square w-36 shrink-0 sm:w-52">
                <img
                    src={item.ImageURL}
                    alt={item.Name}
                    width={380}
                    height={380}
                    fetchPriority="high"
                    className="size-full object-cover"
                />
                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={item.ItemType}
                    itemName={item.Name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-2 right-2 z-10"
                />
            </div>
            <div className="flex min-w-0 flex-col justify-center gap-2 p-4 sm:p-6">
                <h3 className="text-lg leading-tight font-bold sm:text-2xl">
                    <Link
                        to={itemPath(item)}
                        className="outline-none after:absolute after:inset-0"
                    >
                        {item.Name}
                    </Link>
                </h3>
                {sale.IsBundle && (
                    <p className="text-muted-foreground text-sm">Bundle</p>
                )}
                <p className="text-mythic flex items-center gap-1.5 text-lg font-bold tabular-nums">
                    <img src={MEIcon} alt="Mythic Essence" className="size-5" />
                    {sale.Price.toLocaleString('en-US')}
                </p>
                <CountdownChip
                    endsAt={sale.SaleEndAt}
                    now={now}
                    className="w-fit"
                />
            </div>
        </article>
    );
}
