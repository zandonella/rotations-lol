import { useCallback, useEffect, useMemo, useState } from 'react';
import { LuTag } from 'react-icons/lu';
import supabase from '../lib/supabase.ts';
import type { CatalogSaleWithItemRecord } from '@/lib/types';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import {
    absoluteUrl,
    calculateTimeUntilEnd,
    cn,
    formatLocalDateTime,
    formatLocalTime,
    soonestEnd,
} from '@/lib/utils.ts';
import { RIOT_TIME_ZONE, ROTATION_DAYS, nextReset } from '@/lib/schedule';
import { itemPath } from '@/content/items';
import { useWishlist } from '@/providers/WishlistContext.tsx';
import { useNow } from '@/hooks/useNow';
import { PAGES, pageUrl } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import JumpNav from '@/components/JumpNav';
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
import { Button } from '@/components/ui/button.tsx';

const page = PAGES.sales;
const PAGE_SIZE = 100;
const CATALOG_SALE_SELECT = '*, CatalogItem!inner(*, Skinline(*, Universe(*)))';

type SaleSectionId =
    | 'weekly'
    | 'limited'
    | 'chromas'
    | 'blueEssence'
    | 'otherItems';

type SortMode = 'default' | 'discount' | 'price';

type SaleSectionState = {
    sales: CatalogSaleWithItemRecord[];
    total: number;
    loading: boolean;
    loadingMore: boolean;
    error: string | null;
    blueEssence?: BlueEssencePagination;
};

type SaleSectionConfig = {
    id: SaleSectionId;
    title: string;
    subtitle: (endsAt: string | null) => string;
    sortSales: (
        sales: CatalogSaleWithItemRecord[],
    ) => CatalogSaleWithItemRecord[];
    // Label for the section's own default order in the sort picker.
    defaultSortLabel: string;
};

type BlueEssencePagination = {
    nonChromaLoaded: number;
    nonChromaTotal: number | null;
    chromaLoaded: number;
    chromaTotal: number | null;
};

type SaleSectionPage = {
    data: CatalogSaleWithItemRecord[];
    total: number;
    blueEssence?: BlueEssencePagination;
};

const saleSectionIds: SaleSectionId[] = [
    'weekly',
    'limited',
    'chromas',
    'blueEssence',
    'otherItems',
];

const initialSectionState: SaleSectionState = {
    sales: [],
    total: 0,
    loading: true,
    loadingMore: false,
    error: null,
};

const initialBlueEssencePagination: BlueEssencePagination = {
    nonChromaLoaded: 0,
    nonChromaTotal: null,
    chromaLoaded: 0,
    chromaTotal: null,
};

const initialSections = saleSectionIds.reduce(
    (sections, sectionId) => ({
        ...sections,
        [sectionId]: {
            ...initialSectionState,
            blueEssence:
                sectionId === 'blueEssence'
                    ? initialBlueEssencePagination
                    : undefined,
        },
    }),
    {} as Record<SaleSectionId, SaleSectionState>,
);

function weekday(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });
}

const SECTION_CONFIGS: SaleSectionConfig[] = [
    {
        id: 'weekly',
        title: 'Weekly skin sale',
        subtitle: (endsAt) =>
            endsAt
                ? `A new weekly LoL skin sale starts every ${weekday(endsAt)} at ${formatLocalTime(endsAt)}, shown in your time zone.`
                : 'The weekly LoL skin sale rotates every week.',
        sortSales: sortSalesBySkinlineAndName,
        defaultSortLabel: 'Skinline',
    },
    {
        id: 'limited',
        title: 'Limited time sales',
        subtitle: () =>
            'Special event discounts that run on their own schedule. Each card shows how long its offer lasts.',
        sortSales: sortSalesBySkinlineAndName,
        defaultSortLabel: 'Skinline',
    },
    {
        id: 'chromas',
        title: 'Chroma sales',
        subtitle: () => 'Discounted chromas for skins in the current sale.',
        sortSales: sortSalesByName,
        defaultSortLabel: 'Name',
    },
    {
        id: 'blueEssence',
        title: 'Blue Essence Emporium',
        subtitle: (endsAt) =>
            endsAt
                ? `Skins and chromas for Blue Essence instead of RP. The Emporium closes ${formatLocalDateTime(endsAt)}.`
                : 'Skins and chromas for Blue Essence instead of RP.',
        sortSales: sortBlueEssenceSales,
        defaultSortLabel: 'Featured',
    },
    {
        id: 'otherItems',
        title: 'Other items on sale',
        subtitle: () => 'Emotes, icons, wards, and other discounted cosmetics.',
        sortSales: sortSalesByName,
        defaultSortLabel: 'Name',
    },
];

