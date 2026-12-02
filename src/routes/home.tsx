import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
    LuBell,
    LuCalculator,
    LuCalendarDays,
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
import { useMythicStatus } from '@/lib/mythicStatus';
import type {
    CatalogSaleWithItemRecord,
    MythicSaleWithItemRecord,
    SanctumSaleWithItemRecord,
    YourShopSaleRecord,
} from '@/lib/types';
import { calculateTimeUntilEnd, cn, soonestEnd } from '@/lib/utils';
import { RIOT_TIME_ZONE, ROTATION_DAYS, nextReset } from '@/lib/schedule';
import { track } from '@/lib/umami';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import { itemPath } from '@/content/items';
import Seo from '@/components/Seo';
import AdSlot from '@/components/AdSlot';
import MythicShopNotice from '@/components/MythicShopNotice';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import RPIcon from '@/assets/RPIcon.png';
import MEIcon from '@/assets/MEIcon.png';

const page = PAGES.home;
const CATALOG_COUNT = '16,000+';
const LEADERBOARD_SIZE = 50;

type HomeSnapshot = {
    sales: CatalogSaleWithItemRecord[];
    mythic: MythicSaleWithItemRecord[];
    sanctum: SanctumSaleWithItemRecord[];
    yourShop: YourShopSaleRecord | null;
};

// Average discount across every weekly skin sale on record. Limited sales are
// left out because most of them are time limited offers at full price.
async function fetchAverageSkinDiscount(): Promise<number | null> {
    const pageSize = 1000;
    let total = 0;
    let count = 0;
    for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
            .from('CatalogSale')
            .select('PercentOff')
            .eq('Currency', 'RP')
            .eq('ItemType', 1)
            .eq('Limited', false)
            .gt('PercentOff', 0)
            .order('SaleID', { ascending: true })
            .range(from, from + pageSize - 1);
        if (error) return null;
        for (const row of data ?? []) {
            total += row.PercentOff;
            count += 1;
        }
        if (!data || data.length < pageSize) break;
    }
    return count > 0 ? Math.round(total / count) : null;
}

