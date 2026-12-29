import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { LuHeart } from 'react-icons/lu';
import supabase from '@/lib/supabase';
import type { CatalogItemRecord } from '@/lib/types';
import { calculateTimeUntilEnd, cn } from '@/lib/utils';
import { prerenderedContent } from '@/lib/staticPage';
import { currencyDisplay } from '@/lib/currency';
import {
    ITEM_TYPES,
    formatDateRange,
    historyRows,
    itemPage,
    itemPath,
    parseItemPath,
    usualPrice,
    type HistoryRow,
    type ItemFacts,
} from '@/content/items';
import { useNow } from '@/hooks/useNow';
import { useActiveSales, type ActiveSale } from '@/hooks/useActiveSales';
import { useHoldAds } from '@/hooks/useAdHold';
import { useWishlist } from '@/providers/WishlistContext';
import Seo from '@/components/Seo';
import { Breadcrumbs } from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import ItemCard, { ItemGrid } from '@/components/itemCard';
import { FAQSection } from '@/components/FAQAccordion';
import { ErrorNotice, SectionHeader } from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import NotFound from '@/routes/NotFound';

// Columns for the item cards in the related grids.
const CARD_FIELDS =
    'ItemID, ItemType, RiotItemID, Name, ImageURL, ChampionID, Skinline(Name)';

// The history table starts collapsed after this many rows.
const HISTORY_PREVIEW = 12;

// How a history row reads inside a sentence.
const WHERE_IN_SENTENCE: Record<string, string> = {
    'Weekly skin sale': 'the weekly skin sale',
    'Limited sale': 'a limited sale',
    'Blue Essence Emporium': 'the Blue Essence Emporium',
    'Mythic Shop': 'the Mythic Shop',
    Sanctum: 'a Sanctum banner',
};

function lastOfferSentence(row: HistoryRow) {
    const range = formatDateRange(row.start, row.end);
    const when = range.includes(' to ') ? `from ${range}` : `on ${range}`;
    const where = WHERE_IN_SENTENCE[row.where] ?? row.where;
    return `The last offer we recorded was in ${where} ${when}.`;
}

type RelatedItem = CatalogItemRecord & { ChampionID: number | null };

type ItemRow = {
    ItemID: string;
    ItemType: number;
    RiotItemID: number;
    Name: string;
    ImageURL: string;
    ChampionID: number | null;
    SkinlineID: number | null;
    ParentItemID: string | null;
    Champion: { id: number; Name: string } | null;
    Skinline: {
        id: number;
        Name: string | null;
        Universe: { Name: string } | null;
    } | null;
};

type LoadedItem = {
    facts: ItemFacts;
    record: CatalogItemRecord;
    parent: RelatedItem | null;
    // A skin's chromas, or the other chromas of a chroma's skin.
    chromas: RelatedItem[];
    championSkins: RelatedItem[];
    skinlineItems: RelatedItem[];
};

type LoadResult =
    | { status: 'ready'; data: LoadedItem }
    | { status: 'missing' }
    | { status: 'error' };

