import { useEffect, useMemo, useState } from 'react';
import { LuCalendarClock, LuHistory, LuSparkles } from 'react-icons/lu';
import supabase from '../lib/supabase.ts';
import type { MythicSaleWithItemRecord, sectionType } from '@/lib/types';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import {
    absoluteUrl,
    calculateTimeUntilEnd,
    cn,
    formatLocalDateTime,
    formatLocalTime,
    hasEnded,
    soonestEnd,
} from '@/lib/utils.ts';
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
    CountdownChip,
    EmptyState,
    ErrorNotice,
    LiveBadge,
    SectionHeader,
} from '@/components/Section';
import MEIcon from '@/assets/MEIcon.png';
import WishlistButton from '@/components/WishlistButton';
import CrossLink from '@/components/CrossLink';

const page = PAGES.mythic;

type SectionConfig = {
    id: string;
    section: sectionType;
    title: string;
    schedule: (endsAt: string | null) => string;
};

const SECTIONS: SectionConfig[] = [
    {
        id: 'featured',
        section: 'FEATURED',
        title: 'Featured',
        schedule: (endsAt) =>
            endsAt
                ? `The featured offer stays until ${formatLocalDateTime(endsAt)}.`
                : 'The featured offer changes on its own schedule.',
    },
    {
        id: 'biweekly',
        section: 'BIWEEKLY',
        title: 'Biweekly rotation',
        schedule: (endsAt) =>
            endsAt
                ? `Resets every other ${weekday(endsAt)} at ${formatLocalTime(endsAt)}.`
                : 'Resets every other week.',
    },
    {
        id: 'weekly',
        section: 'WEEKLY',
        title: 'Weekly rotation',
        schedule: (endsAt) =>
            endsAt
                ? `Resets every ${weekday(endsAt)} at ${formatLocalTime(endsAt)}.`
                : 'Resets every week.',
    },
    {
        id: 'daily',
        section: 'DAILY',
        title: 'Daily deals',
        schedule: (endsAt) =>
            endsAt
                ? `Resets every day at ${formatLocalTime(endsAt)}.`
                : 'Resets every day.',
    },
];

