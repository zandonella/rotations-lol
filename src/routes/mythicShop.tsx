import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { LuCalendarClock, LuDices, LuHistory } from 'react-icons/lu';
import supabase from '../lib/supabase.ts';
import { useMythicStatus } from '@/lib/mythicStatus';
import MythicShopNotice from '@/components/MythicShopNotice';
import type { MythicSaleWithItemRecord, sectionType } from '@/lib/types';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import {
    absoluteUrl,
    calculateTimeUntilEnd,
    formatLocalDateTime,
    formatLocalTime,
    soonestEnd,
} from '@/lib/utils.ts';
import { ROTATION_DAYS, nextReset } from '@/lib/schedule';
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
    CountdownChip,
    EmptyState,
    ErrorNotice,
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
    // Days between resets. The featured offer has no fixed length.
    periodDays: number | null;
    schedule: (endsAt: string | null) => string;
};

const SECTIONS: SectionConfig[] = [
    {
        id: 'featured',
        section: 'FEATURED',
        title: 'Featured',
        periodDays: null,
        schedule: (endsAt) =>
            endsAt
                ? `The featured offer stays until ${formatLocalDateTime(endsAt)}.`
                : 'The featured offer changes on its own schedule.',
    },
    {
        id: 'biweekly',
        section: 'BIWEEKLY',
        title: 'Biweekly rotation',
        periodDays: ROTATION_DAYS.mythicBiweekly,
        schedule: (endsAt) =>
            endsAt
                ? `Resets every other ${weekday(endsAt)} at ${formatLocalTime(endsAt)}.`
                : 'Resets every other week.',
    },
    {
        id: 'weekly',
        section: 'WEEKLY',
        title: 'Weekly rotation',
        periodDays: ROTATION_DAYS.mythicWeekly,
        schedule: (endsAt) =>
            endsAt
                ? `Resets every ${weekday(endsAt)} at ${formatLocalTime(endsAt)}.`
                : 'Resets every week.',
    },
    {
        id: 'daily',
        section: 'DAILY',
        title: 'Daily deals',
        periodDays: ROTATION_DAYS.mythicDaily,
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
    const { canShowOffers } = useMythicStatus();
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
        // Only fetch offers while the live-patch check permits tracking.
        if (!canShowOffers) return;
        let active = true;
        async function fetchMythicSales() {
            const { data, error } = await supabase
                .from('MythicSale')
                .select('*, CatalogItem(*)')
                .eq('IsActive', true);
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
    }, [reloadKey, canShowOffers]);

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
                // Fixed rotations follow their schedule even when the next
                // rotation has not been picked up yet. Featured offers each
                // end on their own date, so use the next one still running.
                const endsAt =
                    config.periodDays === null
                        ? soonestEnd(
                              sales.filter(
                                  (sale) => Date.parse(sale.SaleEndAt) > now,
                              ),
                          )
                        : nextReset(soonestEnd(sales), config.periodDays, now);
                return { ...config, sales, endsAt };
            }),
        [mythicSales, now],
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

    if (!canShowOffers) {
        return (
            <>
                <Seo page={page} />
                <div className="flex justify-center">
                    <MythicShopNotice />
                </div>
            </>
        );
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
                                                href={itemPath(item)}
                                                subtitle={
                                                    sale.IsBundle
                                                        ? 'Bundle'
                                                        : null
                                                }
                                                wishlisted={isWishlisted(
                                                    item.ItemID,
                                                )}
                                                onToggleWishlist={() =>
                                                    toggle(sale)
                                                }
                                                now={now}
                                                priority={index === 0 && i < 4}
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
                    title="Get an email when a Mythic skin comes back"
                    body="Add the skins you are waiting for to your wishlist. When one of them returns to the Mythic Shop, we send you an email."
                />

                <div className="grid gap-4 md:grid-cols-2">
                    <CrossLink
                        to="/mythic/history"
                        icon={<LuHistory className="size-5" />}
                        title="Mythic Shop history"
                        body="Search past rotations to see when a skin was last in the Mythic Shop."
                    />
                    <CrossLink
                        to="/sanctum-calculator"
                        icon={<LuDices className="size-5" />}
                        title="Sanctum rotation and pity calculator"
                        body="See the current Sanctum banners and how much RP it takes to reach the guaranteed reward."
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
    const withEnds = sections.filter(
        (s): s is typeof s & { endsAt: string } => !!s.endsAt,
    );
    if (withEnds.length === 0) return null;

    return (
        <dl className="border-border bg-card/60 grid grid-cols-2 gap-px overflow-hidden rounded-xl border backdrop-blur sm:grid-cols-4 lg:grid-cols-2">
            {withEnds.map((section) => (
                <div key={section.id} className="bg-card/80 px-4 py-3">
                    <dt className="text-muted-foreground text-xs font-medium">
                        {section.title}
                    </dt>
                    <dd
                        className="mt-0.5 text-lg font-bold tabular-nums"
                        title={formatLocalDateTime(section.endsAt)}
                    >
                        {calculateTimeUntilEnd(section.endsAt, now)}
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
                subtitle="The daily, weekly, and biweekly rotations each reset on their own schedule. Times are shown in your time zone."
            />
            <div className="grid gap-3 sm:grid-cols-3">
                {rows.map((row) => (
                    <div
                        key={row.id}
                        className="border-border bg-card rounded-xl border p-4"
                    >
                        <p className="text-muted-foreground text-sm font-medium">
                            Next{' '}
                            {row.title.replace(' rotation', '').toLowerCase()}{' '}
                            reset
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums">
                            {row.endsAt
                                ? calculateTimeUntilEnd(row.endsAt, now)
                                : 'Not scheduled'}
                        </p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {row.endsAt
                                ? formatLocalDateTime(row.endsAt)
                                : 'This rotation is not running right now.'}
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
