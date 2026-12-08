import { LuTimer } from 'react-icons/lu';
import { Link } from 'react-router';
import type { SanctumSaleWithItemRecord } from '@/lib/types';
import { calculateTimeUntilEnd, cn, hasEnded } from '@/lib/utils';
import { itemPath } from '@/content/items';
import WishlistButton from '@/components/WishlistButton';

export default function SanctumBannerCard({
    sale,
    wishlisted,
    onToggleWishlist,
    now,
    priority = false,
}: {
    sale: SanctumSaleWithItemRecord;
    wishlisted: boolean;
    onToggleWishlist: () => void;
    now?: number;
    priority?: boolean;
}) {
    const exalted = sale.Rarity === 'EXALTED';
    const imageUrl = sale.BannerImageURL || sale.CatalogItem.ImageURL;

    return (
        <article className="group border-border bg-card hover:border-primary/40 relative flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border transition-colors">
            <div className="bg-muted relative aspect-[16/9] overflow-hidden">
                <img
                    src={imageUrl}
                    alt={sale.CatalogItem.Name}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : 'auto'}
                    decoding="async"
                    className="size-full object-cover transition duration-700 group-hover:scale-[1.02] motion-reduce:transform-none"
                />
                <WishlistButton
                    wishlisted={wishlisted}
                    itemType={sale.CatalogItem.ItemType}
                    itemName={sale.CatalogItem.Name}
                    onToggleWishlist={onToggleWishlist}
                    className="absolute top-3 right-3 z-10"
                />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5 p-5">
                <p
                    className={cn(
                        'text-sm font-semibold',
                        exalted
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-mythic',
                    )}
                >
                    {exalted ? 'Exalted banner' : 'Mythic Variant banner'}
                </p>
                <h3 className="min-w-0 text-xl font-bold [overflow-wrap:anywhere] sm:text-2xl">
                    <Link
                        to={itemPath(sale.CatalogItem)}
                        className="outline-none after:absolute after:inset-0"
                    >
                        {sale.CatalogItem.Name}
                    </Link>
                </h3>
                <div className="text-muted-foreground flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span>
                        Guaranteed within {sale.ChasePityThreshold} pulls
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                        <LuTimer className="size-4" aria-hidden />
                        {hasEnded(sale.SaleEndAt, now)
                            ? 'Ended'
                            : `Ends in ${calculateTimeUntilEnd(sale.SaleEndAt, now)}`}
                    </span>
                </div>
            </div>
        </article>
    );
}
