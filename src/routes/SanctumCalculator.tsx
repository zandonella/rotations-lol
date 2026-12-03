import { useEffect, useMemo, useState } from 'react';
import { LuCalendarDays, LuDices, LuGem } from 'react-icons/lu';
import SanctumBannerCard from '@/components/SanctumBannerCard';
import RPIcon from '@/assets/RPIcon.png';
import supabase from '@/lib/supabase';
import type { SanctumSaleWithItemRecord } from '@/lib/types';
import { absoluteUrl, cn, soonestEnd } from '@/lib/utils';
import { useWishlist } from '@/providers/WishlistContext';
import { useNow } from '@/hooks/useNow';
import {
    SANCTUM_REWARD_RATE,
    HARD_PITY,
    RP_PER_PULL,
    expectedRemainingPulls,
    expectedCostForPulls,
    costForPulls,
} from '@/lib/sanctum';
import { PAGES, pageUrl } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import CrossLink from '@/components/CrossLink';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import {
    CardStack,
    CountdownChip,
    EmptyState,
    ErrorNotice,
    SectionHeader,
} from '@/components/Section';

const page = PAGES.sanctum;
const PAGE_URL = pageUrl(page);

type Rarity = 'EXALTED' | 'MYTHIC_VARIANT';
const RARITIES: { value: Rarity; label: string }[] = [
    { value: 'EXALTED', label: 'Exalted' },
    { value: 'MYTHIC_VARIANT', label: 'Mythic Variant' },
];

function formatPercent(p: number): string {
    if (p >= 1) return '100%';
    const pct = p * 100;
    return `${pct >= 10 ? pct.toFixed(1) : pct.toFixed(2)}%`;
}

function formatRP(rp: number): string {
    return rp.toLocaleString('en-US');
}