export default function SkinSales() {
    const { isWishlisted, toggleWishlist } = useWishlist();
    const now = useNow();
    const [sections, setSections] =
        useState<Record<SaleSectionId, SaleSectionState>>(initialSections);
    const [sortModes, setSortModes] = useState<Record<SaleSectionId, SortMode>>(
        {
            weekly: 'default',
            limited: 'default',
            chromas: 'default',
            blueEssence: 'default',
            otherItems: 'default',
        },
    );

    const fetchSalesPage = useCallback(
        async (
            sectionId: SaleSectionId,
            from: number,
        ): Promise<SaleSectionPage> => {
            const to = from + PAGE_SIZE - 1;
            let query = supabase
                .from('CatalogSale')
                .select(CATALOG_SALE_SELECT, { count: 'exact' })
                .eq('IsActive', true);

            switch (sectionId) {
                case 'weekly':
                    query = query
                        .eq('Limited', false)
                        .neq('Currency', 'IP')
                        .eq('CatalogItem.ItemType', 1);
                    break;
                case 'limited':
                    query = query
                        .eq('Limited', true)
                        .neq('Currency', 'IP')
                        .eq('CatalogItem.ItemType', 1);
                    break;
                case 'chromas':
                    query = query
                        .neq('Currency', 'IP')
                        .eq('CatalogItem.ItemType', 2);
                    break;
                case 'otherItems':
                    query = query
                        .neq('Currency', 'IP')
                        .gt('CatalogItem.ItemType', 2);
                    break;
                case 'blueEssence':
                    break;
            }

            query = query
                .order('SaleEndAt', { ascending: true })
                .order('SaleID', { ascending: true });

            const { data, error, count } = await query.range(from, to);

            if (error) throw error;

            return {
                data: (data || []) as CatalogSaleWithItemRecord[],
                total: count || 0,
            } satisfies SaleSectionPage;
        },
        [],
    );

    const fetchBlueEssenceCount = useCallback(async (chroma: boolean) => {
        let query = supabase
            .from('CatalogSale')
            .select(CATALOG_SALE_SELECT, { count: 'exact', head: true })
            .eq('IsActive', true)
            .eq('Currency', 'IP');

        query = chroma
            ? query.eq('CatalogItem.ItemType', 2)
            : query.neq('CatalogItem.ItemType', 2);

        const { error, count } = await query;

        if (error) throw error;

        return count || 0;
    }, []);

    const fetchBlueEssenceItems = useCallback(
        async (chroma: boolean, from: number, limit: number) => {
            const to = from + limit - 1;
            let query = supabase
                .from('CatalogSale')
                .select(CATALOG_SALE_SELECT, { count: 'exact' })
                .eq('IsActive', true)
                .eq('Currency', 'IP');

            query = chroma
                ? query.eq('CatalogItem.ItemType', 2)
                : query.neq('CatalogItem.ItemType', 2);

            query = chroma
                ? query
                      .order('SalePrice', { ascending: false })
                      .order('CatalogItem(Name)', { ascending: true })
                      .order('SaleID', { ascending: true })
                : query
                      .order('SalePrice', { ascending: false })
                      .order('CatalogItem(ItemType)', { ascending: true })
                      .order('CatalogItem(Name)', { ascending: true })
                      .order('SaleID', { ascending: true });

            const { data, error, count } = await query.range(from, to);

            if (error) throw error;

            return {
                data: (data || []) as CatalogSaleWithItemRecord[],
                total: count || 0,
            };
        },
        [],
    );

    const fetchBlueEssencePage = useCallback(
        async (currentState: SaleSectionState): Promise<SaleSectionPage> => {
            const pagination = {
                ...initialBlueEssencePagination,
                ...currentState.blueEssence,
            };
            const sales: CatalogSaleWithItemRecord[] = [];
            let remainingSlots = PAGE_SIZE;
            let { nonChromaLoaded, nonChromaTotal, chromaLoaded, chromaTotal } =
                pagination;

            if (
                remainingSlots > 0 &&
                (nonChromaTotal === null || nonChromaLoaded < nonChromaTotal)
            ) {
                const nonChromaResult = await fetchBlueEssenceItems(
                    false,
                    nonChromaLoaded,
                    remainingSlots,
                );

                sales.push(...nonChromaResult.data);
                nonChromaTotal = nonChromaResult.total;
                nonChromaLoaded += nonChromaResult.data.length;
                remainingSlots -= nonChromaResult.data.length;
            }

            if (chromaTotal === null && remainingSlots === 0) {
                chromaTotal = await fetchBlueEssenceCount(true);
            }

            if (
                remainingSlots > 0 &&
                (chromaTotal === null || chromaLoaded < chromaTotal)
            ) {
                const chromaResult = await fetchBlueEssenceItems(
                    true,
                    chromaLoaded,
                    remainingSlots,
                );

                sales.push(...chromaResult.data);
                chromaTotal = chromaResult.total;
                chromaLoaded += chromaResult.data.length;
            }

            return {
                data: sales,
                total: (nonChromaTotal || 0) + (chromaTotal || 0),
                blueEssence: {
                    nonChromaLoaded,
                    nonChromaTotal,
                    chromaLoaded,
                    chromaTotal,
                },
            } satisfies SaleSectionPage;
        },
        [fetchBlueEssenceCount, fetchBlueEssenceItems],
    );

    const loadSectionPage = useCallback(
        async (sectionId: SaleSectionId, currentState: SaleSectionState) => {
            const append = currentState.sales.length > 0;

            setSections((previous) => ({
                ...previous,
                [sectionId]: {
                    ...previous[sectionId],
                    loading: !append,
                    loadingMore: append,
                    error: null,
                },
            }));

            try {
                const result =
                    sectionId === 'blueEssence'
                        ? await fetchBlueEssencePage(currentState)
                        : await fetchSalesPage(
                              sectionId,
                              currentState.sales.length,
                          );

                setSections((previous) => ({
                    ...previous,
                    [sectionId]: {
                        sales: append
                            ? [...previous[sectionId].sales, ...result.data]
                            : result.data,
                        total: result.total,
                        blueEssence:
                            sectionId === 'blueEssence'
                                ? result.blueEssence
                                : previous[sectionId].blueEssence,
                        loading: false,
                        loadingMore: false,
                        error: null,
                    },
                }));
            } catch {
                setSections((previous) => ({
                    ...previous,
                    [sectionId]: {
                        ...previous[sectionId],
                        loading: false,
                        loadingMore: false,
                        error: 'This section could not be loaded right now.',
                    },
                }));
            }
        },
        [fetchBlueEssencePage, fetchSalesPage],
    );

    useEffect(() => {
        saleSectionIds.forEach((sectionId) => {
            loadSectionPage(sectionId, initialSections[sectionId]);
        });
    }, [loadSectionPage]);

    const allLoaded = saleSectionIds.every((id) => !sections[id].loading);
    const visible = SECTION_CONFIGS.filter(
        (config) =>
            sections[config.id].loading ||
            sections[config.id].sales.length > 0 ||
            sections[config.id].error,
    );

    const stats = useMemo(() => {
        return {
            skinCount: sections.weekly.total + sections.limited.total,
            // Follows the weekly schedule even if the new sale has not been
            // picked up yet.
            weeklyEndsAt: nextReset(
                soonestEnd(sections.weekly.sales),
                ROTATION_DAYS.skinSale,
                now,
                RIOT_TIME_ZONE,
            ),
        };
    }, [sections, now]);

    const itemList = useMemo(
        () => ({
            '@type': 'ItemList',
            '@id': `${pageUrl(page)}#weekly-sale`,
            name: 'League of Legends skins on sale this week',
            numberOfItems: sections.weekly.total,
            itemListElement: sections.weekly.sales
                .slice(0, 30)
                .map((sale, index) => ({
                    '@type': 'ListItem',
                    position: index + 1,
                    name: sale.CatalogItem.Name,
                    image: absoluteUrl(sale.CatalogItem.ImageURL),
                })),
        }),
        [sections.weekly],
    );

    function sortFor(
        config: SaleSectionConfig,
        sales: CatalogSaleWithItemRecord[],
    ) {
        const sortMode = sortModes[config.id];
        if (sortMode === 'default') return config.sortSales(sales);
        if (sortMode === 'discount') {
            return [...sales].sort(
                (a, b) =>
                    b.PercentOff - a.PercentOff ||
                    a.CatalogItem.Name.localeCompare(b.CatalogItem.Name),
            );
        }
        return [...sales].sort(
            (a, b) =>
                a.SalePrice - b.SalePrice ||
                a.CatalogItem.Name.localeCompare(b.CatalogItem.Name),
        );
    }

    function renderSection(config: SaleSectionConfig, index: number) {
        const state = sections[config.id];
        const sales = sortFor(config, state.sales);
        const remaining = Math.max(state.total - state.sales.length, 0);
        const endsAt =
            config.id === 'weekly'
                ? stats.weeklyEndsAt
                : soonestEnd(state.sales);
        // Only show a countdown on each card when the section mixes end dates.
        const mixedEnds =
            new Set(state.sales.map((sale) => sale.SaleEndAt)).size > 1;

        return (
            <div key={config.id} className="flex flex-col gap-14">
                <section id={config.id} className="flex flex-col gap-5">
                    <SectionHeader
                        title={config.title}
                        count={state.loading ? undefined : state.total}
                        subtitle={config.subtitle(endsAt)}
                        action={
                            <div className="flex flex-wrap items-center gap-2">
                                <SortControl
                                    label={`Sort ${config.title}`}
                                    defaultLabel={config.defaultSortLabel}
                                    value={sortModes[config.id]}
                                    onChange={(mode) =>
                                        setSortModes((current) => ({
                                            ...current,
                                            [config.id]: mode,
                                        }))
                                    }
                                />
                                {endsAt && !mixedEnds && (
                                    <CountdownChip endsAt={endsAt} now={now} />
                                )}
                            </div>
                        }
                    />

                    {state.loading ? (
                        <ItemGridSkeleton count={index === 0 ? 10 : 5} />
                    ) : (
                        <>
                            {sales.length > 0 && (
                                <ItemGrid>
                                    {sales.map((sale, i) => {
                                        const item = sale.CatalogItem;
                                        return (
                                            <ItemCard
                                                key={sale.SaleID}
                                                name={item.Name}
                                                itemType={item.ItemType}
                                                imageUrl={item.ImageURL}
                                                href={itemPath(item)}
                                                subtitle={item.Skinline?.Name}
                                                wishlisted={isWishlisted(
                                                    item.ItemID,
                                                )}
                                                onToggleWishlist={() =>
                                                    toggleWishlist(
                                                        item.ItemID,
                                                        item.Name,
                                                        item.ItemType <= 6,
                                                    )
                                                }
                                                now={now}
                                                priority={index === 0 && i < 4}
                                                sale={{
                                                    endsAt: mixedEnds
                                                        ? sale.SaleEndAt
                                                        : undefined,
                                                    price: sale.SalePrice,
                                                    normalPrice:
                                                        sale.NormalPrice,
                                                    currency: sale.Currency,
                                                    percentOff: sale.PercentOff,
                                                }}
                                            />
                                        );
                                    })}
                                </ItemGrid>
                            )}

                            {state.error && (
                                <ErrorNotice
                                    message={state.error}
                                    onRetry={() =>
                                        loadSectionPage(config.id, state)
                                    }
                                />
                            )}

                            {!state.error && remaining > 0 && (
                                <Button
                                    variant="outline"
                                    size="lg"
                                    className="mx-auto cursor-pointer"
                                    onClick={() =>
                                        loadSectionPage(config.id, state)
                                    }
                                    disabled={state.loadingMore}
                                >
                                    {state.loadingMore
                                        ? 'Loading...'
                                        : `Show ${Math.min(remaining, PAGE_SIZE)} more of ${remaining.toLocaleString()}`}
                                </Button>
                            )}
                        </>
                    )}
                </section>
                {(config.id === 'weekly' || config.id === 'chromas') &&
                    index < visible.length - 1 && (
                        <AdSlot placement="content" />
                    )}
            </div>
        );
    }

    return (
        <>
            <Seo page={page} jsonLd={[itemList]} />

            <PageHeader
                page={page}
                aside={
                    allLoaded &&
                    stats.skinCount > 0 && (
                        <dl className="border-border bg-card/60 grid grid-cols-2 gap-px overflow-hidden rounded-xl border backdrop-blur">
                            <Stat
                                label="Skins on sale"
                                value={String(stats.skinCount)}
                            />
                            <Stat
                                label="Sale ends in"
                                value={
                                    stats.weeklyEndsAt
                                        ? calculateTimeUntilEnd(
                                              stats.weeklyEndsAt,
                                              now,
                                          )
                                        : 'Unknown'
                                }
                            />
                        </dl>
                    )
                }
            />

            {allLoaded && (
                <JumpNav
                    label="Sale sections"
                    items={visible.map((config) => ({
                        id: config.id,
                        label: config.title,
                        count: sections[config.id].total,
                    }))}
                />
            )}

            <div className="mt-8 flex flex-col gap-16">
                {allLoaded && visible.length === 0 ? (
                    <EmptyState
                        icon={<LuTag className="size-6" />}
                        title="There is no skin sale right now"
                    >
                        <p>
                            No League of Legends skin sales are active at the
                            moment. A new sale usually starts within a few
                            minutes of the last one ending.
                        </p>
                    </EmptyState>
                ) : (
                    <div className="flex flex-col gap-14">
                        {visible.map((config, index) =>
                            renderSection(config, index),
                        )}
                    </div>
                )}

                <SaleSchedule endsAt={stats.weeklyEndsAt} now={now} />

                <CardStack>
                    <WishlistCta
                        location="sales"
                        title="Get an email when your skin goes on sale"
                        body="Skin sales change every week and most skins are only discounted a few times a year. Add the ones you want to your wishlist and we will email you when they are on sale."
                    />

                    <SupportCard location="sales" />
                </CardStack>

                <FAQSection FAQs={page.faqs} title="LoL skin sale FAQ" />
            </div>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="bg-card/80 px-4 py-3">
            <dt className="text-muted-foreground text-xs font-medium">
                {label}
            </dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd>
        </div>
    );
}

