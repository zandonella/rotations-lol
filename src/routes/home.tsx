import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
    LuArrowRight,
    LuBell,
    LuCalculator,
    LuCalendarDays,
    LuCheck,
    LuHeart,
    LuHistory,
    LuSearch,
    LuTrophy,
} from 'react-icons/lu';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/providers/AuthContext';
import { useAuthModal } from '@/providers/AuthModalContext';
import supabase from '@/lib/supabase';
import type {
    CatalogSaleWithItemRecord,
    MythicSaleWithItemRecord,
    SanctumSaleWithItemRecord,
    YourShopSaleRecord,
} from '@/lib/types';
import { calculateTimeUntilEnd, cn, hasEnded, soonestEnd } from '@/lib/utils';
import { track } from '@/lib/umami';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import AdSlot from '@/components/AdSlot';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import { LiveDot } from '@/components/Section';
import RPIcon from '@/assets/RPIcon.png';
import MEIcon from '@/assets/MEIcon.png';

const page = PAGES.home;
const CATALOG_COUNT = '16,000+';

type HomeSnapshot = {
    sales: CatalogSaleWithItemRecord[];
    mythic: MythicSaleWithItemRecord[];
    sanctum: SanctumSaleWithItemRecord[];
    yourShop: YourShopSaleRecord | null;
};

