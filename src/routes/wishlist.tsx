import { useMemo } from 'react';
import { Link } from 'react-router';
import { LuBell, LuHeart, LuMail } from 'react-icons/lu';
import { useWishlist } from '@/providers/WishlistContext';
import { useAuth } from '@/providers/AuthContext';
import { useAuthModal } from '@/providers/AuthModalContext';
import { useActiveSales } from '@/hooks/useActiveSales';
import { useNow } from '@/hooks/useNow';
import type { WishlistWithItemRecord } from '@/lib/types';
import { track } from '@/lib/umami';
import { cn } from '@/lib/utils';
import { itemPath } from '@/content/items';
import { PAGES } from '@/content/pages';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import ItemCard, { ItemGrid, ItemGridSkeleton } from '@/components/itemCard';
import AdSlot from '@/components/AdSlot';
import { SupportCard } from '@/components/Support';
import { CardStack, EmptyState, SectionHeader } from '@/components/Section';
import { Button } from '@/components/ui/button';

const page = PAGES.wishlist;
const WISHLIST_LIMIT = 50;

export default function Wishlist() {
    const now = useNow();
    const { wishlistItems, loading, toggleWishlist } = useWishlist();
    const { session, loading: authLoading } = useAuth();
    const isSignedIn = Boolean(session);
    const saleItems = useMemo(
        () => (isSignedIn ? wishlistItems.map((entry) => entry.CatalogItem) : []),
        [isSignedIn, wishlistItems],
    );
    const { findSale, loading: salesLoading } = useActiveSales(saleItems);

    const { onSale, waiting } = useMemo(() => {
        const sorted = [...wishlistItems].sort((a, b) =>
            a.CatalogItem.Name.localeCompare(b.CatalogItem.Name),
        );
        return {
            onSale: sorted.filter((entry) => findSale(entry.CatalogItem)),
            waiting: sorted.filter((entry) => !findSale(entry.CatalogItem)),
        };
    }, [wishlistItems, findSale]);

    const used = wishlistItems.length;

    let content: React.ReactNode;
    if (authLoading || (session && (salesLoading || (loading && used === 0)))) {
        content = <ItemGridSkeleton count={10} />;
    } else if (!session) {
        content = <SignedOutState />;
    } else if (used === 0) {
        content = (
            <EmptyState
                icon={<LuHeart className="size-6" />}
                title="Your wishlist is empty"
            >
                <p>
                    Tap the heart on any skin to add it. We will email you when
                    it shows up in a skin sale or the Mythic Shop.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button asChild>
                        <Link to="/catalog">Browse all skins</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link to="/mythic">Today’s Mythic Shop</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link to="/sales">This week’s skin sale</Link>
                    </Button>
                </div>
            </EmptyState>
        );
    } else {
        const renderCards = (
            entries: WishlistWithItemRecord[],
            showSale: boolean,
        ) => (
            <ItemGrid>
                {entries.map((entry) => (
                    <ItemCard
                        key={entry.ItemID}
                        name={entry.CatalogItem.Name}
                        itemType={entry.CatalogItem.ItemType}
                        imageUrl={entry.CatalogItem.ImageURL}
                        href={itemPath(entry.CatalogItem)}
                        subtitle={entry.CatalogItem.Skinline?.Name}
                        now={now}
                        sale={
                            showSale ? findSale(entry.CatalogItem) : undefined
                        }
                        highlightSale
                        wishlisted
                        onToggleWishlist={() =>
                            toggleWishlist(entry.ItemID, entry.CatalogItem.Name)
                        }
                    />
                ))}
            </ItemGrid>
        );

        content = (
            <div className="flex flex-col gap-14">
                {onSale.length > 0 && (
                    <section className="flex flex-col gap-5">
                        <SectionHeader
                            title="On sale right now"
                            count={onSale.length}
                            subtitle="These items from your wishlist are in the current skin sale or the Mythic Shop. Each card shows the price and when the offer ends."
                        />
                        {renderCards(onSale, true)}
                    </section>
                )}
                {onSale.length > 0 && <AdSlot placement="content" />}
                <section className="flex flex-col gap-5">
                    <SectionHeader
                        title="Waiting for a sale"
                        count={waiting.length}
                        subtitle="We email you when one of these shows up in a skin sale or the Mythic Shop."
                    />
                    {waiting.length > 0 ? (
                        renderCards(waiting, false)
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Everything on your wishlist is on sale right now.
                        </p>
                    )}
                </section>
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader
                page={page}
                aside={session && <UsageMeter used={used} />}
            />
            <div className="pt-8">{content}</div>
            <div className="mt-16 flex flex-col gap-16">
                <CardStack>
                    {session && (
                        <p className="text-muted-foreground flex items-start gap-2 text-sm leading-6">
                            <LuMail
                                className="mt-1 size-4 shrink-0"
                                aria-hidden
                            />
                            <span>
                                Sale alerts are sent to {session.user.email}.
                                You can change your password or delete your
                                account in{' '}
                                <Link
                                    to="/settings"
                                    className="text-highlight font-semibold hover:underline"
                                >
                                    settings
                                </Link>
                                .
                            </span>
                        </p>
                    )}
                    <SupportCard location="wishlist" />
                </CardStack>
            </div>
        </div>
    );
}

function UsageMeter({ used }: { used: number }) {
    const percent = Math.min(100, Math.round((used / WISHLIST_LIMIT) * 100));
    return (
        <div className="border-border bg-card w-full rounded-xl border px-5 py-4 lg:w-72">
            <div className="flex items-baseline justify-between">
                <p className="text-sm font-semibold">Wishlist slots</p>
                <p className="text-sm tabular-nums">
                    <span className="text-xl font-bold">{used}</span>
                    <span className="text-muted-foreground">
                        {' '}
                        of {WISHLIST_LIMIT}
                    </span>
                </p>
            </div>
            <div
                className="bg-muted mt-3 h-2 overflow-hidden rounded-full"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={WISHLIST_LIMIT}
                aria-valuenow={used}
                aria-label="Wishlist slots used"
            >
                <div
                    className={cn(
                        'h-full rounded-full transition-all',
                        percent >= 90 ? 'bg-destructive' : 'bg-primary',
                    )}
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
}

function SignedOutState() {
    const { openModal } = useAuthModal();
    return (
        <EmptyState
            icon={<LuBell className="size-6" />}
            title="Sign in to see your wishlist"
        >
            <p>
                A free account lets you wishlist up to 50 skins, chromas,
                emotes, and icons. We email you when any of them shows up in a
                skin sale or the Mythic Shop.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button
                    className="cursor-pointer"
                    onClick={() => {
                        track('cta_signup_click', {
                            location: 'wishlist-page',
                        });
                        openModal('sign-up');
                    }}
                >
                    Create a free account
                </Button>
                <Button
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => openModal('sign-in')}
                >
                    Sign in
                </Button>
            </div>
        </EmptyState>
    );
}
