import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { LuSearchX } from 'react-icons/lu';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import CatalogPagination from '@/components/CatalogPagination';
import CatalogSearch from '@/components/CatalogSearch';
import supabase from '@/lib/supabase';
import type { CatalogFilters, CatalogItemRecord } from '@/lib/types';
import {
    filtersFromParams,
    filtersToParams,
    hasActiveFilters,
} from '@/lib/catalog';
import { useWishlist } from '@/providers/WishlistContext';
import { useActiveSales } from '@/hooks/useActiveSales';
import { useNow } from '@/hooks/useNow';
import { itemPath } from '@/content/items';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import { CardStack, EmptyState, ErrorNotice } from '@/components/Section';
import { Button } from '@/components/ui/button';

const page = PAGES.catalog;
const PAGE_SIZE = 40;
// Index after which an in-grid ad is shown on each page of results.
const GRID_AD_AFTER = 19;

export default function Catalog() {
    const [searchParams, setSearchParams] = useSearchParams();
    const paramsKey = searchParams.toString();
    const filters = useMemo(
        () => filtersFromParams(new URLSearchParams(paramsKey)),
        [paramsKey],
    );
    const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

    const [items, setItems] = useState<CatalogItemRecord[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [searchQuery, setSearchQuery] = useState(filters.search);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [retryKey, setRetryKey] = useState(0);
    const requestId = useRef(0);
    const resultsRef = useRef<HTMLDivElement>(null);
    const firstRender = useRef(true);

    const { isWishlisted, toggleWishlist } = useWishlist();
    const { findSale } = useActiveSales(items);
    const now = useNow();

    function navigate(next: CatalogFilters, nextPage = 1) {
        setSearchParams(filtersToParams(next, nextPage), {
            replace: next.search !== filters.search,
        });
    }

    function updateFilters(partial: Partial<CatalogFilters>) {
        navigate({ ...filters, ...partial });
    }

    // Keep the box in sync when the URL changes through back or forward.
    useEffect(() => {
        setSearchQuery((current) =>
            current.trim() === filters.search ? current : filters.search,
        );
    }, [filters.search]);

    useEffect(() => {
        const trimmed = searchQuery.trim();
        if (trimmed === filters.search) return;
        const timer = setTimeout(() => updateFilters({ search: trimmed }), 400);
        return () => clearTimeout(timer);
        // updateFilters is recreated each render and only reads the latest filters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchQuery, filters.search]);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        resultsRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    }, [currentPage]);

    useEffect(() => {
        async function fetchPage() {
            const id = ++requestId.current;
            setLoading(true);
            setError(null);

            const from = (currentPage - 1) * PAGE_SIZE;
            const to = from + PAGE_SIZE - 1;

            let query = supabase
                .from('CatalogItem')
                .select('*, Champion(Name), Skinline(Name)', { count: 'exact' })
                .order('SortSection', { ascending: true })
                .order('Champion(Name)', { ascending: true })
                .order('ParentItemID', { ascending: true })
                .order('ItemType', { ascending: true })
                .order('Name', { ascending: true })
                .in('ItemType', filters.itemTypeIDs);

            if (filters.championIDs.length > 0) {
                query = query.in('ChampionID', filters.championIDs);
            }
            if (filters.skinlineIDs.length > 0) {
                query = query.in('SkinlineID', filters.skinlineIDs);
            }
            if (filters.search) {
                const safe = filters.search.replace(
                    /[%_\\]/g,
                    (char) => `\\${char}`,
                );
                query = query.ilike('Name', `%${safe}%`);
            }

            const {
                data,
                error: fetchError,
                count,
            } = await query.range(from, to);
            if (id !== requestId.current) return;

            if (fetchError) {
                setError('We could not load the catalog. Please try again.');
                setItems([]);
                setTotalItems(0);
            } else {
                setItems(data || []);
                setTotalItems(count || 0);
            }
            setLoading(false);
        }
        fetchPage();
    }, [currentPage, filters, retryKey]);

    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const firstShown = (currentPage - 1) * PAGE_SIZE + 1;
    const lastShown = Math.min(currentPage * PAGE_SIZE, totalItems);
    const canReset = hasActiveFilters(filters) || searchQuery !== '';

    function reset() {
        setSearchQuery('');
        setSearchParams(new URLSearchParams());
    }

    let content: React.ReactNode;
    if (loading) {
        content = <ItemGridSkeleton count={15} />;
    } else if (error) {
        content = (
            <ErrorNotice
                message={error}
                onRetry={() => setRetryKey((key) => key + 1)}
            />
        );
    } else if (items.length === 0) {
        content = (
            <EmptyState
                icon={<LuSearchX className="size-6" />}
                title="No items match those filters"
            >
                <p>
                    Try a shorter search or remove a champion or skinline
                    filter.
                </p>
                <Button
                    variant="outline"
                    className="mt-4 cursor-pointer"
                    onClick={reset}
                >
                    Reset filters
                </Button>
            </EmptyState>
        );
    } else {
        content = (
            <ItemGrid>
                {items.map((item, index) => (
                    <Fragment key={item.ItemID}>
                        <ItemCard
                            name={item.Name}
                            itemType={item.ItemType}
                            imageUrl={item.ImageURL}
                            href={itemPath(item)}
                            subtitle={item.Skinline?.Name}
                            sale={findSale(item)}
                            highlightSale
                            now={now}
                            priority={index < 5}
                            wishlisted={isWishlisted(item.ItemID)}
                            onToggleWishlist={() =>
                                toggleWishlist(
                                    item.ItemID,
                                    item.Name,
                                    item.ItemType <= 6,
                                )
                            }
                        />
                        {index === GRID_AD_AFTER &&
                            items.length > GRID_AD_AFTER + 5 && (
                                <AdSlot
                                    placement="content"
                                    className="col-span-full"
                                />
                            )}
                    </Fragment>
                ))}
            </ItemGrid>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader page={page} />

            <div
                ref={resultsRef}
                className="flex scroll-mt-20 flex-col gap-6 pt-8"
            >
                <CatalogSearch
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    setFilters={updateFilters}
                    onReset={reset}
                    filters={filters}
                    canReset={canReset}
                />

                <p
                    className="text-muted-foreground min-h-5 text-sm"
                    aria-live="polite"
                >
                    {!loading && !error && totalItems > 0 && (
                        <>
                            Showing {firstShown.toLocaleString('en-US')} to{' '}
                            {lastShown.toLocaleString('en-US')} of{' '}
                            <span className="text-foreground font-semibold">
                                {totalItems.toLocaleString('en-US')}
                            </span>{' '}
                            {!hasActiveFilters(filters)
                                ? 'League of Legends cosmetics'
                                : 'matching items'}
                        </>
                    )}
                </p>

                {content}

                {!loading && totalPages > 1 && (
                    <CatalogPagination
                        currentPage={Math.min(currentPage, totalPages)}
                        totalPages={totalPages}
                        onPageChange={(nextPage) => navigate(filters, nextPage)}
                    />
                )}
            </div>

            <div className="mt-16 flex flex-col gap-16">
                <CardStack>
                    <WishlistCta
                        location="catalog"
                        title="Found a skin you want?"
                        body="Tap the heart on any skin, chroma, emote, or icon and we will email you when it shows up in a sale or the Mythic Shop."
                    />
                    <SupportCard location="catalog" />
                </CardStack>
                <FAQSection FAQs={page.faqs} title="LoL skin catalog FAQ" />
            </div>
        </div>
    );
}