async function loadItem(
    itemType: number,
    riotItemID: number,
): Promise<LoadResult> {
    const { data, error } = await supabase
        .from('CatalogItem')
        .select(
            'ItemID, ItemType, RiotItemID, Name, ImageURL, ChampionID, SkinlineID, ParentItemID, Champion(id, Name), Skinline(id, Name, Universe(Name))',
        )
        .eq('ItemType', itemType)
        .eq('RiotItemID', riotItemID)
        .maybeSingle();
    if (error) return { status: 'error' };
    if (!data) return { status: 'missing' };

    const row = data as unknown as ItemRow;
    // Every item that is not a chroma points at itself.
    const parentID =
        row.ParentItemID && row.ParentItemID !== row.ItemID
            ? row.ParentItemID
            : null;
    const chromaOf = row.ItemType === 1 ? row.ItemID : parentID;
    const none = Promise.resolve({ data: [], error: null });

    const [
        sales,
        mythic,
        sanctum,
        parent,
        chromas,
        championSkins,
        skinlineItems,
    ] = await Promise.all([
        supabase
            .from('CatalogSale')
            .select(
                'SaleStartAt, SaleEndAt, SalePrice, NormalPrice, PercentOff, Currency, Limited',
            )
            .eq('ItemType', row.ItemType)
            .eq('RiotItemID', row.RiotItemID)
            .order('SaleStartAt', { ascending: false }),
        supabase
            .from('MythicSale')
            .select('SaleStartAt, SaleEndAt, Price, Section, IsBundle')
            .or(
                `PrimaryItemID.eq.${row.ItemID},IncludedItems.cs.{${row.ItemID}}`,
            )
            .order('SaleStartAt', { ascending: false }),
        supabase
            .from('SanctumSale')
            .select('SaleStartAt, SaleEndAt, Rarity')
            .eq('ItemType', row.ItemType)
            .eq('RiotItemID', row.RiotItemID)
            .order('SaleStartAt', { ascending: false }),
        parentID
            ? supabase
                  .from('CatalogItem')
                  .select(CARD_FIELDS)
                  .eq('ItemID', parentID)
                  .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        chromaOf
            ? supabase
                  .from('CatalogItem')
                  .select(CARD_FIELDS)
                  .eq('ItemType', 2)
                  .eq('ParentItemID', chromaOf)
                  .neq('ItemID', row.ItemID)
                  .order('Name')
            : none,
        row.ChampionID && row.ItemType <= 2
            ? supabase
                  .from('CatalogItem')
                  .select(CARD_FIELDS)
                  .eq('ItemType', 1)
                  .eq('ChampionID', row.ChampionID)
                  .neq('ItemID', row.ItemID)
                  .order('RiotItemID', { ascending: false })
                  .limit(80)
            : none,
        row.SkinlineID && row.ItemType !== 2
            ? supabase
                  .from('CatalogItem')
                  .select(CARD_FIELDS)
                  .eq('ItemType', 1)
                  .eq('SkinlineID', row.SkinlineID)
                  .neq('ItemID', row.ItemID)
                  .order('RiotItemID', { ascending: false })
                  .limit(40)
            : none,
    ]);

    // Without the full history the page copy would claim the item was never
    // on sale, so a failed history request fails the whole page.
    if (sales.error || mythic.error || sanctum.error) return { status: 'error' };

    const parentItem = (parent.data as RelatedItem | null) ?? null;
    const chromaItems = (chromas.data as RelatedItem[] | null) ?? [];
    const facts: ItemFacts = {
        item: {
            ItemID: row.ItemID,
            ItemType: row.ItemType,
            RiotItemID: row.RiotItemID,
            Name: row.Name,
            ImageURL: row.ImageURL,
        },
        champion: row.Champion,
        skinline:
            row.Skinline?.Name != null
                ? { id: row.Skinline.id, Name: row.Skinline.Name }
                : null,
        universe: row.Skinline?.Universe?.Name ?? null,
        parent: parentItem,
        chromaCount: row.ItemType === 1 ? chromaItems.length : 0,
        sales: (sales.data as ItemFacts['sales'] | null) ?? [],
        mythic: (mythic.data as ItemFacts['mythic'] | null) ?? [],
        sanctum: (sanctum.data as ItemFacts['sanctum'] | null) ?? [],
    };

    return {
        status: 'ready',
        data: {
            facts,
            record: {
                ItemID: row.ItemID,
                ItemType: row.ItemType,
                RiotItemID: row.RiotItemID,
                Name: row.Name,
                ImageURL: row.ImageURL,
            },
            parent: parentItem,
            chromas: chromaItems,
            championSkins:
                (championSkins.data as RelatedItem[] | null) ?? [],
            // Skins for the same champion are already listed above.
            skinlineItems: (
                (skinlineItems.data as RelatedItem[] | null) ?? []
            ).filter(
                (item) =>
                    !row.ChampionID || item.ChampionID !== row.ChampionID,
            ),
        },
    };
}

