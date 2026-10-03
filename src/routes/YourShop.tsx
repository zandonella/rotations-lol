import { useEffect, useMemo, useState } from 'react';
import { LuCalendarClock, LuSparkles } from 'react-icons/lu';
import supabase from '@/lib/supabase';
import type { YourShopSaleRecord } from '@/lib/types';
import { calculateTimeUntilEnd, cn, formatLocalDateTime } from '@/lib/utils';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import { ErrorNotice, LiveDot, SectionHeader } from '@/components/Section';
import { Skeleton } from '@/components/ui/skeleton';

const page = PAGES.yourShop;
const DAY = 86_400_000;
const WEEKDAYS = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

type Estimate = {
    lastStart: number;
    averageGap: number;
    minGap: number;
    maxGap: number;
    earliest: number;
    likely: number;
    latest: number;
    commonWeekday: string | null;
    commonWeekdayCount: number;
    sampleSize: number;
};

function formatDay(value: string | number, withYear = true) {
    return new Date(value).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: 'long',
        day: 'numeric',
        year: withYear ? 'numeric' : undefined,
    });
}

function daysBetween(from: number, to: number) {
    return Math.round((to - from) / DAY);
}

// Your Shop has no published schedule, so the next window is estimated from
// the gaps between past start dates.
function estimateNext(sales: YourShopSaleRecord[]): Estimate | null {
    const starts = sales
        .map((sale) => Date.parse(sale.SaleStartAt))
        .sort((a, b) => a - b);
    if (starts.length < 3) return null;

    const gaps = starts
        .slice(1)
        .map((start, index) => daysBetween(starts[index], start));
    const averageGap = Math.round(
        gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length,
    );
    const minGap = Math.min(...gaps);
    const maxGap = Math.max(...gaps);
    const lastStart = starts[starts.length - 1];

    const weekdayCounts = new Map<number, number>();
    for (const start of starts) {
        const weekday = new Date(start).getUTCDay();
        weekdayCounts.set(weekday, (weekdayCounts.get(weekday) ?? 0) + 1);
    }
    const [topWeekday, topCount] = [...weekdayCounts.entries()].sort(
        (a, b) => b[1] - a[1],
    )[0];

    return {
        lastStart,
        averageGap,
        minGap,
        maxGap,
        earliest: lastStart + minGap * DAY,
        likely: lastStart + averageGap * DAY,
        latest: lastStart + maxGap * DAY,
        commonWeekday:
            topCount > starts.length / 2 ? WEEKDAYS[topWeekday] : null,
        commonWeekdayCount: topCount,
        sampleSize: starts.length,
    };
}