function weekday(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });
}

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
        async function fetchMythicSales() {
            const { data, error } = await supabase
                .from('MythicSale')
                .select('*, CatalogItem(*)')
                .eq('IsActive', true);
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
    }, [reloadKey]);

    const sections = useMemo(
        () =>
            SECTIONS.map((config) => {
                const sales = mythicSales
                    .filter((sale) => sale.Section === config.section)
                    .sort(
                        (a, b) =>
                            b.Price - a.Price ||
                            a.CatalogItem.Name.localeCompare(
                                b.CatalogItem.Name,
                            ),
                    );
                return { ...config, sales, endsAt: soonestEnd(sales) };
            }),
        [mythicSales],
    );

    const visibleSections = sections.filter((s) => s.sales.length > 0);

    const itemList = useMemo(
        () => ({
            '@type': 'ItemList',
            '@id': `${pageUrl(page)}#current-rotation`,
            name: 'Current League of Legends Mythic Shop rotation',
            numberOfItems: mythicSales.length,
            itemListElement: mythicSales.slice(0, 30).map((sale, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: sale.CatalogItem.Name,
                image: absoluteUrl(sale.CatalogItem.ImageURL),
            })),
        }),
        [mythicSales],
    );

    function toggle(sale: MythicSaleWithItemRecord) {
        const item = sale.CatalogItem;
        toggleWishlist(item.ItemID, item.Name, item.ItemType <= 6);
    }

    let content: React.ReactNode;

    if (loading) {
        content = (
            <div className="flex flex-col gap-12">
                <ItemGridSkeleton count={5} />
                <ItemGridSkeleton count={10} />
            </div>
        );
    } else if (errorMsg) {
        content = <ErrorNotice message={errorMsg} onRetry={retry} />;
    } else if (visibleSections.length === 0) {
        content = (
            <EmptyState
                icon={<LuCalendarClock className="size-6" />}
                title="The Mythic Shop is between rotations"
            >
                <p>
                    No Mythic Shop offers are live right now. A new rotation
                    usually appears within a few minutes of the reset, so check
                    back shortly.
                </p>
            </EmptyState>
        );
    } else {
        content = (
            <div className="flex flex-col gap-14">
                {visibleSections.map((section, index) => (
                    <div key={section.id} className="flex flex-col gap-14">
                        <section
                            id={section.id}
                            aria-labelledby={`${section.id}-title`}
                            className="flex flex-col gap-5"
                        >
                            <SectionHeader
                                title={
                                    <span id={`${section.id}-title`}>
                                        {section.title}
                                    </span>
                                }
                                count={section.sales.length}
                                subtitle={section.schedule(section.endsAt)}
                                action={
                                    section.endsAt && (
                                        <CountdownChip
                                            endsAt={section.endsAt}
                                            now={now}
                                        />
                                    )
                                }
                            />
                            {section.section === 'FEATURED' &&
                            section.sales.length <= 2 ? (
                                <div className="grid gap-4 md:grid-cols-2">
                                    {section.sales.map((sale) => (
                                        <SpotlightCard
                                            key={sale.OfferID}
                                            sale={sale}
                                            now={now}
                                            wishlisted={isWishlisted(
                                                sale.CatalogItem.ItemID,
                                            )}
                                            onToggleWishlist={() =>
                                                toggle(sale)
                                            }
                                        />
                                    ))}
                                </div>
                            ) : (
                                <ItemGrid>
                                    {section.sales.map((sale, i) => {
                                        const item = sale.CatalogItem;
                                        return (
                                            <ItemCard
                                                key={sale.OfferID}
                                                name={item.Name}
                                                itemType={item.ItemType}
                                                imageUrl={item.ImageURL}
                                                wishlisted={isWishlisted(
                                                    item.ItemID,
                                                )}
                                                onToggleWishlist={() =>
                                                    toggle(sale)
                                                }
                                                now={now}
                                                priority={index === 0 && i < 4}
                                                badge={
                                                    sale.IsBundle && (
                                                        <BundleBadge />
                                                    )
                                                }
                                                sale={{
                                                    price: sale.Price,
                                                    currency: sale.Currency,
                                                }}
                                            />
                                        );
                                    })}
                                </ItemGrid>
                            )}
                        </section>
                        {/* One ad after the first section and one after the
                            third, so ads sit between groups, never inside. */}
                        {(index === 0 || index === 2) &&
                            index < visibleSections.length - 1 && (
                                <AdSlot placement="content" />
                            )}
                    </div>
                ))}
            </div>
        );
    }

    return (
        <>
            <Seo page={page} jsonLd={[itemList]} />

            <PageHeader
                page={page}
                eyebrow={
                    <LiveBadge>
                        Updates automatically after every reset
                    </LiveBadge>
                }
                aside={
                    !loading &&
                    visibleSections.length > 0 && (
                        <ResetSummary sections={visibleSections} now={now} />
                    )
                }
            />

            {!loading && (
                <JumpNav
                    label="Mythic Shop sections"
                    items={visibleSections.map((section) => ({
                        id: section.id,
                        label: section.title,
                        count: section.sales.length,
                    }))}
                />
            )}

            <div className="mt-8 flex flex-col gap-16">
                {content}

                <NextRotation sections={sections} now={now} />

                <WishlistCta
                    location="mythic"
                    title="Never miss a Mythic skin again"
                    body="Most visitors check this page and leave hoping to catch their skin next time. Wishlist it instead, and we will email you the moment it is back in the Mythic Shop."
                />

                <div className="grid gap-4 md:grid-cols-2">
                    <CrossLink
                        to="/mythic/history"
                        icon={<LuHistory className="size-5" />}
                        title="Mythic Shop history"
                        body="See every past rotation and check when a skin was last in the Mythic Shop."
                    />
                    <CrossLink
                        to="/sanctum-calculator"
                        icon={<LuSparkles className="size-5" />}
                        title="Sanctum rotation and pity calculator"
                        body="Eyeing an Exalted skin? See the live banners and work out the real RP cost."
                    />
                </div>

                <SupportCard location="mythic" />

                <FAQSection FAQs={page.faqs} title="Mythic Shop FAQ" />
            </div>
        </>
    );
}