export default function Home() {
    const now = useNow();
    const { canShowOffers } = useMythicStatus();
    const [snapshot, setSnapshot] = useState<HomeSnapshot>({
        sales: [],
        mythic: [],
        sanctum: [],
        yourShop: null,
    });
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [averageDiscount, setAverageDiscount] = useState<
        number | null | undefined
    >(undefined);

    useEffect(() => {
        let active = true;
        async function fetchHomeSnapshot() {
            const [salesResult, mythicResult, sanctumResult, yourShopResult] =
                await Promise.all([
                    supabase
                        .from('CatalogSale')
                        .select('*, CatalogItem(*, Skinline(*, Universe(*)))')
                        .eq('IsActive', true)
                        .eq('Currency', 'RP'),
                    canShowOffers
                        ? supabase
                              .from('MythicSale')
                              .select('*, CatalogItem(*)')
                              .eq('IsActive', true)
                        : Promise.resolve({ data: [], error: null }),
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

            if (!active) return;
            if (salesResult.error || mythicResult.error) {
                setErrorMsg(
                    'The live shop data did not load. Refresh the page to try again.',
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
        return () => {
            active = false;
        };
    }, [canShowOffers]);

    useEffect(() => {
        fetchAverageSkinDiscount().then(setAverageDiscount);
    }, []);

    const live = useMemo(() => {
        const weeklySkins = snapshot.sales
            .filter(
                (sale) => sale.CatalogItem.ItemType === 1 && !sale.Limited,
            )
            .sort((a, b) => b.PercentOff - a.PercentOff);
        const mythic = canShowOffers ? snapshot.mythic : [];
        const mythicSkins = [...mythic].sort((a, b) => {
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
            salesReset: nextReset(
                soonestEnd(weeklySkins),
                ROTATION_DAYS.skinSale,
                now,
                RIOT_TIME_ZONE,
            ),
            mythicReset: nextReset(
                soonestEnd(
                    mythic.filter((sale) => sale.Section === 'DAILY'),
                ),
                ROTATION_DAYS.mythicDaily,
                now,
            ),
            yourShopLive,
            yourShopEnd: yourShopLive ? yourShop!.SaleEndAt : null,
        };
    }, [snapshot, now, canShowOffers]);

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
                    <h2
                        id="live-now"
                        className="text-3xl font-bold tracking-tight"
                    >
                        What is in the LoL shop today
                    </h2>

                    {errorMsg && (
                        <p className="border-border bg-card text-muted-foreground rounded-xl border p-4 text-sm">
                            {errorMsg}
                        </p>
                    )}

                    <div className="grid gap-4 lg:grid-cols-2">
                        {canShowOffers ? (
                            <ShopPanel
                                to="/mythic"
                                tone="mythic"
                                title="Mythic Shop"
                                cta="See the full Mythic Shop"
                                loading={loading}
                                count={live.mythicSkins.length}
                                countLabel="offers"
                                timerLabel="Daily reset in"
                                resetsAt={live.mythicReset}
                                now={now}
                                items={live.mythicSkins
                                    .slice(0, 5)
                                    .map((sale) => ({
                                        id: sale.OfferID,
                                        name: sale.CatalogItem.Name,
                                        image: sale.CatalogItem.ImageURL,
                                        price: sale.Price,
                                        icon: MEIcon,
                                    }))}
                            />
                        ) : (
                            <MythicShopNotice compact />
                        )}
                        <ShopPanel
                            to="/sales"
                            tone="gold"
                            title="Skin sale this week"
                            cta="See every skin on sale"
                            loading={loading}
                            count={live.weeklySkins.length}
                            countLabel="skins on sale"
                            timerLabel="Next sale in"
                            resetsAt={live.salesReset}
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
                                      ? `${snapshot.sanctum.length} ${snapshot.sanctum.length === 1 ? 'banner' : 'banners'} live`
                                      : 'No banners live'
                            }
                            body="Current banners, pity limits, and what a guaranteed pull costs in RP."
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
                                      : 'Not live right now'
                            }
                            highlight={live.yourShopLive}
                            body="Whether Your Shop is open and how the personal discounts work."
                        />
                        <ToolCard
                            to="/mythic/history"
                            icon={<LuHistory />}
                            title="Mythic Shop history"
                            status="Search past rotations"
                            body="Look up when a skin was last in the Mythic Shop."
                        />
                        <ToolCard
                            to="/leaderboard"
                            icon={<LuTrophy />}
                            title="Most wishlisted"
                            status={`Top ${LEADERBOARD_SIZE} skins`}
                            body="The skins Rotations.lol users are waiting for most."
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
                                      live.mythicSkins.length +
                                          snapshot.sales.length,
                                  )
                        }
                        label="Offers in the shop right now"
                    />
                    <BigStat
                        value={
                            averageDiscount === undefined
                                ? null
                                : averageDiscount === null
                                  ? 'Unknown'
                                  : `${averageDiscount}%`
                        }
                        label="Average discount in the weekly skin sale"
                    />
                </section>

                <SupportCard location="home" />

                <FAQSection FAQs={page.faqs} />
            </div>
        </>
    );
}

type HeroItem = {
    name: string;
    image: string;
    href: string;
};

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
    const { canShowOffers } = useMythicStatus();

    const preview: HeroItem[] = [
        ...mythic.slice(0, 2).map((sale) => sale.CatalogItem),
        ...sales.slice(0, 2).map((sale) => sale.CatalogItem),
    ]
        .slice(0, 4)
        .map((item) => ({
            name: item.Name,
            image: item.ImageURL,
            href: itemPath(item),
        }));

    return (
        <section className="hero-glow relative -mx-4 mb-14 overflow-hidden px-4 pt-10 pb-12 sm:-mx-6 sm:px-6 sm:pt-16 lg:mb-20">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                <div>
                    <h1 className="max-w-2xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                        {page.h1}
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
                            {canShowOffers ? (
                                <Link to="/mythic">See today’s Mythic Shop</Link>
                            ) : (
                                <Link to="/sales">See this week’s skin sale</Link>
                            )}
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
                                <LuBell /> Get sale alerts
                            </Button>
                        )}
                    </div>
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
                                      <Link
                                          key={item.href}
                                          to={item.href}
                                          className={cn(
                                              'group block',
                                              index % 2 === 1 &&
                                                  'translate-y-6',
                                          )}
                                      >
                                          <div className="border-border/60 aspect-square overflow-hidden rounded-2xl border shadow-lg">
                                              <img
                                                  src={item.image}
                                                  alt={item.name}
                                                  width={380}
                                                  height={380}
                                                  fetchPriority={
                                                      index < 2
                                                          ? 'high'
                                                          : 'auto'
                                                  }
                                                  className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                              />
                                          </div>
                                          <p className="text-muted-foreground group-hover:text-foreground mt-2 truncate text-sm font-medium transition-colors">
                                              {item.name}
                                          </p>
                                      </Link>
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
    resetsAt,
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
    resetsAt: string | null;
    now: number;
    items: PanelItem[];
}) {
    return (
        <Link
            to={to}
            className={cn(
                'group bg-card flex flex-col gap-5 rounded-2xl border p-5 transition-colors sm:p-6',
                tone === 'mythic'
                    ? 'border-mythic/30 hover:border-mythic/60'
                    : 'border-primary/25 hover:border-primary/55',
            )}
        >
            <div className="flex items-start justify-between gap-4">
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
                {resetsAt && !loading && (
                    <div
                        className="text-right"
                        title={new Date(resetsAt).toLocaleString()}
                    >
                        <p className="text-muted-foreground text-xs">
                            {timerLabel}
                        </p>
                        <p className="text-lg font-bold tabular-nums">
                            {calculateTimeUntilEnd(resetsAt, now)}
                        </p>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-5 gap-2">
                {loading
                    ? Array.from({ length: 5 }).map((_, index) => (
                          <Skeleton
                              key={index}
                              className="aspect-square rounded-lg"
                          />
                      ))
                    : items.map((item) => (
                          <div key={item.id} className="min-w-0">
                              <div className="border-border/60 aspect-square overflow-hidden rounded-lg border">
                                  <img
                                      src={item.image}
                                      alt={item.name}
                                      width={160}
                                      height={160}
                                      loading="lazy"
                                      decoding="async"
                                      className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                  />
                              </div>
                              <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold tabular-nums">
                                  <img
                                      src={item.icon}
                                      alt=""
                                      className="size-3.5"
                                  />
                                  {item.price.toLocaleString('en-US')}
                                  {!!item.discount && (
                                      <span className="text-muted-foreground font-medium">
                                          -{item.discount}%
                                      </span>
                                  )}
                              </p>
                          </div>
                      ))}
            </div>

            <span
                className={cn(
                    'mt-auto text-sm font-semibold group-hover:underline',
                    tone === 'mythic' ? 'text-mythic' : 'text-highlight',
                )}
            >
                {cta}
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
            className="border-border bg-card hover:border-primary/40 flex flex-col gap-3 rounded-2xl border p-4 transition-colors sm:p-5"
        >
            <span className="bg-muted text-foreground flex size-10 items-center justify-center rounded-xl [&_svg]:size-5">
                {icon}
            </span>
            <div>
                <h3 className="font-semibold">{title}</h3>
                {status === null ? (
                    <Skeleton className="mt-1.5 h-4 w-28" />
                ) : (
                    <p
                        className={cn(
                            'mt-0.5 text-sm font-semibold',
                            highlight ? 'text-success' : 'text-highlight',
                        )}
                    >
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
            body: 'Search more than 16,000 skins, chromas, emotes, and icons, including ones that are not in the shop right now.',
        },
        {
            icon: <LuHeart />,
            title: 'Add it to your wishlist',
            body: 'You can save up to 50 items. All you need is an email address, and you never connect your Riot account.',
        },
        {
            icon: <LuBell />,
            title: 'Get an email when it is on sale',
            body: 'When something on your list shows up in a skin sale or the Mythic Shop, we send you one email about it.',
        },
    ];

    return (
        <section aria-labelledby="how-it-works" className="flex flex-col gap-8">
            <h2
                id="how-it-works"
                className="max-w-2xl text-3xl font-bold tracking-tight text-balance"
            >
                Get an email when a skin you want goes on sale
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
                {steps.map((step) => (
                    <li
                        key={step.title}
                        className="border-border bg-card rounded-2xl border p-6"
                    >
                        <span className="bg-muted text-foreground flex size-11 items-center justify-center rounded-xl [&_svg]:size-5">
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
            </ul>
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
