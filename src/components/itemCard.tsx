import { Link } from 'react-router';
import { calculateTimeUntilEnd, cn, hasEnded } from '@/lib/utils';
import { currencyDisplay } from '@/lib/currency';
import WishlistButton from '@/components/WishlistButton';

export type ItemCardSale = {
    endsAt?: string;
    price: number;
    normalPrice?: number;
    currency: string;
    percentOff?: number;
    // Where the offer is, used for the label on highlighted cards.
    source?: 'sale' | 'mythic';
};

interface ItemCardProps {
    name: string;
    itemType?: number;
    imageUrl: string;
    // Small line under the name, usually the skinline.
    subtitle?: string | null;
    // The item's own page. The whole card links there.
    href?: string;
    wishlisted: boolean;
    onToggleWishlist: () => void;
    sale?: ItemCardSale;
    // Marks the card as on sale. Use it on pages that mix items that are on
    // sale with items that are not, such as the catalog and the wishlist.
    highlightSale?: boolean;
    // Current time from useNow(), so countdowns stay live.
    now?: number;
    // Extra row at the bottom of the card, for example a wishlist count.
    footer?: React.ReactNode;
    // Load the image eagerly for cards in the first visible row.
    priority?: boolean;
    className?: string;
}

export default function ItemCard({
    name,
    imageUrl,
    subtitle,
    href,
    wishlisted,
    onToggleWishlist,
    sale,
    highlightSale = false,
    now,
    footer,
    priority = false,
    className,
    itemType,
}: ItemCardProps) {
    const currency = currencyDisplay(sale?.currency);
    const showNormalPrice =
        sale?.normalPrice !== undefined && sale.normalPrice > sale.price;
    const highlighted = highlightSale && !!sale;
    const mythic = sale?.source === 'mythic' || sale?.currency === 'ME';

    return (
        <article
            className={cn(
                'group bg-card relative flex min-w-0 flex-col overflow-hidden rounded-xl border transition-colors has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-ring/50',
                highlighted
                    ? mythic
                        ? 'border-mythic/70 ring-mythic/40 ring-1'
                        : 'border-primary/80 ring-primary/40 ring-1'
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
                    className="size-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
                />
                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={itemType}
                    itemName={name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-2 right-2 z-10"
                />
            </div>

            <div className="flex flex-1 flex-col gap-0.5 p-3">
                {highlighted && (
                    <p
                        className={cn(
                            'mb-1 text-xs font-semibold',
                            mythic ? 'text-mythic' : 'text-highlight',
                        )}
                    >
                        {mythic ? 'In the Mythic Shop now' : 'On sale now'}
                    </p>
                )}
                <h3 className="line-clamp-2 text-sm leading-snug font-semibold">
                    {href ? (
                        <Link
                            to={href}
                            className="outline-none after:absolute after:inset-0"
                        >
                            {name}
                        </Link>
                    ) : (
                        name
                    )}
                </h3>
                {subtitle && (
                    <p className="text-muted-foreground truncate text-xs">
                        {subtitle}
                    </p>
                )}
                {sale && (
                    <div className="mt-auto pt-2">
                        <div className="flex items-center gap-1.5">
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
                            {!!sale.percentOff && (
                                <span className="bg-primary text-primary-foreground ml-auto rounded px-1.5 py-px text-xs font-bold tabular-nums">
                                    -{sale.percentOff}%
                                </span>
                            )}
                        </div>
                        {sale.endsAt && (
                            <p
                                className="text-muted-foreground mt-1 text-xs tabular-nums"
                                title={new Date(sale.endsAt).toLocaleString()}
                            >
                                {hasEnded(sale.endsAt, now)
                                    ? 'Ended'
                                    : `Ends in ${calculateTimeUntilEnd(sale.endsAt, now)}`}
                            </p>
                        )}
                    </div>
                )}
                {footer && <div className="mt-auto pt-2">{footer}</div>}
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