export default function ItemPage() {
    const { pathname, search } = useLocation();
    const parsed = parseItemPath(pathname);
    const key = parsed ? `${parsed.itemType}:${parsed.riotItemID}` : null;

    const [loaded, setLoaded] = useState<{
        key: string;
        result: LoadResult;
    } | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!parsed) return;
        let cancelled = false;
        const requestKey = `${parsed.itemType}:${parsed.riotItemID}`;
        loadItem(parsed.itemType, parsed.riotItemID).then((result) => {
            if (!cancelled) setLoaded({ key: requestKey, result });
        });
        return () => {
            cancelled = true;
        };
        // `key` covers both parsed values.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, reloadKey]);

    const result = loaded && loaded.key === key ? loaded.result : null;
    useHoldAds(result?.status !== 'ready');

    if (!parsed || result?.status === 'missing') return <NotFound />;

    if (result?.status === 'error') {
        // Keep the prerendered copy of the item on screen. Without it every
        // item page that fails to load looks the same to visitors and to
        // Google, which then drops them all as duplicates.
        const content = prerenderedContent(pathname);
        return (
            <div className="flex flex-col gap-8 py-10">
                {!content && (
                    <>
                        <title>Item | Rotations.lol</title>
                        <meta name="robots" content="noindex, follow" />
                    </>
                )}
                <ErrorNotice
                    message="This item did not load. Check your connection and try again."
                    onRetry={() => {
                        setLoaded(null);
                        setReloadKey((value) => value + 1);
                    }}
                />
                {content && (
                    <div
                        className="prerender"
                        // The reveal delay and page margins only suit the
                        // first paint, before React mounts.
                        style={{ animation: 'none', margin: 0, padding: 0 }}
                        // Our own build output, already escaped there.
                        dangerouslySetInnerHTML={{ __html: content }}
                    />
                )}
            </div>
        );
    }

    if (!result) return <ItemPageSkeleton />;

    const canonical = itemPath(result.data.record);
    if (pathname.replace(/\/+$/, '') !== canonical) {
        return <Navigate to={`${canonical}${search}`} replace />;
    }

    return <ItemDetails data={result.data} />;
}

