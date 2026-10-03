import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LuHistory, LuSearch, LuX } from 'react-icons/lu';
import supabase from '@/lib/supabase';
import type { MythicSaleWithItemRecord, sectionType } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';
import { track } from '@/lib/umami';
import { useWishlist } from '@/providers/WishlistContext';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import WishlistButton from '@/components/WishlistButton';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import { EmptyState, ErrorNotice, LiveDot } from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import MEIcon from '@/assets/MEIcon.png';

const page = PAGES.mythicHistory;
const PAGE_SIZE = 160;
const SEARCH_LIMIT = 400;
// Search results are grouped by item and revealed in batches.
const MATCH_PAGE = 30;
const HISTORY_SELECT =
    'OfferID, SaleStartAt, SaleEndAt, Price, Currency, IsActive, Section, IsBundle, PrimaryItemID, CatalogItem!inner(ItemID, Name, ImageURL, ItemType)';

const SECTION_LABELS: Record<sectionType, string> = {
    FEATURED: 'Featured',
    BIWEEKLY: 'Biweekly rotation',
    WEEKLY: 'Weekly rotation',
    DAILY: 'Daily rotation',
};
const SECTION_ORDER: Record<sectionType, number> = {
    FEATURED: 0,
    BIWEEKLY: 1,
    WEEKLY: 2,
    DAILY: 3,
};
const FILTERS: { value: sectionType | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'All rotations' },
    { value: 'FEATURED', label: 'Featured' },
    { value: 'BIWEEKLY', label: 'Biweekly' },
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'DAILY', label: 'Daily' },
];

type HistoryRow = MythicSaleWithItemRecord;

type Rotation = {
    key: string;
    section: sectionType;
    startsAt: string;
    endsAt: string;
    items: HistoryRow[];
};

type HistoryDay = {
    date: string;
    rotations: Rotation[];
};

type ItemAppearances = {
    item: HistoryRow['CatalogItem'];
    appearances: HistoryRow[];
    liveNow: boolean;
};

function shortDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function dayHeading(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}

// Rotations reset at 00:00 UTC, so history is grouped by UTC calendar day.
function groupByDay(rows: HistoryRow[]): HistoryDay[] {
    const days = new Map<string, Map<string, Rotation>>();

    for (const row of rows) {
        const date = row.SaleStartAt.slice(0, 10);
        const key = `${row.Section}-${row.SaleStartAt}`;
        const rotations = days.get(date) ?? new Map<string, Rotation>();
        const rotation = rotations.get(key) ?? {
            key,
            section: row.Section,
            startsAt: row.SaleStartAt,
            endsAt: row.SaleEndAt,
            items: [],
        };
        rotation.items.push(row);
        rotations.set(key, rotation);
        days.set(date, rotations);
    }

    return [...days.entries()].map(([date, rotations]) => ({
        date,
        rotations: [...rotations.values()].sort(
            (a, b) =>
                SECTION_ORDER[a.section] - SECTION_ORDER[b.section] ||
                b.startsAt.localeCompare(a.startsAt),
        ),
    }));
}

function groupByItem(rows: HistoryRow[], now: number): ItemAppearances[] {
    const items = new Map<string, ItemAppearances>();

    for (const row of rows) {
        const id = row.CatalogItem.ItemID;
        const entry = items.get(id) ?? {
            item: row.CatalogItem,
            appearances: [],
            liveNow: false,
        };
        entry.appearances.push(row);
        if (
            row.IsActive &&
            Date.parse(row.SaleStartAt) <= now &&
            now < Date.parse(row.SaleEndAt)
        ) {
            entry.liveNow = true;
        }
        items.set(id, entry);
    }

    return [...items.values()].sort(
        (a, b) =>
            Number(b.liveNow) - Number(a.liveNow) ||
            b.appearances[0].SaleStartAt.localeCompare(
                a.appearances[0].SaleStartAt,
            ),
    );
}