export default function YourShop() {
    const now = useNow();
    const [sales, setSales] = useState<YourShopSaleRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [error, setError] = useState(false);

    function retry() {
        setLoading(true);
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
        async function fetchYourShops() {
            const { data, error: fetchError } = await supabase
                .from('YourShopSale')
                .select('*')
                .order('SaleStartAt', { ascending: false });

            setError(Boolean(fetchError));
            setSales(fetchError ? [] : ((data ?? []) as YourShopSaleRecord[]));
            setLoading(false);
        }
        fetchYourShops();
    }, [reloadKey]);

    const active = useMemo(
        () =>
            sales.find(
                (sale) =>
                    sale.IsActive &&
                    Date.parse(sale.SaleStartAt) <= now &&
                    now < Date.parse(sale.SaleEndAt),
            ) ?? null,
        [sales, now],
    );
    const estimate = useMemo(() => estimateNext(sales), [sales]);
    const years = useMemo(() => {
        const set = new Set(sales.map((sale) => sale.SaleStartAt.slice(0, 4)));
        return [...set].sort().join(' and ');
    }, [sales]);

    let status: React.ReactNode;
    if (loading) {
        status = <Skeleton className="h-56 w-full rounded-2xl" />;
    } else if (error) {
        status = (
            <ErrorNotice
                message="The latest Your Shop status could not be loaded. Please try again."
                onRetry={retry}
            />
        );
    } else if (active) {
        status = <LiveCard sale={active} now={now} />;
    } else if (estimate) {
        status = <EstimateCard estimate={estimate} now={now} />;
    } else {
        status = (
            <StatusShell tone="muted" eyebrow="Not live">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Your Shop is not live right now
                </h2>
                <p className="text-muted-foreground mt-3 max-w-xl leading-7">
                    The League client is not reporting an active Your Shop. This
                    page updates automatically when a new one opens.
                </p>
            </StatusShell>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader page={page} />

            <div className="flex flex-col gap-16 pt-8">
                <section aria-label="Your Shop status">{status}</section>

                <AdSlot placement="content" />

                <section className="flex flex-col gap-5">
                    <SectionHeader
                        title={`LoL Your Shop dates${years ? ` for ${years}` : ''}`}
                        subtitle="Every Your Shop we have recorded, read from the League of Legends client. Dates are shown in UTC."
                    />
                    {loading ? (
                        <Skeleton className="h-64 w-full rounded-xl" />
                    ) : (
                        <DatesTable sales={sales} now={now} />
                    )}
                </section>

                {estimate && (
                    <section className="flex max-w-3xl flex-col gap-4">
                        <SectionHeader title="How the next Your Shop date is estimated" />
                        <div className="text-muted-foreground space-y-4 leading-7">
                            <p>
                                Riot Games does not publish a Your Shop schedule
                                in advance. Across the last{' '}
                                {estimate.sampleSize} Your Shops, a new one
                                opened on average {estimate.averageGap} days
                                after the previous one started, with gaps as
                                short as {estimate.minGap} days and as long as{' '}
                                {estimate.maxGap} days.
                            </p>
                            <p>
                                Your Shop usually launches alongside a game
                                patch.
                                {estimate.commonWeekday &&
                                    ` ${estimate.commonWeekdayCount} of the last ${estimate.sampleSize} opened on a ${estimate.commonWeekday}, so that is the most likely day to check the client.`}{' '}
                                The estimate above updates automatically, and
                                the status switches to a live countdown as soon
                                as a new Your Shop appears.
                            </p>
                        </div>
                    </section>
                )}

                <section className="flex max-w-3xl flex-col gap-4">
                    <SectionHeader title="How Your Shop works" />
                    <div className="text-muted-foreground space-y-4 leading-7">
                        <p>
                            Your Shop, which many players still call My Shop, is
                            the personalized skin sale in League of Legends.
                            Every player gets six offers in the client store,
                            each discounted between 20% and 70%. The offers are
                            chosen from the champions you have played over
                            roughly the last six months, the skins you already
                            own, and what similar players tend to buy.
                        </p>
                        <p>
                            Your six offers are locked for the whole sale, and
                            there is no way to reroll or refresh them. Each Your
                            Shop normally lasts three to four weeks, so you have
                            time to think before you buy.
                        </p>
                        <p>
                            Most offers are skins priced at 1350 RP or less.
                            Ultimate skins, brand new releases, and Limited or
                            Prestige content never appear, although Riot
                            sometimes includes Legendary skins for special
                            occasions like the holiday season or Worlds.
                        </p>
                    </div>
                </section>

                <WishlistCta
                    location="your-shop"
                    title="Do not wait months for a discount"
                    body="Your Shop only comes around a few times a year, but skin sales and the Mythic Shop rotate every week. Wishlist the skins you want and we will email you the moment one goes on sale."
                />
                <SupportCard location="your-shop" />
                <FAQSection FAQs={page.faqs} title="Your Shop FAQ" />
            </div>
        </div>
    );
}

function StatusShell({
    tone,
    eyebrow,
    children,
}: {
    tone: 'live' | 'soon' | 'muted';
    eyebrow: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div
            className={cn(
                'relative overflow-hidden rounded-2xl border p-6 sm:p-8',
                tone === 'live' &&
                    'border-success/50 from-success/15 via-card to-card bg-gradient-to-br',
                tone === 'soon' &&
                    'border-primary/40 from-primary/15 via-card to-card bg-gradient-to-br',
                tone === 'muted' && 'border-border bg-card',
            )}
        >
            <p
                className={cn(
                    'mb-4 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase',
                    tone === 'live' ? 'text-success' : 'text-highlight',
                    tone === 'muted' && 'text-muted-foreground',
                )}
            >
                {eyebrow}
            </p>
            {children}
        </div>
    );
}

