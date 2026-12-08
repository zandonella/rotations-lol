import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
    LuBell,
    LuCalculator,
    LuCalendarDays,
    LuHeart,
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
import { calculateTimeUntilEnd, cn, soonestEnd } from '@/lib/utils';
import { RIOT_TIME_ZONE, ROTATION_DAYS, nextReset } from '@/lib/schedule';
import { track } from '@/lib/umami';
import { ALL_ITEM_TYPES } from '@/lib/catalog';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import { itemPath } from '@/content/items';
import Seo from '@/components/Seo';
import AdSlot from '@/components/AdSlot';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import RPIcon from '@/assets/RPIcon.png';
import MEIcon from '@/assets/MEIcon.png';

const page = PAGES.home;
const LEADERBOARD_SIZE = 50;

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
    // Same item types as the unfiltered catalog page, so both show one total.
    const [catalogCount, setCatalogCount] = useState<number | null>(null);

    useEffect(() => {
        let active = true;
        async function fetchHomeSnapshot() {
            const [
                salesResult,
                mythicResult,
                sanctumResult,
                yourShopResult,
                catalogResult,
            ] = await Promise.all([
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
                supabase
                    .from('CatalogItem')
                    .select('ItemID', { count: 'exact', head: true })
                    .in('ItemType', ALL_ITEM_TYPES),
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
            setCatalogCount(catalogResult.error ? null : catalogResult.count);
            setLoading(false);
        }

        fetchHomeSnapshot();
        return () => {
            active = false;
        };
    }, []);

    const live = useMemo(() => {
        const weeklySkins = snapshot.sales
            .filter((sale) => sale.CatalogItem.ItemType === 1 && !sale.Limited)
            .sort((a, b) => b.PercentOff - a.PercentOff);
        // Only featured offers are tracked, since Riot personalizes the rest.
        const mythicSkins = snapshot.mythic
            .filter((sale) => sale.Section === 'FEATURED')
            .sort((a, b) => b.Price - a.Price);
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
            mythicEnd: soonestEnd(
                mythicSkins.filter((sale) => Date.parse(sale.SaleEndAt) > now),
            ),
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
                        <ShopPanel
                            to="/sales"
                            tone="gold"
                            title="Skin sales this week"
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
                        <ShopPanel
                            to="/mythic"
                            tone="mythic"
                            title="Mythic Shop"
                            cta="See the full Mythic Shop"
                            loading={loading}
                            count={live.mythicSkins.length}
                            countLabel={
                                live.mythicSkins.length === 1
                                    ? 'featured offer'
                                    : 'featured offers'
                            }
                            timerLabel="Featured offer ends in"
                            resetsAt={live.mythicEnd}
                            now={now}
                            items={live.mythicSkins.slice(0, 5).map((sale) => ({
                                id: sale.OfferID,
                                name: sale.CatalogItem.Name,
                                image: sale.CatalogItem.ImageURL,
                                price: sale.Price,
                                icon: MEIcon,
                            }))}
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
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

                <section className="border-border grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2">
                    <BigStat
                        value={
                            loading
                                ? null
                                : catalogCount
                                  ? catalogCount.toLocaleString('en-US')
                                  : '17,000+'
                        }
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

    // The preview only shows skins. It mixes two sale skins with two
    // featured Mythic skins, and fills from the other list when one is short.
    const saleSkins = sales
        .map((sale) => sale.CatalogItem)
        .filter((item) => item.ItemType === 1);
    const mythicSkins = mythic
        .map((sale) => sale.CatalogItem)
        .filter((item) => item.ItemType === 1);
    const saleCount = Math.max(2, 4 - mythicSkins.length);
    const preview: HeroItem[] = [
        ...saleSkins.slice(0, saleCount),
        ...mythicSkins.slice(0, 4 - Math.min(saleCount, saleSkins.length)),
    ]
        .slice(0, 4)
        .map((item) => ({
            name: item.Name,
            image: item.ImageURL,
            href: itemPath(item),
        }));

    return (
        <section className="hero-glow relative -mx-4 mb-14 overflow-hidden px-4 pt-10 pb-12 sm:-mx-6 sm:px-6 sm:pt-16 lg:mb-20">
            <div className="grid items-center gap-10 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] xl:gap-12">
                <div>
                    <h1 className="max-w-2xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                        {page.h1}
                    </h1>
                    <p className="text-muted-foreground mt-5 max-w-xl text-base leading-7 sm:text-lg">
                        {page.intro}
                    </p>

                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <Button
                            asChild
                            size="lg"
                            className="h-12 px-6 text-base font-semibold"
                        >
                            <Link to="/sales">See this week’s skin sales</Link>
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
                        className="relative hidden w-full sm:block xl:ml-auto xl:max-w-md"
                        aria-hidden={loading}
                    >
                        {/* A row of four below the text up to 1280px, then a
                            staggered 2x2 beside it. */}
                        <div className="grid grid-cols-4 gap-3 sm:gap-4 xl:grid-cols-2">
                            {loading
                                ? Array.from({ length: 4 }).map((_, index) => (
                                      <Skeleton
                                          key={index}
                                          className={cn(
                                              'aspect-square rounded-2xl',
                                              index % 2 === 1 &&
                                                  'xl:translate-y-6',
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
                                                  'xl:translate-y-6',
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
            className="border-border bg-card hover:border-primary/40 flex items-center gap-4 rounded-2xl border p-4 transition-colors sm:flex-col sm:items-start sm:gap-3 sm:p-5"
        >
            <span className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5">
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
            body: 'Search more than 17,000 skins, chromas, emotes, and icons, including ones that are not in the shop right now.',
        },
        {
            icon: <LuHeart />,
            title: 'Add it to your wishlist',
            body: 'You can save up to 50 items. All you need is an email address, and you never connect your Riot account.',
        },
        {
            icon: <LuBell />,
            title: 'Get an email when it is on sale',
            body: 'When something on your list goes on sale or returns as a featured Mythic Shop offer, we send you one email about it.',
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