function ItemDetails({ data }: { data: LoadedItem }) {
    const { facts, record, parent, chromas, championSkins, skinlineItems } =
        data;
    const now = useNow();
    const saleItems = useMemo(
        () => [
            record,
            ...chromas,
            ...(facts.champion ? championSkins : []),
            ...(facts.skinline ? skinlineItems : []),
        ],
        [
            record,
            chromas,
            championSkins,
            skinlineItems,
            facts.champion,
            facts.skinline,
        ],
    );
    const { findSale } = useActiveSales(saleItems);
    const { isWishlisted, toggleWishlist } = useWishlist();

    const page = useMemo(() => itemPage(facts), [facts]);
    const rows = useMemo(() => historyRows(facts), [facts]);
    const type = ITEM_TYPES[record.ItemType] ?? ITEM_TYPES[1];
    const price = usualPrice(facts);
    const liveSale = findSale(record);
    const liveSanctum = facts.sanctum.find(
        (banner) =>
            Date.parse(banner.SaleStartAt) <= now &&
            now < Date.parse(banner.SaleEndAt),
    );

    function card(item: RelatedItem, index: number) {
        return (
            <ItemCard
                key={item.ItemID}
                name={item.Name}
                itemType={item.ItemType}
                imageUrl={item.ImageURL}
                href={itemPath(item)}
                subtitle={item.ItemType === 1 ? item.Skinline?.Name : null}
                wishlisted={isWishlisted(item.ItemID)}
                onToggleWishlist={() =>
                    toggleWishlist(
                        item.ItemID,
                        item.Name,
                        item.ItemType <= 6,
                    )
                }
                sale={findSale(item)}
                highlightSale
                now={now}
                priority={index < 5}
            />
        );
    }

    const details: { label: string; value: React.ReactNode }[] = [
        { label: 'Type', value: type.label },
    ];
    if (parent) {
        details.push({
            label: 'Chroma for',
            value: (
                <Link to={itemPath(parent)} className="hover:underline">
                    {parent.Name}
                </Link>
            ),
        });
    }
    if (facts.champion) {
        details.push({
            label: 'Champion',
            value: (
                <Link
                    to={`/catalog?champion=${facts.champion.id}`}
                    className="hover:underline"
                >
                    {facts.champion.Name}
                </Link>
            ),
        });
    }
    if (facts.skinline) {
        details.push({
            label: 'Skinline',
            value: (
                <Link
                    to={`/catalog?skinline=${facts.skinline.id}`}
                    className="hover:underline"
                >
                    {facts.skinline.Name}
                </Link>
            ),
        });
    }
    if (facts.universe && facts.universe !== facts.skinline?.Name) {
        details.push({ label: 'Universe', value: facts.universe });
    }
    if (price !== null) {
        details.push({
            label: 'Usual price',
            value: `${price.toLocaleString('en-US')} RP`,
        });
    }
    if (record.ItemType === 1) {
        details.push({ label: 'Chromas', value: String(chromas.length) });
    }

    return (
        <div className="flex flex-col">
            <Seo
                page={page}
                image={page.image ?? undefined}
                imageAlt={record.Name}
                smallImage
            />

            <header className="border-border/70 border-b pt-4 pb-8 sm:pt-6 sm:pb-10">
                <Breadcrumbs page={page} />
                <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
                    <div className="border-border bg-muted mx-auto aspect-square w-full max-w-[360px] overflow-hidden rounded-2xl border sm:mx-0">
                        {page.image && (
                            <img
                                src={page.image}
                                alt={record.Name}
                                width={360}
                                height={360}
                                fetchPriority="high"
                                className="size-full object-cover"
                            />
                        )}
                    </div>
                    <div className="flex min-w-0 flex-col gap-6">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                                {page.h1}
                            </h1>
                            <p className="text-muted-foreground mt-3 max-w-2xl leading-7">
                                {page.intro}
                            </p>
                        </div>
                        <StatusPanel
                            sale={liveSale}
                            sanctumEndsAt={liveSanctum?.SaleEndAt}
                            lastRow={rows[0]}
                            now={now}
                        />
                        <WishlistAction
                            itemType={record.ItemType}
                            wishlisted={isWishlisted(record.ItemID)}
                            onToggle={() =>
                                toggleWishlist(
                                    record.ItemID,
                                    record.Name,
                                    record.ItemType <= 6,
                                )
                            }
                        />
                        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                            {details.map((fact) => (
                                <div key={fact.label} className="min-w-0">
                                    <dt className="text-muted-foreground">
                                        {fact.label}
                                    </dt>
                                    <dd className="truncate font-semibold">
                                        {fact.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>
            </header>

            <div className="flex flex-col gap-16 pt-10">
                <HistorySection rows={rows} name={record.Name} />

                <AdSlot placement="content" />

                {chromas.length > 0 && (
                    <section className="flex flex-col gap-5">
                        <SectionHeader
                            title={
                                record.ItemType === 1
                                    ? `${record.Name} chromas`
                                    : `Other ${parent?.Name ?? ''} chromas`
                            }
                            count={chromas.length}
                        />
                        <ItemGrid>{chromas.map(card)}</ItemGrid>
                    </section>
                )}

                {championSkins.length > 0 && facts.champion && (
                    <section className="flex flex-col gap-5">
                        <SectionHeader
                            title={`More ${facts.champion.Name} skins`}
                            count={championSkins.length}
                        />
                        <ItemGrid>{championSkins.map(card)}</ItemGrid>
                    </section>
                )}

                {skinlineItems.length > 0 && facts.skinline && (
                    <section className="flex flex-col gap-5">
                        <SectionHeader
                            title={`More ${facts.skinline.Name} skins`}
                        />
                        <ItemGrid>{skinlineItems.map(card)}</ItemGrid>
                    </section>
                )}

                {page.faqs && page.faqs.length > 0 && (
                    <FAQSection
                        FAQs={page.faqs}
                        title={`${record.Name} FAQ`}
                    />
                )}
            </div>
        </div>
    );
}

function StatusPanel({
    sale,
    sanctumEndsAt,
    lastRow,
    now,
}: {
    sale: ActiveSale | undefined;
    sanctumEndsAt: string | undefined;
    lastRow: HistoryRow | undefined;
    now: number;
}) {
    if (sale) {
        const mythic = sale.source === 'mythic';
        const currency = currencyDisplay(sale.currency);
        return (
            <div
                className={cn(
                    'bg-card rounded-xl border p-5',
                    mythic ? 'border-mythic/70' : 'border-primary/80',
                )}
            >
                <p
                    className={cn(
                        'text-sm font-semibold',
                        mythic ? 'text-mythic' : 'text-highlight',
                    )}
                >
                    {mythic ? 'In the Mythic Shop now' : 'On sale now'}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex items-center gap-2">
                        <img
                            src={currency.icon}
                            alt={currency.label}
                            width={20}
                            height={20}
                            className="size-5"
                        />
                        <span
                            className={cn(
                                'text-2xl font-bold tabular-nums',
                                currency.text,
                            )}
                        >
                            {sale.price.toLocaleString('en-US')}
                        </span>
                    </span>
                    {sale.normalPrice !== undefined &&
                        sale.normalPrice > sale.price && (
                            <span className="text-muted-foreground tabular-nums line-through">
                                {sale.normalPrice.toLocaleString('en-US')}
                            </span>
                        )}
                    {!!sale.percentOff && (
                        <span className="bg-primary text-primary-foreground rounded px-1.5 py-px text-sm font-bold tabular-nums">
                            -{sale.percentOff}%
                        </span>
                    )}
                </div>
                <p className="text-muted-foreground mt-2 text-sm">
                    {sale.endsAt &&
                        `Ends in ${calculateTimeUntilEnd(sale.endsAt, now)}. `}
                    <Link
                        to={mythic ? '/mythic' : '/sales'}
                        className="text-foreground font-semibold hover:underline"
                    >
                        {mythic ? 'Open the Mythic Shop' : 'See the full sale'}
                    </Link>
                </p>
            </div>
        );
    }

    if (sanctumEndsAt) {
        return (
            <div className="border-mythic/70 bg-card rounded-xl border p-5">
                <p className="text-mythic text-sm font-semibold">
                    Featured in the Sanctum now
                </p>
                <p className="text-muted-foreground mt-2 text-sm">
                    The banner ends in{' '}
                    {calculateTimeUntilEnd(sanctumEndsAt, now)}.{' '}
                    <Link
                        to="/sanctum-calculator"
                        className="text-foreground font-semibold hover:underline"
                    >
                        Check the pity calculator
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <div className="border-border bg-card rounded-xl border p-5">
            <p className="font-semibold">Not on sale right now</p>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
                {lastRow
                    ? lastOfferSentence(lastRow)
                    : 'We have not recorded it in a sale yet.'}{' '}
                Add it to your wishlist to get an email when it is offered
                again.
            </p>
        </div>
    );
}

function WishlistAction({
    itemType,
    wishlisted,
    onToggle,
}: {
    itemType: number;
    wishlisted: boolean;
    onToggle: () => void;
}) {
    if (itemType > 6) {
        return (
            <p className="text-muted-foreground text-sm">
                Titles never appear in the rotations we track, so they cannot
                be added to a wishlist.
            </p>
        );
    }

    return (
        <div>
            <Button
                size="lg"
                variant={wishlisted ? 'outline' : 'default'}
                className="cursor-pointer font-semibold"
                aria-pressed={wishlisted}
                onClick={onToggle}
            >
                <LuHeart
                    className={cn('size-4', wishlisted && 'fill-current')}
                    aria-hidden
                />
                {wishlisted ? 'On your wishlist' : 'Add to wishlist'}
            </Button>
        </div>
    );
}

function HistorySection({ rows, name }: { rows: HistoryRow[]; name: string }) {
    const [expanded, setExpanded] = useState(false);
    const visible = expanded ? rows : rows.slice(0, HISTORY_PREVIEW);

    return (
        <section className="flex flex-col gap-5">
            <SectionHeader
                title={`${name} sale history`}
                count={rows.length}
                subtitle="Every skin sale, Mythic Shop offer, and Sanctum banner Rotations.lol has recorded for this item, newest first. Offers from before we started tracking are not included."
            />
            {rows.length === 0 ? (
                <p className="border-border bg-card text-muted-foreground rounded-xl border p-5 text-sm">
                    No offers recorded yet.
                </p>
            ) : (
                <div className="border-border bg-card overflow-hidden rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="text-muted-foreground border-border border-b">
                            <tr>
                                <th scope="col" className="px-4 py-3 font-medium">
                                    Dates
                                </th>
                                <th scope="col" className="px-4 py-3 font-medium">
                                    Where
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right font-medium"
                                >
                                    Price
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {visible.map((row, index) => (
                                <HistoryTableRow
                                    key={`${row.start}-${row.where}-${index}`}
                                    row={row}
                                />
                            ))}
                        </tbody>
                    </table>
                    {rows.length > HISTORY_PREVIEW && (
                        <div className="border-border border-t p-3 text-center">
                            <Button
                                variant="ghost"
                                className="cursor-pointer"
                                onClick={() => setExpanded((value) => !value)}
                            >
                                {expanded
                                    ? 'Show fewer'
                                    : `Show all ${rows.length} offers`}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

function HistoryTableRow({ row }: { row: HistoryRow }) {
    const currency = row.currency ? currencyDisplay(row.currency) : null;
    return (
        <tr>
            <td className="px-4 py-3 align-top whitespace-nowrap tabular-nums">
                {formatDateRange(row.start, row.end)}
            </td>
            <td className="px-4 py-3 align-top">
                <span className="font-medium">{row.where}</span>
                {row.detail && (
                    <span className="text-muted-foreground block text-xs">
                        {row.detail}
                    </span>
                )}
            </td>
            <td className="px-4 py-3 text-right align-top tabular-nums">
                {currency && row.price !== null ? (
                    <span className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                            <img
                                src={currency.icon}
                                alt={currency.label}
                                width={16}
                                height={16}
                                className="size-4"
                            />
                            {row.price.toLocaleString('en-US')}
                        </span>
                        {row.percentOff !== null && (
                            <span className="text-highlight text-xs font-bold">
                                -{row.percentOff}%
                            </span>
                        )}
                    </span>
                ) : (
                    <span className="text-muted-foreground">
                        Sanctum pulls
                    </span>
                )}
            </td>
        </tr>
    );
}

function ItemPageSkeleton() {
    return (
        <div className="pt-4 pb-8 sm:pt-6" aria-busy>
            <Skeleton className="h-4 w-48" />
            <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
                <Skeleton className="mx-auto aspect-square w-full max-w-[360px] rounded-2xl sm:mx-0" />
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-10 w-3/4" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-24 w-full rounded-xl" />
                    <Skeleton className="h-11 w-40" />
                </div>
            </div>
        </div>
    );
}
