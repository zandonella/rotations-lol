import { useEffect, useMemo, useState } from 'react';
import { LuHeart, LuTrophy } from 'react-icons/lu';
import supabase from '@/lib/supabase';
import type { CatalogItemRecord, TopWishlistedRecord } from '@/lib/types';
import { absoluteUrl, cn } from '@/lib/utils';
import { itemPath } from '@/content/items';
import { useWishlist } from '@/providers/WishlistContext';
import { useActiveSales } from '@/hooks/useActiveSales';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import AdSlot from '@/components/AdSlot';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import {
    CardStack,
    EmptyState,
    ErrorNotice,
    SectionHeader,
} from '@/components/Section';

const page = PAGES.leaderboard;
const LEADERBOARD_SIZE = 50;

type LeaderboardEntry = {
    rank: number;
    wishlistCount: number;
    item: CatalogItemRecord;
};

const RANK_STYLES: Record<number, string> = {
    1: 'text-amber-500 dark:text-amber-400',
    2: 'text-slate-500 dark:text-slate-300',
    3: 'text-orange-600 dark:text-orange-400',
};

export default function Leaderboard() {
    const now = useNow();
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const saleItems = useMemo(
        () => entries.map((entry) => entry.item),
        [entries],
    );
    const { findSale } = useActiveSales(saleItems);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    function retry() {
        setLoading(true);
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
        async function fetchLeaderboard() {
            const { data: topItems, error: rpcError } = await supabase.rpc(
                'get_top_wishlisted_items',
                { limit_count: LEADERBOARD_SIZE },
            );

            if (rpcError || !topItems) {
                setErrorMsg(
                    'We could not load the leaderboard. Please try again.',
                );
                setLoading(false);
                return;
            }

            const top = topItems as TopWishlistedRecord[];
            if (top.length === 0) {
                setErrorMsg(null);
                setEntries([]);
                setLoading(false);
                return;
            }

            const { data: items, error: itemsError } = await supabase
                .from('CatalogItem')
                .select('*, Champion(Name), Skinline(Name)')
                .in(
                    'ItemID',
                    top.map((entry) => entry.ItemID),
                );

            if (itemsError || !items) {
                setErrorMsg(
                    'We could not load the leaderboard. Please try again.',
                );
                setLoading(false);
                return;
            }

            const itemsByID = new Map(
                (items as CatalogItemRecord[]).map((item) => [
                    item.ItemID,
                    item,
                ]),
            );
            const built: LeaderboardEntry[] = [];
            for (const record of top) {
                const item = itemsByID.get(record.ItemID);
                if (!item) continue;
                built.push({
                    rank: built.length + 1,
                    wishlistCount: record.WishlistCount,
                    item,
                });
            }

            setErrorMsg(null);
            setEntries(built);
            setLoading(false);
        }
        fetchLeaderboard();
    }, [reloadKey]);

    const jsonLd = useMemo(
        () =>
            entries.length === 0
                ? []
                : [
                      {
                          '@type': 'ItemList',
                          name: 'Most wishlisted League of Legends skins',
                          itemListOrder:
                              'https://schema.org/ItemListOrderDescending',
                          numberOfItems: entries.length,
                          itemListElement: entries.map((entry) => ({
                              '@type': 'ListItem',
                              position: entry.rank,
                              name: entry.item.Name,
                              image: absoluteUrl(entry.item.ImageURL),
                          })),
                      },
                  ],
        [entries],
    );

    const onSaleCount = entries.filter((entry) => findSale(entry.item)).length;

    let content: React.ReactNode;
    if (loading) {
        content = <ItemGridSkeleton count={10} />;
    } else if (errorMsg) {
        content = <ErrorNotice message={errorMsg} onRetry={retry} />;
    } else if (entries.length === 0) {
        content = (
            <EmptyState
                icon={<LuTrophy className="size-6" />}
                title="Not enough wishlist data yet"
            >
                <p>
                    Check back soon once more players have built their
                    wishlists.
                </p>
            </EmptyState>
        );
    } else {
        content = (
            <ItemGrid>
                {entries.map((entry, index) => (
                    <ItemCard
                        key={entry.item.ItemID}
                        name={entry.item.Name}
                        itemType={entry.item.ItemType}
                        imageUrl={entry.item.ImageURL}
                        href={itemPath(entry.item)}
                        subtitle={entry.item.Skinline?.Name}
                        priority={index < 5}
                        now={now}
                        sale={findSale(entry.item)}
                        highlightSale
                        wishlisted={isWishlisted(entry.item.ItemID)}
                        onToggleWishlist={() =>
                            toggleWishlist(
                                entry.item.ItemID,
                                entry.item.Name,
                                entry.item.ItemType <= 6,
                            )
                        }
                        footer={
                            <div className="border-border flex items-center justify-between gap-2 border-t pt-2.5">
                                <span
                                    className={cn(
                                        'text-lg font-extrabold tabular-nums',
                                        RANK_STYLES[entry.rank] ??
                                            'text-muted-foreground',
                                    )}
                                >
                                    #{entry.rank}
                                </span>
                                <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                                    <LuHeart
                                        className="size-4 fill-current text-rose-500"
                                        aria-hidden
                                    />
                                    {entry.wishlistCount.toLocaleString(
                                        'en-US',
                                    )}{' '}
                                    <span className="text-muted-foreground font-normal">
                                        {entry.wishlistCount === 1
                                            ? 'wishlist'
                                            : 'wishlists'}
                                    </span>
                                </span>
                            </div>
                        }
                    />
                ))}
            </ItemGrid>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} jsonLd={jsonLd} />
            <PageHeader
                page={page}
                aside={
                    !loading &&
                    entries.length > 0 && (
                        <dl className="border-border bg-card grid grid-cols-2 gap-px overflow-hidden rounded-xl border">
                            <div className="bg-card px-5 py-4">
                                <dt className="text-muted-foreground text-xs">
                                    Wishlists for the top skin
                                </dt>
                                <dd className="text-2xl font-bold tabular-nums">
                                    {entries[0].wishlistCount.toLocaleString(
                                        'en-US',
                                    )}
                                </dd>
                            </div>
                            <div className="bg-card px-5 py-4">
                                <dt className="text-muted-foreground text-xs">
                                    On sale right now
                                </dt>
                                <dd className="text-2xl font-bold tabular-nums">
                                    {onSaleCount} of {entries.length}
                                </dd>
                            </div>
                        </dl>
                    )
                }
            />

            <section
                aria-label={`Top ${LEADERBOARD_SIZE} most wishlisted skins`}
                className="pt-8"
            >
                {content}
            </section>

            <div className="mt-16 flex flex-col gap-16">
                <AdSlot placement="content" />

                <section className="flex max-w-3xl flex-col gap-4">
                    <SectionHeader title="How this ranking works" />
                    <div className="text-muted-foreground space-y-4 leading-7">
                        <p>
                            Every skin, chroma, and cosmetic in the
                            Rotations.lol catalog can be wishlisted, and this
                            leaderboard counts how many players currently have
                            each item on their wishlist. The 50 items with the
                            most wishlists are ranked here, and the order
                            changes as players add and remove items.
                        </p>
                        <p>
                            Ownership and play rate stats measure what players
                            already have. Wishlist counts show what players want
                            to buy, so this list is a good guide to the skins
                            that sell fastest when they are discounted.
                        </p>
                        <p>
                            When a ranked item is in the current skin sale or
                            the Mythic Shop, its card is highlighted and shows
                            the price and how long the offer lasts.
                        </p>
                    </div>
                </section>

                <CardStack>
                    <WishlistCta
                        location="leaderboard"
                        title="Waiting for one of these skins?"
                        body="Add it to your wishlist and it counts toward this leaderboard. You also get an email when it shows up in a skin sale or the Mythic Shop."
                    />
                    <SupportCard location="leaderboard" />
                </CardStack>
                <FAQSection
                    FAQs={page.faqs}
                    title="Most wishlisted skins FAQ"
                />
            </div>
        </div>
    );
}