function LiveCard({ sale, now }: { sale: YourShopSaleRecord; now: number }) {
    const total = Date.parse(sale.SaleEndAt) - Date.parse(sale.SaleStartAt);
    const elapsed = now - Date.parse(sale.SaleStartAt);
    const percent = Math.min(
        100,
        Math.max(0, Math.round((elapsed / total) * 100)),
    );

    return (
        <StatusShell
            tone="live"
            eyebrow={
                <>
                    <LiveDot /> Live now
                </>
            }
        >
            <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Your Shop is live right now
                    </h2>
                    <p className="text-muted-foreground mt-3 max-w-xl leading-7">
                        Open the League client before{' '}
                        {formatLocalDateTime(sale.SaleEndAt)} to reveal your six
                        personalized skin discounts.
                    </p>
                </div>
                <div className="md:text-right">
                    <p className="text-muted-foreground text-sm">Closes in</p>
                    <p className="text-4xl font-extrabold tabular-nums">
                        {calculateTimeUntilEnd(sale.SaleEndAt, now)}
                    </p>
                </div>
            </div>
            <div className="mt-8">
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                    <div
                        className="bg-success h-full rounded-full"
                        style={{ width: `${percent}%` }}
                    />
                </div>
                <div className="text-muted-foreground mt-2 flex justify-between text-xs">
                    <span>Opened {formatDay(sale.SaleStartAt, false)}</span>
                    <span>Closes {formatDay(sale.SaleEndAt, false)}</span>
                </div>
            </div>
        </StatusShell>
    );
}

function EstimateCard({ estimate, now }: { estimate: Estimate; now: number }) {
    const sinceLast = daysBetween(estimate.lastStart, now);
    const untilLikely = daysBetween(now, estimate.likely);

    let headline: string;
    let body: string;
    if (now < estimate.earliest) {
        headline = `The next Your Shop should open around ${formatDay(estimate.likely)}`;
        body = `That is about ${untilLikely} days from now. Based on past gaps, it is unlikely to open before ${formatDay(estimate.earliest, false)}.`;
    } else if (now < estimate.likely) {
        headline = `The next Your Shop could open any week now`;
        body = `Our best estimate is ${formatDay(estimate.likely)}, which is ${untilLikely} days away. Past Your Shops have opened as early as ${estimate.minGap} days after the one before.`;
    } else if (now < estimate.latest) {
        headline = 'The next Your Shop is due any day now';
        body = `Based on the average gap, the next Your Shop was expected around ${formatDay(estimate.likely, false)}. The longest gap we have recorded is ${estimate.maxGap} days, which points to ${formatDay(estimate.latest)} at the latest.`;
    } else {
        headline = 'This is the longest wait for Your Shop we have recorded';
        body = `It has been ${sinceLast} days since the last Your Shop opened, which is longer than any previous gap. Riot may have changed the schedule, and this page will update the moment a new one appears.`;
    }

    // Position of today on the earliest to latest window.
    const span = estimate.latest - estimate.lastStart;
    const marker = (value: number) =>
        Math.min(100, Math.max(0, ((value - estimate.lastStart) / span) * 100));

    return (
        <StatusShell
            tone={now >= estimate.earliest ? 'soon' : 'muted'}
            eyebrow={
                <>
                    <LuCalendarClock className="size-4" aria-hidden />
                    Not live right now
                </>
            }
        >
            <h2 className="max-w-3xl text-2xl font-extrabold tracking-tight sm:text-3xl">
                {headline}
            </h2>
            <p className="text-muted-foreground mt-3 max-w-2xl leading-7">
                {body}
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Fact
                    label="Days since the last Your Shop"
                    value={String(sinceLast)}
                />
                <Fact
                    label="Average gap"
                    value={`${estimate.averageGap} days`}
                />
                <Fact
                    label="Best estimate"
                    value={formatDay(estimate.likely, false)}
                />
                <Fact
                    label="Likely window"
                    value={`${formatDay(estimate.earliest, false)} to ${formatDay(estimate.latest, false)}`}
                    small
                />
            </dl>

            <div className="mt-12" aria-hidden>
                <div className="bg-muted relative h-2 rounded-full">
                    <div
                        className="bg-primary/35 absolute inset-y-0 rounded-full"
                        style={{
                            left: `${marker(estimate.earliest)}%`,
                            right: '0%',
                        }}
                    />
                    <div
                        className="bg-primary absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
                        style={{ left: `${marker(estimate.likely)}%` }}
                    />
                    <div
                        className="border-foreground bg-background absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                        style={{ left: `${marker(now)}%` }}
                    />
                    <span
                        className="absolute -top-7 -translate-x-1/2 text-xs font-semibold whitespace-nowrap"
                        style={{
                            left: `${Math.min(94, Math.max(6, marker(now)))}%`,
                        }}
                    >
                        Today
                    </span>
                </div>
                <div className="text-muted-foreground mt-2 flex justify-between text-xs">
                    <span>
                        Last opened {formatDay(estimate.lastStart, false)}
                    </span>
                    <span>Longest gap {formatDay(estimate.latest, false)}</span>
                </div>
                <div className="text-muted-foreground mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                    <span className="flex items-center gap-1.5">
                        <span className="bg-primary size-2.5 rounded-full" />
                        Best estimate
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="bg-primary/35 h-2 w-4 rounded-full" />
                        Likely window
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="border-foreground size-2.5 rounded-full border-2" />
                        Today
                    </span>
                </div>
            </div>

            <p className="text-muted-foreground mt-6 flex items-center gap-2 text-xs">
                <LuSparkles className="size-3.5" aria-hidden />
                This is an estimate from past dates. Riot announces each Your
                Shop separately.
            </p>
        </StatusShell>
    );
}