function SortControl({
    label,
    defaultLabel,
    value,
    onChange,
}: {
    label: string;
    defaultLabel: string;
    value: SortMode;
    onChange: (mode: SortMode) => void;
}) {
    const options: [SortMode, string][] = [
        ['default', defaultLabel],
        ['discount', 'Biggest discount'],
        ['price', 'Lowest price'],
    ];
    return (
        <div
            role="group"
            aria-label={label}
            className="bg-muted flex rounded-lg p-0.5 text-xs font-semibold"
        >
            {options.map(([mode, label]) => (
                <button
                    key={mode}
                    type="button"
                    aria-pressed={value === mode}
                    onClick={() => onChange(mode)}
                    className={cn(
                        'cursor-pointer rounded-md px-2.5 py-1.5 whitespace-nowrap transition-colors',
                        value === mode
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}

function SaleSchedule({ endsAt, now }: { endsAt: string | null; now: number }) {
    return (
        <section
            aria-labelledby="sale-schedule"
            className="border-border bg-card grid gap-6 rounded-2xl border p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center"
        >
            <div className="max-w-2xl">
                <h2
                    id="sale-schedule"
                    className="text-2xl font-bold tracking-tight"
                >
                    LoL skin sale schedule
                </h2>
                <p className="text-muted-foreground mt-3 text-sm leading-6">
                    League of Legends starts a new skin sale every week, with
                    discounts usually between 20% and 60%. Riot does not
                    announce the next sale ahead of time, so the easiest way to
                    catch a specific skin is to add it to your wishlist. This
                    page switches to the new sale as soon as it starts.
                </p>
            </div>
            {endsAt && (
                <div className="border-border bg-background/50 rounded-xl border px-5 py-4 md:min-w-56">
                    <p className="text-muted-foreground text-sm font-medium">
                        Next skin sale in
                    </p>
                    <p className="mt-1 text-3xl font-extrabold tabular-nums">
                        {calculateTimeUntilEnd(endsAt, now)}
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {formatLocalDateTime(endsAt)}
                    </p>
                </div>
            )}
        </section>
    );
}

function sortSalesBySkinlineAndName(sales: CatalogSaleWithItemRecord[]) {
    return [...sales].sort((a, b) => {
        const skinlineA = a.CatalogItem.Skinline?.Name || '';
        const skinlineB = b.CatalogItem.Skinline?.Name || '';
        const skinlineSort = skinlineA.localeCompare(skinlineB);

        if (skinlineSort !== 0) return skinlineSort;

        return a.CatalogItem.Name.localeCompare(b.CatalogItem.Name);
    });
}

function sortSalesByName(sales: CatalogSaleWithItemRecord[]) {
    return [...sales].sort((a, b) =>
        a.CatalogItem.Name.localeCompare(b.CatalogItem.Name),
    );
}

function sortBlueEssenceSales(sales: CatalogSaleWithItemRecord[]) {
    return [...sales].sort((a, b) => {
        const chromaSort =
            Number(a.CatalogItem.ItemType === 2) -
            Number(b.CatalogItem.ItemType === 2);

        if (chromaSort !== 0) return chromaSort;

        const priceSort = b.SalePrice - a.SalePrice;

        if (priceSort !== 0) return priceSort;

        const itemTypeSort = a.CatalogItem.ItemType - b.CatalogItem.ItemType;

        if (itemTypeSort !== 0) return itemTypeSort;

        return a.CatalogItem.Name.localeCompare(b.CatalogItem.Name);
    });
}