export default function SanctumCalculator() {
    const now = useNow();
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [pullsInput, setPullsInput] = useState('0');
    const [selectedRarity, setSelectedRarity] = useState<Rarity>('EXALTED');
    const [sanctumSales, setSanctumSales] = useState<
        SanctumSaleWithItemRecord[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    function retry() {
        setLoading(true);
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
        async function fetchSanctumSales() {
            const { data, error } = await supabase
                .from('SanctumSale')
                .select('*, CatalogItem(*)')
                .eq('IsActive', true);

            if (error) {
                setErrorMsg(
                    'We could not load the current Sanctum banners. Please try again.',
                );
                setSanctumSales([]);
            } else {
                const sales = (data || []) as SanctumSaleWithItemRecord[];
                setErrorMsg(null);
                setSanctumSales(sales);
                // Start the calculator on the banner type that is live.
                if (
                    sales.length > 0 &&
                    !sales.some((sale) => sale.Rarity === 'EXALTED')
                ) {
                    setSelectedRarity('MYTHIC_VARIANT');
                }
            }
            setLoading(false);
        }
        fetchSanctumSales();
    }, [reloadKey]);

    const sortedSales = useMemo(
        () =>
            [...sanctumSales].sort((a, b) =>
                a.Rarity === b.Rarity ? 0 : a.Rarity === 'EXALTED' ? -1 : 1,
            ),
        [sanctumSales],
    );

    const jsonLd = useMemo(
        () => [
            {
                '@type': 'WebApplication',
                '@id': `${PAGE_URL}#sanctum-pity-calculator`,
                name: 'League of Legends Sanctum Pity Calculator',
                url: `${PAGE_URL}#sanctum-pity-calculator`,
                applicationCategory: 'UtilitiesApplication',
                operatingSystem: 'Web',
                isAccessibleForFree: true,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                description:
                    'Calculate remaining Sanctum pulls, probability estimates, and RP cost using the selected banner pity limit.',
            },
            ...(sortedSales.length > 0
                ? [
                      {
                          '@type': 'ItemList',
                          '@id': `${PAGE_URL}#current-sanctum-banners`,
                          name: 'Current League of Legends Sanctum banners',
                          numberOfItems: sortedSales.length,
                          itemListElement: sortedSales.map((sale, index) => ({
                              '@type': 'ListItem',
                              position: index + 1,
                              name: sale.CatalogItem.Name,
                              image: absoluteUrl(
                                  sale.BannerImageURL ||
                                      sale.CatalogItem.ImageURL,
                              ),
                          })),
                      },
                  ]
                : []),
        ],
        [sortedSales],
    );

    const pityByRarity = useMemo(() => {
        const thresholds: Record<Rarity, number> = {
            EXALTED: HARD_PITY,
            MYTHIC_VARIANT: 40,
        };
        for (const sale of sanctumSales) {
            thresholds[sale.Rarity] = sale.ChasePityThreshold;
        }
        return thresholds;
    }, [sanctumSales]);

    const hardPity = pityByRarity[selectedRarity];

    const pullsDone = useMemo(() => {
        const parsed = Number.parseInt(pullsInput, 10);
        if (Number.isNaN(parsed)) return 0;
        return Math.min(Math.max(parsed, 0), hardPity);
    }, [hardPity, pullsInput]);

    const pullsToPity = hardPity - pullsDone;
    const expectedRemaining = expectedRemainingPulls(pullsDone, hardPity);

    const milestones = useMemo(() => {
        const steps = [10, 20, 30, 40, 50, 60, 70, 80];
        return steps
            .filter((step) => step <= pullsToPity || step - 10 < pullsToPity)
            .map((step) => {
                const pulls = Math.min(step, pullsToPity);
                return {
                    pulls,
                    chance:
                        pulls >= pullsToPity
                            ? 1
                            : 1 - (1 - SANCTUM_REWARD_RATE) ** pulls,
                    cost: costForPulls(pulls, hardPity),
                };
            })
            .filter(
                (milestone, index, all) =>
                    index === 0 || milestone.pulls !== all[index - 1].pulls,
            );
    }, [hardPity, pullsToPity]);

    function clampPulls(value: string, max: number) {
        if (value === '') return '';
        const parsed = Number.parseInt(value, 10);
        return Number.isNaN(parsed)
            ? '0'
            : String(Math.min(Math.max(parsed, 0), max));
    }

    const bannersEnd = soonestEnd(sortedSales);

    let banners: React.ReactNode;
    if (loading) {
        banners = (
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="bg-muted aspect-[16/9] min-h-64 animate-pulse rounded-2xl" />
                <div className="bg-muted aspect-[16/9] min-h-64 animate-pulse rounded-2xl" />
            </div>
        );
    } else if (errorMsg) {
        banners = <ErrorNotice message={errorMsg} onRetry={retry} />;
    } else if (sortedSales.length === 0) {
        banners = (
            <EmptyState
                icon={<LuDices className="size-6" />}
                title="No Sanctum banners are live right now"
            >
                <p>
                    The next Sanctum rotation will show up here as soon as the
                    League client reports it. The calculator below still works
                    with the standard pity limits.
                </p>
            </EmptyState>
        );
    } else {
        banners = (
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                {sortedSales.map((sale, index) => (
                    <SanctumBannerCard
                        key={sale.SaleID}
                        sale={sale}
                        now={now}
                        priority={index === 0}
                        wishlisted={isWishlisted(sale.CatalogItem.ItemID)}
                        onToggleWishlist={() =>
                            toggleWishlist(
                                sale.CatalogItem.ItemID,
                                sale.CatalogItem.Name,
                                sale.CatalogItem.ItemType <= 6,
                            )
                        }
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} jsonLd={jsonLd} />
            <PageHeader
                page={page}
                aside={
                    <dl className="border-border bg-card grid grid-cols-3 gap-px overflow-hidden rounded-xl border">
                        <QuickFact
                            label="Per pull"
                            value={`${RP_PER_PULL} RP`}
                        />
                        <QuickFact
                            label="Base rate"
                            value={formatPercent(SANCTUM_REWARD_RATE)}
                        />
                        <QuickFact
                            label="Exalted pity"
                            value={`${pityByRarity.EXALTED} pulls`}
                        />
                    </dl>
                }
            />

            <div className="flex flex-col gap-16 pt-8">
                <section
                    id="current-sanctum-banners"
                    className="flex min-w-0 scroll-mt-24 flex-col gap-5"
                >
                    <SectionHeader
                        title="Current Sanctum banners"
                        count={loading ? undefined : sortedSales.length}
                        subtitle="Every live Exalted and Mythic Variant banner with its guarantee limit."
                        action={
                            bannersEnd && (
                                <CountdownChip
                                    endsAt={bannersEnd}
                                    now={now}
                                    label="Rotates in"
                                />
                            )
                        }
                    />
                    {banners}
                </section>

                <section
                    id="sanctum-pity-calculator"
                    aria-labelledby="calculator-heading"
                    className="border-border bg-card scroll-mt-24 overflow-hidden rounded-2xl border"
                >
                    <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                        <div className="border-border flex flex-col gap-6 border-b p-6 sm:p-8 lg:border-r lg:border-b-0">
                            <div>
                                <h2
                                    id="calculator-heading"
                                    className="text-2xl font-bold tracking-tight"
                                >
                                    Sanctum pity calculator
                                </h2>
                                <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                                    Pick a banner type and enter how many pulls
                                    you have made since your last featured
                                    reward.
                                </p>
                            </div>

                            <div
                                role="group"
                                aria-label="Sanctum banner type"
                                className="bg-muted grid grid-cols-2 rounded-lg p-1"
                            >
                                {RARITIES.map(({ value, label }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => {
                                            setSelectedRarity(value);
                                            setPullsInput(
                                                (current) =>
                                                    clampPulls(
                                                        current,
                                                        pityByRarity[value],
                                                    ) || '0',
                                            );
                                        }}
                                        aria-pressed={selectedRarity === value}
                                        className={cn(
                                            'cursor-pointer rounded-md px-3 py-2 text-sm font-semibold transition-colors',
                                            selectedRarity === value
                                                ? 'bg-background text-foreground shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {label}
                                        <span className="text-muted-foreground block text-xs font-normal">
                                            Pity at {pityByRarity[value]}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-col gap-3">
                                <label
                                    htmlFor="pulls-done"
                                    className="text-sm font-semibold"
                                >
                                    Pulls made without the featured reward
                                </label>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="range"
                                        min={0}
                                        max={hardPity}
                                        value={pullsDone}
                                        aria-label="Pulls made"
                                        onChange={(event) =>
                                            setPullsInput(event.target.value)
                                        }
                                        className="accent-primary h-2 min-w-0 flex-1 cursor-pointer"
                                    />
                                    <input
                                        id="pulls-done"
                                        type="number"
                                        min={0}
                                        max={hardPity}
                                        inputMode="numeric"
                                        value={pullsInput}
                                        onChange={(event) =>
                                            setPullsInput(
                                                clampPulls(
                                                    event.target.value,
                                                    hardPity,
                                                ),
                                            )
                                        }
                                        className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-20 rounded-lg border px-3 text-center text-lg font-bold tabular-nums outline-none focus-visible:ring-[3px]"
                                    />
                                </div>
                                <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
                                    <span>0</span>
                                    <span>{hardPity}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 p-6 sm:p-8">
                            <dl className="grid grid-cols-2 gap-3">
                                <StatCard
                                    label="Pulls until guaranteed"
                                    value={`${pullsToPity}`}
                                />
                                <StatCard
                                    label="Worst case cost"
                                    value={formatRP(
                                        costForPulls(pullsToPity, hardPity),
                                    )}
                                    rp
                                />
                                <StatCard
                                    label="Expected pulls left"
                                    value={expectedRemaining.toFixed(1)}
                                />
                                <StatCard
                                    label="Expected cost left"
                                    value={formatRP(
                                        expectedCostForPulls(
                                            expectedRemaining,
                                            hardPity,
                                        ),
                                    )}
                                    rp
                                />
                            </dl>
                            <p className="text-muted-foreground text-xs leading-5">
                                This estimate uses a{' '}
                                {formatPercent(SANCTUM_REWARD_RATE)} base rate
                                per pull and guarantees the featured reward
                                within {hardPity} pulls. Each pull costs{' '}
                                {formatRP(RP_PER_PULL)} RP. Rates and prices may
                                change, so review the disclosure in the client
                                before spending.
                            </p>
                        </div>
                    </div>
                </section>

                <section className="flex flex-col gap-5">
                    <SectionHeader
                        title="Your odds from here"
                        subtitle="The chance of receiving the featured reward within that many additional pulls, assuming it has not dropped yet."
                    />
                    <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border">
                        {milestones.map((milestone) => (
                            <div
                                key={milestone.pulls}
                                className="flex items-center gap-4 px-5 py-3.5"
                            >
                                <div className="w-28 shrink-0">
                                    <p className="font-semibold tabular-nums">
                                        +{milestone.pulls} pulls
                                    </p>
                                    <p className="text-highlight flex items-center gap-1 text-sm font-semibold tabular-nums">
                                        <img
                                            src={RPIcon}
                                            alt="RP"
                                            className="size-4"
                                        />
                                        {formatRP(milestone.cost)}
                                    </p>
                                </div>
                                <div className="bg-muted h-3 min-w-0 flex-1 overflow-hidden rounded-full">
                                    <div
                                        className={cn(
                                            'h-full rounded-full transition-[width] duration-500',
                                            milestone.chance >= 1
                                                ? 'bg-success'
                                                : 'bg-primary',
                                        )}
                                        style={{
                                            width: `${milestone.chance * 100}%`,
                                        }}
                                    />
                                </div>
                                <p className="w-16 shrink-0 text-right text-sm font-bold tabular-nums">
                                    {formatPercent(milestone.chance)}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <AdSlot placement="content" />

                <CardStack>
                    <div className="grid gap-4 md:grid-cols-2">
                        <CrossLink
                            to="/mythic"
                            icon={<LuGem className="size-5" />}
                            title="Today’s Mythic Shop"
                            body="Prefer a guaranteed price? See what is in the Mythic Shop rotation right now."
                        />
                        <CrossLink
                            to="/your-shop"
                            icon={<LuCalendarDays className="size-5" />}
                            title="When is the next Your Shop?"
                            body="Check whether Your Shop is live and when the last one ran."
                        />
                    </div>

                    <SupportCard location="sanctum" />
                </CardStack>
                <FAQSection FAQs={page.faqs} title="Sanctum FAQ" />
            </div>
        </div>
    );
}

function QuickFact({ label, value }: { label: string; value: string }) {
    return (
        <div className="bg-card px-4 py-3">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="text-lg font-bold whitespace-nowrap tabular-nums">
                {value}
            </dd>
        </div>
    );
}

function StatCard({
    label,
    value,
    rp = false,
}: {
    label: string;
    value: string;
    rp?: boolean;
}) {
    return (
        <div className="border-border bg-background rounded-xl border p-4">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd
                className={cn(
                    'mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums',
                    rp && 'text-highlight',
                )}
            >
                {rp && <img src={RPIcon} alt="RP" className="size-5" />}
                {value}
            </dd>
        </div>
    );
}