function ResetSummary({
    sections,
    now,
}: {
    sections: { id: string; title: string; endsAt: string | null }[];
    now: number;
}) {
    const withEnds = sections.filter((s) => s.endsAt);
    if (withEnds.length === 0) return null;

    return (
        <dl className="border-border bg-card/60 grid grid-cols-2 gap-px overflow-hidden rounded-xl border backdrop-blur sm:grid-cols-4 lg:grid-cols-2">
            {withEnds.map((section) => (
                <div key={section.id} className="bg-card/80 px-4 py-3">
                    <dt className="text-muted-foreground text-xs font-medium">
                        {section.title}
                    </dt>
                    <dd
                        className={cn(
                            'mt-0.5 text-lg font-bold tabular-nums',
                            hasEnded(section.endsAt!, now)
                                ? 'text-muted-foreground'
                                : 'text-foreground',
                        )}
                    >
                        {hasEnded(section.endsAt!, now)
                            ? 'Resetting'
                            : calculateTimeUntilEnd(section.endsAt!, now)}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function NextRotation({
    sections,
    now,
}: {
    sections: {
        id: string;
        section: sectionType;
        title: string;
        endsAt: string | null;
    }[];
    now: number;
}) {
    const rows = sections.filter((s) => s.section !== 'FEATURED');

    return (
        <section
            aria-labelledby="next-rotation"
            className="flex flex-col gap-5"
        >
            <SectionHeader
                title={
                    <span id="next-rotation">
                        When is the next Mythic Shop rotation?
                    </span>
                }
                subtitle="The Mythic Shop runs on three schedules. Times below are shown in your local time zone and update live."
            />
            <div className="grid gap-3 sm:grid-cols-3">
                {rows.map((row) => (
                    <div
                        key={row.id}
                        className="border-border bg-card rounded-xl border p-4"
                    >
                        <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                            Next{' '}
                            {row.title.replace(' rotation', '').toLowerCase()}{' '}
                            reset
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums">
                            {row.endsAt && !hasEnded(row.endsAt, now)
                                ? calculateTimeUntilEnd(row.endsAt, now)
                                : 'Any minute'}
                        </p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {row.endsAt
                                ? formatLocalDateTime(row.endsAt)
                                : 'Waiting for the next rotation'}
                        </p>
                    </div>
                ))}
            </div>
        </section>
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
        <article
            className={cn(
                'bg-card relative flex overflow-hidden rounded-2xl border shadow-sm',
                wishlisted ? 'border-primary/60' : 'border-border',
            )}
        >
            <div
                aria-hidden
                className="bg-mythic/20 pointer-events-none absolute -bottom-16 -left-16 size-56 rounded-full blur-3xl"
            />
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
                    className="absolute top-2 right-2"
                />
            </div>
            <div className="relative flex min-w-0 flex-col justify-center gap-2 p-4 sm:p-6">
                <span className="text-mythic text-xs font-bold tracking-[0.18em] uppercase">
                    {sale.IsBundle ? 'Featured bundle' : 'Featured offer'}
                </span>
                <h3 className="text-lg leading-tight font-bold sm:text-2xl">
                    {item.Name}
                </h3>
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

function BundleBadge() {
    return (
        <span className="bg-mythic rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-sm">
            Bundle
        </span>
    );
}