function Fact({
    label,
    value,
    small = false,
}: {
    label: string;
    value: string;
    small?: boolean;
}) {
    return (
        <div className="border-border bg-background/60 rounded-xl border px-4 py-3">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd
                className={cn(
                    'mt-1 font-bold tabular-nums',
                    small ? 'text-sm leading-6' : 'text-xl',
                )}
            >
                {value}
            </dd>
        </div>
    );
}

function DatesTable({
    sales,
    now,
}: {
    sales: YourShopSaleRecord[];
    now: number;
}) {
    const ordered = [...sales].sort((a, b) =>
        b.SaleStartAt.localeCompare(a.SaleStartAt),
    );

    return (
        <div className="border-border overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground text-xs tracking-wide uppercase">
                    <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">
                            Opened
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                            Closed
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                            Length
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                            Gap since previous
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                            Status
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-border divide-y">
                    {ordered.map((sale, index) => {
                        const previous = ordered[index + 1];
                        const live =
                            sale.IsActive &&
                            Date.parse(sale.SaleStartAt) <= now &&
                            now < Date.parse(sale.SaleEndAt);
                        return (
                            <tr key={sale.ShopName} className="bg-card">
                                <td className="px-4 py-3 font-semibold whitespace-nowrap">
                                    {formatDay(sale.SaleStartAt)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                    {formatDay(sale.SaleEndAt)}
                                </td>
                                <td className="px-4 py-3 tabular-nums">
                                    {daysBetween(
                                        Date.parse(sale.SaleStartAt),
                                        Date.parse(sale.SaleEndAt),
                                    )}{' '}
                                    days
                                </td>
                                <td className="text-muted-foreground px-4 py-3 tabular-nums">
                                    {previous
                                        ? `${daysBetween(Date.parse(previous.SaleStartAt), Date.parse(sale.SaleStartAt))} days`
                                        : 'First recorded'}
                                </td>
                                <td className="px-4 py-3">
                                    {live ? (
                                        <span className="text-success inline-flex items-center gap-1.5 font-semibold">
                                            <LiveDot /> Live
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            Ended
                                        </span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
