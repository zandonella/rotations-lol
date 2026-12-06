import { useEffect, useMemo, useState } from 'react';
import supabase from '@/lib/supabase';
import type { YourShopSaleRecord } from '@/lib/types';
import { calculateTimeUntilEnd, formatLocalDateTime } from '@/lib/utils';
import { useNow } from '@/hooks/useNow';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import AdSlot from '@/components/AdSlot';
import WishlistCta from '@/components/WishlistCta';
import { FAQSection } from '@/components/FAQAccordion';
import { SupportCard } from '@/components/Support';
import { CardStack, ErrorNotice, SectionHeader } from '@/components/Section';
import { Skeleton } from '@/components/ui/skeleton';

const page = PAGES.yourShop;

function formatDay(value: string, withYear = true) {
    return new Date(value).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: 'long',
        day: 'numeric',
        year: withYear ? 'numeric' : undefined,
    });
}

export default function YourShop() {
    const now = useNow();
    const [latest, setLatest] = useState<YourShopSaleRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [error, setError] = useState(false);

    function retry() {
        setLoading(true);
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
        async function fetchLatestYourShop() {
            const { data, error: fetchError } = await supabase
                .from('YourShopSale')
                .select('*')
                .order('SaleStartAt', { ascending: false })
                .limit(1);

            setError(Boolean(fetchError));
            setLatest(
                fetchError ? null : ((data ?? [])[0] as YourShopSaleRecord),
            );
            setLoading(false);
        }
        fetchLatestYourShop();
    }, [reloadKey]);

    const live = useMemo(
        () =>
            !!latest &&
            latest.IsActive &&
            Date.parse(latest.SaleStartAt) <= now &&
            now < Date.parse(latest.SaleEndAt),
        [latest, now],
    );

    let status: React.ReactNode;
    if (loading) {
        status = <Skeleton className="h-48 w-full rounded-2xl" />;
    } else if (error) {
        status = (
            <ErrorNotice
                message="The Your Shop status did not load. Try again in a moment."
                onRetry={retry}
            />
        );
    } else if (live && latest) {
        status = <LiveCard sale={latest} now={now} />;
    } else {
        status = <NotLiveCard last={latest} />;
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader page={page} />

            <div className="flex flex-col gap-16 pt-8">
                <section aria-label="Your Shop status">{status}</section>

                <AdSlot placement="content" />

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
                            Shop normally lasts three to four weeks.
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

                <CardStack>
                    <WishlistCta
                        location="your-shop"
                        title="Skin sales happen every week"
                        body="Your Shop only opens a few times a year, but skin sales change every week and featured Mythic Shop offers change regularly. Add the skins you want to your wishlist and we will email you when one of them is on sale."
                    />
                    <SupportCard location="your-shop" />
                </CardStack>
                <FAQSection FAQs={page.faqs} title="Your Shop FAQ" />
            </div>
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
        <div className="border-success/50 bg-card rounded-2xl border p-6 sm:p-8">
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
                    <p className="text-success text-4xl font-extrabold tabular-nums">
                        {calculateTimeUntilEnd(sale.SaleEndAt, now)}
                    </p>
                </div>
            </div>
            <div className="mt-8">
                <div
                    className="bg-muted h-2 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-label="Time passed in this Your Shop"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                >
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
        </div>
    );
}

function NotLiveCard({ last }: { last: YourShopSaleRecord | null }) {
    return (
        <div className="border-border bg-card rounded-2xl border p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Your Shop is not live right now
            </h2>
            <p className="text-muted-foreground mt-3 max-w-2xl leading-7">
                Riot does not publish a Your Shop schedule ahead of time. This
                page switches to a live countdown as soon as a new Your Shop
                appears in the League client.
            </p>
            {last && (
                <p className="mt-6 text-sm">
                    <span className="text-muted-foreground">
                        The last Your Shop we recorded ran from{' '}
                    </span>
                    <span className="font-semibold">
                        {formatDay(last.SaleStartAt, false)} to{' '}
                        {formatDay(last.SaleEndAt)}
                    </span>
                    <span className="text-muted-foreground">.</span>
                </p>
            )}
        </div>
    );
}