export default function MythicHistory() {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q')?.trim() ?? '';
    const sectionParam = searchParams.get('section')?.toUpperCase();
    const section = (
        FILTERS.some((filter) => filter.value === sectionParam)
            ? sectionParam
            : 'ALL'
    ) as sectionType | 'ALL';

    const [input, setInput] = useState(query);
    const [visibleMatches, setVisibleMatches] = useState(MATCH_PAGE);
    const [rows, setRows] = useState<HistoryRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [summary, setSummary] = useState<{
        total: number;
        since: string;
    } | null>(null);
    const requestId = useRef(0);
    const { isWishlisted, toggleWishlist } = useWishlist();

    // Keep the box in sync when the query changes through navigation.
    useEffect(() => {
        setInput((current) => (current.trim() === query ? current : query));
    }, [query]);

    // Debounce typing into the ?q= search param so results are linkable.
    useEffect(() => {
        const next = input.trim();
        if (next === query) return;
        const timer = setTimeout(() => {
            setSearchParams(
                (params) => {
                    const updated = new URLSearchParams(params);
                    if (next) updated.set('q', next);
                    else updated.delete('q');
                    return updated;
                },
                { replace: true },
            );
            if (next.length >= 3)
                track('mythic_history_search', { query: next });
        }, 350);
        return () => clearTimeout(timer);
    }, [input, query, setSearchParams]);

    useEffect(() => {
        async function fetchSummary() {
            const [countResult, firstResult] = await Promise.all([
                supabase
                    .from('MythicSale')
                    .select('OfferID', { count: 'exact', head: true }),
                supabase
                    .from('MythicSale')
                    .select('SaleStartAt')
                    .order('SaleStartAt', { ascending: true })
                    .limit(1),
            ]);
            const since = firstResult.data?.[0]?.SaleStartAt;
            if (countResult.count && since) {
                setSummary({ total: countResult.count, since });
            }
        }
        fetchSummary();
    }, []);

    const fetchRows = useCallback(
        async (offset: number) => {
            const id = ++requestId.current;
            if (offset === 0) {
                setLoading(true);
                setErrorMsg(null);
                setVisibleMatches(MATCH_PAGE);
            } else {
                setLoadingMore(true);
            }

            let request = supabase.from('MythicSale').select(HISTORY_SELECT);
            if (section !== 'ALL') request = request.eq('Section', section);
            if (query) {
                // Escape LIKE wildcards so a search for "100%" stays literal.
                const safe = query.replace(/[%_\\]/g, (char) => `\\${char}`);
                request = request.ilike('CatalogItem.Name', `%${safe}%`);
            }

            const limit = query ? SEARCH_LIMIT : PAGE_SIZE;
            const { data, error } = await request
                .order('SaleStartAt', { ascending: false })
                .order('OfferID', { ascending: true })
                .range(offset, offset + limit - 1);

            if (id !== requestId.current) return;

            if (error) {
                setErrorMsg(
                    'We could not load the Mythic Shop history. Please try again.',
                );
            } else {
                const next = (data ?? []) as unknown as HistoryRow[];
                setRows((prev) => (offset === 0 ? next : [...prev, ...next]));
                setHasMore(!query && next.length === limit);
            }
            setLoading(false);
            setLoadingMore(false);
        },
        [query, section],
    );

    useEffect(() => {
        fetchRows(0);
    }, [fetchRows]);

    const now = Date.now();
    const days = useMemo(() => (query ? [] : groupByDay(rows)), [rows, query]);
    const matches = useMemo(
        () => (query ? groupByItem(rows, now) : []),
        // `now` only decides the live badge, so a fresh value on each fetch is enough.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [rows, query],
    );

    function setSection(value: sectionType | 'ALL') {
        setSearchParams(
            (params) => {
                const updated = new URLSearchParams(params);
                if (value === 'ALL') updated.delete('section');
                else updated.set('section', value.toLowerCase());
                return updated;
            },
            { replace: true },
        );
    }

    function toggle(row: HistoryRow) {
        const item = row.CatalogItem;
        toggleWishlist(item.ItemID, item.Name, item.ItemType <= 6);
    }

    let content: React.ReactNode;
    if (loading) {
        content = <HistorySkeleton />;
    } else if (errorMsg) {
        content = (
            <ErrorNotice message={errorMsg} onRetry={() => fetchRows(0)} />
        );
    } else if (query && matches.length === 0) {
        content = (
            <EmptyState
                icon={<LuSearch className="size-6" />}
                title={`No Mythic Shop appearances for “${query}”`}
            >
                <p>
                    That item has not been in a recorded Mythic Shop rotation
                    yet. Check the spelling, or find it in the{' '}
                    <Link
                        to={`/catalog?q=${encodeURIComponent(query)}`}
                        className="text-highlight font-semibold hover:underline"
                    >
                        skin catalog
                    </Link>{' '}
                    and wishlist it so you hear about it the moment it shows up.
                </p>
            </EmptyState>
        );
    } else if (query) {
        content = (
            <div className="flex flex-col gap-4">
                <p className="text-muted-foreground text-sm">
                    {matches.length} item{matches.length === 1 ? '' : 's'} found
                    across {rows.length} Mythic Shop appearance
                    {rows.length === 1 ? '' : 's'}.
                </p>
                <ul className="grid gap-4 lg:grid-cols-2">
                    {matches.slice(0, visibleMatches).map((match) => (
                        <ItemHistoryCard
                            key={match.item.ItemID}
                            match={match}
                            wishlisted={isWishlisted(match.item.ItemID)}
                            onToggleWishlist={() =>
                                toggle(match.appearances[0])
                            }
                        />
                    ))}
                </ul>
                {matches.length > visibleMatches && (
                    <Button
                        variant="outline"
                        size="lg"
                        className="mx-auto cursor-pointer"
                        onClick={() =>
                            setVisibleMatches((count) => count + MATCH_PAGE)
                        }
                    >
                        Show more items
                    </Button>
                )}
            </div>
        );
    } else if (days.length === 0) {
        content = (
            <EmptyState
                icon={<LuHistory className="size-6" />}
                title="No rotations recorded yet"
            >
                <p>
                    Mythic Shop history will appear here after the next reset.
                </p>
            </EmptyState>
        );
    } else {
        content = (
            <div className="flex flex-col gap-10">
                {days.map((day, index) => (
                    <div key={day.date} className="flex flex-col gap-10">
                        <DayBlock
                            day={day}
                            isWishlisted={isWishlisted}
                            onToggle={toggle}
                        />
                        {index === 1 && <AdSlot placement="content" />}
                    </div>
                ))}
                {hasMore && (
                    <Button
                        variant="outline"
                        size="lg"
                        className="mx-auto cursor-pointer"
                        disabled={loadingMore}
                        onClick={() => fetchRows(rows.length)}
                    >
                        {loadingMore
                            ? 'Loading older rotations'
                            : 'Load older rotations'}
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader
                page={page}
                eyebrow={
                    <span className="text-success inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
                        <LiveDot /> Updated after every reset
                    </span>
                }
                aside={
                    summary && (
                        <dl className="border-border bg-card grid grid-cols-2 gap-px overflow-hidden rounded-xl border">
                            <div className="bg-card px-5 py-4">
                                <dt className="text-muted-foreground text-xs">
                                    Offers recorded
                                </dt>
                                <dd className="text-2xl font-bold tabular-nums">
                                    {summary.total.toLocaleString('en-US')}
                                </dd>
                            </div>
                            <div className="bg-card px-5 py-4">
                                <dt className="text-muted-foreground text-xs">
                                    Tracking since
                                </dt>
                                <dd className="text-2xl font-bold">
                                    {shortDate(summary.since)}
                                </dd>
                            </div>
                        </dl>
                    )
                }
            />

            <div className="bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-16 z-30 -mx-4 flex flex-col gap-3 border-b px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 md:flex-row md:items-center">
                <label className="relative block md:w-96">
                    <span className="sr-only">Search Mythic Shop history</span>
                    <LuSearch
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden
                    />
                    <input
                        type="search"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Search a skin, like Prestige or Akali"
                        className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-lg border pr-9 pl-9 text-sm outline-none focus-visible:ring-[3px]"
                    />
                    {input && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setInput('')}
                            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md"
                        >
                            <LuX className="size-4" aria-hidden />
                        </button>
                    )}
                </label>
                <div
                    role="group"
                    aria-label="Filter by rotation"
                    className="no-scrollbar flex gap-2 overflow-x-auto"
                >
                    {FILTERS.map((filter) => (
                        <button
                            key={filter.value}
                            type="button"
                            aria-pressed={section === filter.value}
                            onClick={() => setSection(filter.value)}
                            className={cn(
                                'shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors',
                                section === filter.value
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>

            <section aria-label="Mythic Shop rotations" className="pt-8">
                {content}
            </section>

            <div className="mt-16 flex flex-col gap-16">
                <WishlistCta
                    location="mythic-history"
                    title="Waiting on a Mythic Shop skin?"
                    body="Wishlist it once and we will email you the day it is back in the Mythic Shop, so you never have to check this page again."
                />
                <SupportCard location="mythic-history" />
                <FAQSection FAQs={page.faqs} title="Mythic Shop history FAQ" />
            </div>
        </div>
    );
}

function DayBlock({
    day,
    isWishlisted,
    onToggle,
}: {
    day: HistoryDay;
    isWishlisted: (id: string) => boolean;
    onToggle: (row: HistoryRow) => void;
}) {
    return (
        <article
            aria-labelledby={`day-${day.date}`}
            className="flex flex-col gap-5"
        >
            <h2
                id={`day-${day.date}`}
                className="flex items-center gap-3 text-lg font-bold tracking-tight sm:text-xl"
            >
                <span className="bg-primary size-2 rounded-full" aria-hidden />
                <time dateTime={day.date}>
                    {dayHeading(`${day.date}T00:00:00Z`)}
                </time>
            </h2>
            <div className="border-border/70 flex flex-col gap-6 border-l pl-5 sm:ml-[3px]">
                {day.rotations.map((rotation) => (
                    <div key={rotation.key} className="flex flex-col gap-3">
                        <h3 className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
                            {SECTION_LABELS[rotation.section]}
                            <span className="text-muted-foreground font-normal">
                                {shortDate(rotation.startsAt)} to{' '}
                                {shortDate(rotation.endsAt)},{' '}
                                {rotation.items.length} offer
                                {rotation.items.length === 1 ? '' : 's'}
                            </span>
                        </h3>
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                            {rotation.items.map((row) => (
                                <HistoryTile
                                    key={`${row.OfferID}-${row.SaleStartAt}`}
                                    row={row}
                                    wishlisted={isWishlisted(
                                        row.CatalogItem.ItemID,
                                    )}
                                    onToggleWishlist={() => onToggle(row)}
                                />
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </article>
    );
}

function HistoryTile({
    row,
    wishlisted,
    onToggleWishlist,
}: {
    row: HistoryRow;
    wishlisted: boolean;
    onToggleWishlist: () => void;
}) {
    const item = row.CatalogItem;
    return (
        <li
            className={cn(
                'group bg-card relative min-w-0 overflow-hidden rounded-lg border',
                wishlisted ? 'border-primary/60' : 'border-border',
            )}
        >
            <div className="bg-muted relative aspect-square overflow-hidden">
                <img
                    src={item.ImageURL}
                    alt={item.Name}
                    width={190}
                    height={190}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={item.ItemType}
                    itemName={item.Name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-1.5 right-1.5 size-8"
                />
                {row.IsBundle && (
                    <span className="bg-mythic absolute bottom-1.5 left-1.5 rounded px-1.5 py-px text-[10px] font-bold text-white uppercase">
                        Bundle
                    </span>
                )}
            </div>
            <div className="p-2">
                <p
                    className="line-clamp-2 text-xs leading-snug font-semibold"
                    title={item.Name}
                >
                    {item.Name}
                </p>
                <p className="text-mythic mt-1 flex items-center gap-1 text-xs font-bold tabular-nums">
                    <img
                        src={MEIcon}
                        alt="Mythic Essence"
                        className="size-3.5"
                    />
                    {row.Price.toLocaleString('en-US')}
                </p>
            </div>
        </li>
    );
}

function ItemHistoryCard({
    match,
    wishlisted,
    onToggleWishlist,
}: {
    match: ItemAppearances;
    wishlisted: boolean;
    onToggleWishlist: () => void;
}) {
    const { item, appearances, liveNow } = match;
    const latest = appearances[0];
    const visible = appearances.slice(0, 8);

    return (
        <li className="border-border bg-card flex gap-4 rounded-xl border p-4">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-lg sm:size-28">
                <img
                    src={item.ImageURL}
                    alt={item.Name}
                    width={112}
                    height={112}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                />
                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={item.ItemType}
                    itemName={item.Name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-1 right-1 size-7"
                />
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="leading-snug font-semibold">{item.Name}</h2>
                {liveNow ? (
                    <Link
                        to="/mythic"
                        className="text-success mt-1 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                    >
                        <LiveDot /> In the Mythic Shop right now
                    </Link>
                ) : (
                    <p className="text-muted-foreground mt-1 text-sm">
                        Last seen{' '}
                        {formatDate(latest.SaleStartAt, { utc: true })} in the{' '}
                        {SECTION_LABELS[latest.Section].toLowerCase()}
                    </p>
                )}
                <p className="text-muted-foreground mt-0.5 text-sm">
                    {appearances.length === 1
                        ? 'Appeared once'
                        : `Appeared ${appearances.length} times`}{' '}
                    since tracking began
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                    {visible.map((row) => (
                        <li
                            key={`${row.OfferID}-${row.SaleStartAt}`}
                            className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs tabular-nums"
                        >
                            {shortDate(row.SaleStartAt)},{' '}
                            {SECTION_LABELS[row.Section]},{' '}
                            {row.Price.toLocaleString('en-US')} ME
                        </li>
                    ))}
                    {appearances.length > visible.length && (
                        <li className="text-muted-foreground px-1 py-0.5 text-xs">
                            and {appearances.length - visible.length} more
                        </li>
                    )}
                </ul>
            </div>
        </li>
    );
}

function HistorySkeleton() {
    return (
        <div className="flex flex-col gap-10" aria-busy>
            {Array.from({ length: 2 }).map((_, day) => (
                <div key={day} className="flex flex-col gap-4">
                    <Skeleton className="h-6 w-64" />
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index} className="flex flex-col gap-2">
                                <div className="bg-muted aspect-square animate-pulse rounded-lg" />
                                <Skeleton className="h-3 w-3/4" />
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
