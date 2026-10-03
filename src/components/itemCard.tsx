import { LuTimer } from 'react-icons/lu';
import { calculateTimeUntilEnd, cn, hasEnded } from '@/lib/utils';
import RPIcon from '@/assets/RPIcon.png';
import MEIcon from '@/assets/MEIcon.png';
import BEIcon from '@/assets/BEIcon.png';
import WishlistButton from '@/components/WishlistButton';

export type ItemCardSale = {
    endsAt?: string;
    price: number;
    normalPrice?: number;
    currency: string;
    percentOff?: number;
};

interface ItemCardProps {
    name: string;
    itemType?: number;
    imageUrl: string;
    skinline?: string | null;
    wishlisted: boolean;
    onToggleWishlist: () => void;
    sale?: ItemCardSale;
    // Current time from useNow(), so countdowns stay live.
    now?: number;
    // Extra label in the top left corner, for example a leaderboard rank.
    badge?: React.ReactNode;
    // Load the image eagerly for cards in the first visible row.
    priority?: boolean;
    className?: string;
}

const ITEM_TYPE_LABELS: Record<number, string> = {
    2: 'Chroma',
    3: 'Emote',
    4: 'Icon',
    5: 'Finisher',
    6: 'Ward',
    7: 'Title',
};

const CURRENCIES: Record<
    string,
    { icon: string; label: string; text: string }
> = {
    RP: { icon: RPIcon, label: 'RP', text: 'text-highlight' },
    ME: { icon: MEIcon, label: 'Mythic Essence', text: 'text-mythic' },
    IP: { icon: BEIcon, label: 'Blue Essence', text: 'text-essence' },
};

export default function ItemCard({
    name,
    imageUrl,
    skinline,
    wishlisted,
    onToggleWishlist,
    sale,
    now,
    badge,
    priority = false,
    className,
    itemType,
}: ItemCardProps) {
    const currency = CURRENCIES[sale?.currency ?? 'RP'] ?? CURRENCIES.RP;
    const typeLabel = itemType ? ITEM_TYPE_LABELS[itemType] : undefined;
    const showNormalPrice =
        sale?.normalPrice !== undefined && sale.normalPrice !== sale.price;

    return (
        <article
            className={cn(
                'group bg-card relative flex min-w-0 flex-col overflow-hidden rounded-xl border shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transform-none',
                wishlisted
                    ? 'border-primary/60 ring-primary/30 ring-1'
                    : 'border-border hover:border-primary/40',
                className,
            )}
        >
            <div className="bg-muted relative aspect-square overflow-hidden">
                <img
                    src={imageUrl}
                    alt={name}
                    width={380}
                    height={380}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : 'auto'}
                    decoding="async"
                    className="size-full object-cover transition duration-500 group-hover:scale-[1.04] motion-reduce:transform-none"
                />

                {sale?.endsAt && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 to-transparent" />
                )}

                <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
                    {badge}
                    {!!sale?.percentOff && (
                        <span className="bg-primary text-primary-foreground rounded-md px-1.5 py-0.5 text-xs font-extrabold tabular-nums shadow-sm">
                            -{sale.percentOff}%
                        </span>
                    )}
                </div>

                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={itemType}
                    itemName={name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-2 right-2"
                />

                {sale?.endsAt && (
                    <span
                        className="absolute bottom-2 left-2 flex items-center gap-1 text-[11px] font-semibold text-white tabular-nums drop-shadow"
                        title={`Ends ${new Date(sale.endsAt).toLocaleString()}`}
                    >
                        <LuTimer className="size-3.5" aria-hidden />
                        {hasEnded(sale.endsAt, now)
                            ? 'Ended'
                            : calculateTimeUntilEnd(sale.endsAt, now)}
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col gap-0.5 p-3">
                <h3 className="line-clamp-2 text-sm leading-snug font-semibold">
                    {name}
                </h3>
                {(skinline || typeLabel) && (
                    <p className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                        {typeLabel && (
                            <span className="bg-muted shrink-0 rounded px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase">
                                {typeLabel}
                            </span>
                        )}
                        {skinline && (
                            <span className="truncate">{skinline}</span>
                        )}
                    </p>
                )}
                {sale && (
                    <div className="mt-auto flex items-center gap-1.5 pt-2">
                        <img
                            src={currency.icon}
                            alt={currency.label}
                            width={16}
                            height={16}
                            className="size-4"
                        />
                        <span
                            className={cn(
                                'text-sm font-bold tabular-nums',
                                currency.text,
                            )}
                        >
                            {sale.price.toLocaleString('en-US')}
                        </span>
                        {showNormalPrice && (
                            <span className="text-muted-foreground text-xs tabular-nums line-through">
                                {sale.normalPrice?.toLocaleString('en-US')}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}

export function ItemGrid({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'grid w-full grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5',
                className,
            )}
        >
            {children}
        </div>
    );
}

export function ItemGridSkeleton({
    count = 10,
    className,
}: {
    count?: number;
    className?: string;
}) {
    return (
        <ItemGrid className={className}>
            {Array.from({ length: count }).map((_, index) => (
                <div
                    key={index}
                    className="border-border bg-card overflow-hidden rounded-xl border"
                    aria-hidden
                >
                    <div className="bg-muted aspect-square animate-pulse" />
                    <div className="space-y-2 p-3">
                        <div className="bg-muted h-3.5 w-4/5 animate-pulse rounded" />
                        <div className="bg-muted h-3 w-1/2 animate-pulse rounded" />
                        <div className="bg-muted mt-3 h-4 w-1/3 animate-pulse rounded" />
                    </div>
                </div>
            ))}
        </ItemGrid>
    );
}