export default function Home() {
    const now = useNow();
    const [snapshot, setSnapshot] = useState<HomeSnapshot>({
        sales: [],
        mythic: [],
        sanctum: [],
        yourShop: null,
    });
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        async function fetchHomeSnapshot() {
            const [salesResult, mythicResult, sanctumResult, yourShopResult] =
                await Promise.all([
                    supabase
                        .from('CatalogSale')
                        .select('*, CatalogItem(*, Skinline(*, Universe(*)))')
                        .eq('IsActive', true)
                        .eq('Currency', 'RP'),
                    supabase
                        .from('MythicSale')
                        .select('*, CatalogItem(*)')
                        .eq('IsActive', true),
                    supabase
                        .from('SanctumSale')
                        .select('*, CatalogItem(*)')
                        .eq('IsActive', true),
                    supabase
                        .from('YourShopSale')
                        .select('*')
                        .order('SaleStartAt', { ascending: false })
                        .limit(1),
                ]);

            if (salesResult.error || mythicResult.error) {
                setErrorMsg(
                    'Live shop data is taking a break. You can still browse the catalog and set up alerts.',
                );
            }

            setSnapshot({
                sales: (salesResult.data || []) as CatalogSaleWithItemRecord[],
                mythic: (mythicResult.data || []) as MythicSaleWithItemRecord[],
                sanctum: (sanctumResult.data ||
                    []) as SanctumSaleWithItemRecord[],
                yourShop:
                    ((yourShopResult.data || [])[0] as YourShopSaleRecord) ??
                    null,
            });
            setLoading(false);
        }

        fetchHomeSnapshot();
    }, []);

    const live = useMemo(() => {
        const weeklySkins = snapshot.sales
            .filter((sale) => sale.CatalogItem.ItemType === 1)
            .sort((a, b) => b.PercentOff - a.PercentOff);
        const mythicSkins = [...snapshot.mythic].sort((a, b) => {
            const rank = { FEATURED: 0, BIWEEKLY: 1, WEEKLY: 2, DAILY: 3 };
            return rank[a.Section] - rank[b.Section] || b.Price - a.Price;
        });
        const yourShop = snapshot.yourShop;
        const yourShopLive =
            !!yourShop &&
            yourShop.IsActive &&
            Date.parse(yourShop.SaleStartAt) <= now &&
            now < Date.parse(yourShop.SaleEndAt);

        return {
            weeklySkins,
            mythicSkins,
            salesEnd: soonestEnd(
                snapshot.sales.filter((sale) => !sale.Limited),
            ),
            mythicDailyEnd: soonestEnd(
                snapshot.mythic.filter((sale) => sale.Section === 'DAILY'),
            ),
            bestDiscount: weeklySkins[0]?.PercentOff ?? 0,
            yourShopLive,
            yourShopEnd: yourShopLive ? yourShop!.SaleEndAt : null,
        };
    }, [snapshot, now]);

    return (
        <>
            <Seo page={page} />

            <Hero
                loading={loading}
                mythic={live.mythicSkins}
                sales={live.weeklySkins}
            />

            <div className="flex flex-col gap-16 sm:gap-20">
                <section
                    aria-labelledby="live-now"
                    className="flex flex-col gap-6"
                >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-success flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
                                <LiveDot /> Live right now
                            </p>
                            <h2
                                id="live-now"
                                className="mt-2 text-3xl font-bold tracking-tight"
                            >
                                What is in the LoL shop today
                            </h2>
                        </div>
                        <p className="text-muted-foreground max-w-md text-sm leading-6">
                            Pulled straight from the League client and refreshed
                            after every reset, so you never have to open the
                            store to check.
                        </p>
                    </div>

                    {errorMsg && (
                        <p className="border-border bg-card text-muted-foreground rounded-xl border p-4 text-sm">
                            {errorMsg}
                        </p>
                    )}

                    <div className="grid gap-4 lg:grid-cols-2">
                        <ShopPanel
                            to="/mythic"
                            tone="mythic"
                            title="Mythic Shop"
                            cta="See the full Mythic Shop"
                            loading={loading}
                            count={snapshot.mythic.length}
                            countLabel="offers"
                            timerLabel="Daily reset in"
                            endsAt={live.mythicDailyEnd}
                            now={now}
                            items={live.mythicSkins.slice(0, 5).map((sale) => ({
                                id: sale.OfferID,
                                name: sale.CatalogItem.Name,
                                image: sale.CatalogItem.ImageURL,
                                price: sale.Price,
                                icon: MEIcon,
                            }))}
                        />
                        <ShopPanel
                            to="/sales"
                            tone="gold"
                            title="Skin sale this week"
                            cta="See every skin on sale"
                            loading={loading}
                            count={live.weeklySkins.length}
                            countLabel="skins on sale"
                            timerLabel="Sale ends in"
                            endsAt={live.salesEnd}
                            now={now}
                            items={live.weeklySkins.slice(0, 5).map((sale) => ({
                                id: sale.SaleID,
                                name: sale.CatalogItem.Name,
                                image: sale.CatalogItem.ImageURL,
                                price: sale.SalePrice,
                                icon: RPIcon,
                                discount: sale.PercentOff,
                            }))}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                        <ToolCard
                            to="/sanctum-calculator"
                            icon={<LuCalculator />}
                            title="Sanctum rotation"
                            status={
                                loading
                                    ? null
                                    : snapshot.sanctum.length > 0
                                      ? `${snapshot.sanctum.length} banner${snapshot.sanctum.length === 1 ? '' : 's'} live`
                                      : 'No banners live'
                            }
                            body="Current banners, pity limits, and the real RP cost."
                        />
                        <ToolCard
                            to="/your-shop"
                            icon={<LuCalendarDays />}
                            title="Your Shop"
                            status={
                                loading
                                    ? null
                                    : live.yourShopLive && live.yourShopEnd
                                      ? `Live, ends in ${calculateTimeUntilEnd(live.yourShopEnd, now)}`
                                      : 'Not live, see the estimate'
                            }
                            highlight={live.yourShopLive}
                            body="Live status and when the next Your Shop should open."
                        />
                        <ToolCard
                            to="/mythic/history"
                            icon={<LuHistory />}
                            title="Mythic Shop history"
                            status="Every past rotation"
                            body="Check when a skin was last in the Mythic Shop."
                        />
                        <ToolCard
                            to="/leaderboard"
                            icon={<LuTrophy />}
                            title="Most wishlisted"
                            status="Top 20 skins"
                            body="The skins the community is waiting on most."
                        />
                    </div>
                </section>

                <AdSlot placement="content" />

                <HowItWorks />

                <section className="border-border grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-3">
                    <BigStat
                        value={CATALOG_COUNT}
                        label="Cosmetics in the catalog"
                    />
                    <BigStat
                        value={
                            loading
                                ? null
                                : String(
                                      snapshot.mythic.length +
                                          snapshot.sales.length,
                                  )
                        }
                        label="Offers live right now"
                    />
                    <BigStat
                        value={
                            live.bestDiscount
                                ? `${live.bestDiscount}%`
                                : loading
                                  ? null
                                  : 'None'
                        }
                        label="Best skin discount this week"
                    />
                </section>

                <SupportCard location="home" />

                <FAQSection FAQs={page.faqs} />
            </div>
        </>
    );
}

function Hero({
    loading,
    mythic,
    sales,
}: {
    loading: boolean;
    mythic: MythicSaleWithItemRecord[];
    sales: CatalogSaleWithItemRecord[];
}) {
    const { session } = useAuth();
    const { openModal } = useAuthModal();

    const preview = [
        ...mythic.slice(0, 2).map((sale) => ({
            name: sale.CatalogItem.Name,
            image: sale.CatalogItem.ImageURL,
            label: 'Mythic Shop',
        })),
        ...sales.slice(0, 2).map((sale) => ({
            name: sale.CatalogItem.Name,
            image: sale.CatalogItem.ImageURL,
            label: `${sale.PercentOff}% off`,
        })),
    ].slice(0, 4);

    return (
        <section className="hero-glow relative -mx-4 mb-14 overflow-hidden px-4 pt-10 pb-12 sm:-mx-6 sm:px-6 sm:pt-16 lg:mb-20">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                <div className="animate-fade-up">
                    <p className="border-border bg-card/60 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur">
                        <LiveDot />
                        The League of Legends shop tracker
                    </p>
                    <h1 className="mt-5 max-w-2xl text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                        Today’s League of Legends shop,{' '}
                        <span className="from-primary to-mythic bg-gradient-to-r bg-clip-text text-transparent">
                            tracked live.
                        </span>
                    </h1>
                    <p className="text-muted-foreground mt-5 max-w-xl text-base leading-7 sm:text-lg">
                        {page.intro}
                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button
                            asChild
                            size="lg"
                            className="h-12 px-6 text-base font-semibold"
                        >
                            <Link to="/mythic">
                                See today’s Mythic Shop
                                <LuArrowRight />
                            </Link>
                        </Button>
                        {session ? (
                            <Button
                                asChild
                                size="lg"
                                variant="outline"
                                className="h-12 px-6 text-base"
                            >
                                <Link to="/wishlist">
                                    <LuHeart /> My wishlist
                                </Link>
                            </Button>
                        ) : (
                            <Button
                                size="lg"
                                variant="outline"
                                className="h-12 cursor-pointer px-6 text-base"
                                onClick={() => {
                                    track('cta_signup_click', {
                                        location: 'home-hero',
                                    });
                                    openModal('sign-up');
                                }}
                            >
                                <LuBell /> Get free alerts
                            </Button>
                        )}
                    </div>

                    <ul className="text-muted-foreground mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        {[
                            'Free forever',
                            'No Riot login needed',
                            `${CATALOG_COUNT} cosmetics`,
                        ].map((text) => (
                            <li key={text} className="flex items-center gap-2">
                                <LuCheck
                                    className="text-success size-4"
                                    aria-hidden
                                />
                                {text}
                            </li>
                        ))}
                    </ul>
                </div>

                {(loading || preview.length > 0) && (
                    <div
                        className="relative mx-auto hidden w-full max-w-md sm:block lg:max-w-none"
                        aria-hidden={loading}
                    >
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            {loading
                                ? Array.from({ length: 4 }).map((_, index) => (
                                      <Skeleton
                                          key={index}
                                          className={cn(
                                              'aspect-square rounded-2xl',
                                              index % 2 === 1 &&
                                                  'translate-y-6',
                                          )}
                                      />
                                  ))
                                : preview.map((item, index) => (
                                      <figure
                                          key={item.name}
                                          className={cn(
                                              'group border-border/60 relative aspect-square overflow-hidden rounded-2xl border shadow-xl',
                                              index % 2 === 1 &&
                                                  'translate-y-6',
                                          )}
                                      >
                                          <img
                                              src={item.image}
                                              alt={item.name}
                                              width={380}
                                              height={380}
                                              fetchPriority={
                                                  index < 2 ? 'high' : 'auto'
                                              }
                                              className="size-full object-cover transition duration-700 group-hover:scale-105"
                                          />
                                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                                          <figcaption className="absolute inset-x-0 bottom-0 p-3">
                                              <span className="bg-background/85 text-foreground rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                                                  {item.label}
                                              </span>
                                              <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-white">
                                                  {item.name}
                                              </p>
                                          </figcaption>
                                      </figure>
                                  ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

type PanelItem = {
    id: string;
    name: string;
    image: string;
    price: number;
    icon: string;
    discount?: number;
};

function ShopPanel({
    to,
    tone,
    title,
    cta,
    loading,
    count,
    countLabel,
    timerLabel,
    endsAt,
    now,
    items,
}: {
    to: string;
    tone: 'gold' | 'mythic';
    title: string;
    cta: string;
    loading: boolean;
    count: number;
    countLabel: string;
    timerLabel: string;
    endsAt: string | null;
    now: number;
    items: PanelItem[];
}) {
    return (
        <Link
            to={to}
            className={cn(
                'group bg-card relative flex flex-col gap-5 overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:p-6',
                tone === 'mythic'
                    ? 'border-mythic/30 hover:border-mythic/60'
                    : 'border-primary/25 hover:border-primary/55',
            )}
        >
            <div
                aria-hidden
                className={cn(
                    'pointer-events-none absolute -top-20 -right-20 size-56 rounded-full blur-3xl',
                    tone === 'mythic' ? 'bg-mythic/20' : 'bg-primary/15',
                )}
            />
            <div className="relative flex items-start justify-between gap-4">
                <div>
                    <h3 className="text-xl font-bold tracking-tight">
                        {title}
                    </h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {loading
                            ? 'Loading live data'
                            : `${count} ${countLabel}`}
                    </p>
                </div>
                {endsAt && !loading && (
                    <div className="text-right">
                        <p className="text-muted-foreground text-xs">
                            {timerLabel}
                        </p>
                        <p className="text-lg font-bold tabular-nums">
                            {hasEnded(endsAt, now)
                                ? 'Any minute'
                                : calculateTimeUntilEnd(endsAt, now)}
                        </p>
                    </div>
                )}
            </div>

            <div className="relative grid grid-cols-5 gap-2">
                {loading
                    ? Array.from({ length: 5 }).map((_, index) => (
                          <Skeleton
                              key={index}
                              className="aspect-square rounded-lg"
                          />
                      ))
                    : items.map((item) => (
                          <div key={item.id} className="min-w-0">
                              <div className="border-border/60 relative aspect-square overflow-hidden rounded-lg border">
                                  <img
                                      src={item.image}
                                      alt={item.name}
                                      width={160}
                                      height={160}
                                      loading="lazy"
                                      decoding="async"
                                      className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
                                  />
                                  {!!item.discount && (
                                      <span className="bg-primary text-primary-foreground absolute top-1 left-1 rounded px-1 text-[10px] font-extrabold">
                                          -{item.discount}%
                                      </span>
                                  )}
                              </div>
                              <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold tabular-nums">
                                  <img
                                      src={item.icon}
                                      alt=""
                                      className="size-3.5"
                                  />
                                  {item.price.toLocaleString('en-US')}
                              </p>
                          </div>
                      ))}
            </div>

            <span
                className={cn(
                    'relative mt-auto inline-flex items-center gap-2 text-sm font-semibold',
                    tone === 'mythic' ? 'text-mythic' : 'text-highlight',
                )}
            >
                {cta}
                <LuArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
        </Link>
    );
}

function ToolCard({
    to,
    icon,
    title,
    status,
    body,
    highlight = false,
}: {
    to: string;
    icon: React.ReactNode;
    title: string;
    status: string | null;
    body: string;
    highlight?: boolean;
}) {
    return (
        <Link
            to={to}
            className="group border-border bg-card hover:border-primary/40 flex flex-col gap-3 rounded-2xl border p-4 transition-colors sm:p-5"
        >
            <div className="flex items-center justify-between">
                <span className="bg-accent text-foreground flex size-10 items-center justify-center rounded-xl [&_svg]:size-5">
                    {icon}
                </span>
                <LuArrowRight className="text-muted-foreground group-hover:text-foreground size-4 transition-all group-hover:translate-x-0.5" />
            </div>
            <div>
                <h3 className="font-semibold">{title}</h3>
                {status === null ? (
                    <Skeleton className="mt-1.5 h-4 w-28" />
                ) : (
                    <p
                        className={cn(
                            'mt-0.5 flex items-center gap-1.5 text-sm font-semibold',
                            highlight ? 'text-success' : 'text-highlight',
                        )}
                    >
                        {highlight && <LiveDot />}
                        {status}
                    </p>
                )}
                <p className="text-muted-foreground mt-2 hidden text-sm leading-6 sm:block">
                    {body}
                </p>
            </div>
        </Link>
    );
}

function HowItWorks() {
    const { session } = useAuth();
    const { openModal } = useAuthModal();
    const steps = [
        {
            icon: <LuSearch />,
            title: 'Find the skin you want',
            body: 'Search more than 16,000 League of Legends skins, chromas, emotes, and icons, even ones that are not in the shop today.',
        },
        {
            icon: <LuHeart />,
            title: 'Add it to your wishlist',
            body: 'Save up to 50 items. There is nothing to install and no Riot login, just an email address.',
        },
        {
            icon: <LuBell />,
            title: 'Get an email when it is back',
            body: 'We check every skin sale and Mythic Shop rotation and send one email when something on your list shows up.',
        },
    ];

    return (
        <section aria-labelledby="how-it-works" className="flex flex-col gap-8">
            <div className="max-w-2xl">
                <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
                    Skin alerts
                </p>
                <h2
                    id="how-it-works"
                    className="mt-2 text-3xl font-bold tracking-tight"
                >
                    Stop checking the shop. Let it tell you.
                </h2>
            </div>
            <ol className="grid gap-4 md:grid-cols-3">
                {steps.map((step, index) => (
                    <li
                        key={step.title}
                        className="border-border bg-card relative rounded-2xl border p-6"
                    >
                        <span className="text-muted-foreground/40 absolute top-5 right-6 text-4xl font-extrabold tabular-nums">
                            {index + 1}
                        </span>
                        <span className="bg-primary/15 text-highlight flex size-11 items-center justify-center rounded-xl [&_svg]:size-5">
                            {step.icon}
                        </span>
                        <h3 className="mt-4 text-lg font-semibold">
                            {step.title}
                        </h3>
                        <p className="text-muted-foreground mt-2 text-sm leading-6">
                            {step.body}
                        </p>
                    </li>
                ))}
            </ol>
            <div className="flex flex-wrap gap-3">
                {session ? (
                    <Button asChild size="lg">
                        <Link to="/catalog">Find skins to wishlist</Link>
                    </Button>
                ) : (
                    <Button
                        size="lg"
                        className="cursor-pointer"
                        onClick={() => {
                            track('cta_signup_click', {
                                location: 'home-how-it-works',
                            });
                            openModal('sign-up');
                        }}
                    >
                        Create a free account
                    </Button>
                )}
                <Button asChild size="lg" variant="outline">
                    <Link to="/catalog">Browse the catalog</Link>
                </Button>
            </div>
        </section>
    );
}

function BigStat({ value, label }: { value: string | null; label: string }) {
    return (
        <div className="bg-card px-6 py-7">
            {value === null ? (
                <Skeleton className="h-10 w-24" />
            ) : (
                <p className="text-4xl font-extrabold tracking-tight tabular-nums">
                    {value}
                </p>
            )}
            <p className="text-muted-foreground mt-2 text-sm">{label}</p>
        </div>
    );
}
