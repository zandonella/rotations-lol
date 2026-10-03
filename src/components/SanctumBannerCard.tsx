import { LuTimer } from 'react-icons/lu';
import type { SanctumSaleWithItemRecord } from '@/lib/types';
import { calculateTimeUntilEnd, cn, hasEnded } from '@/lib/utils';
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
        <article
            className={cn(
                'group bg-card relative isolate aspect-[16/10] min-h-64 w-full min-w-0 overflow-hidden rounded-2xl border shadow-sm sm:aspect-[16/9]',
                wishlisted ? 'border-primary/60' : 'border-border',
            )}
        >
            <img
                src={imageUrl}
                alt={sale.CatalogItem.Name}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                decoding="async"
                className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03] motion-reduce:transform-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
            <WishlistButton
                wishlisted={wishlisted}
                itemType={sale.CatalogItem.ItemType}
                itemName={sale.CatalogItem.Name}
                onToggleWishlist={onToggleWishlist}
                className="absolute top-3 right-3 z-10"
            />
            <div className="absolute inset-x-0 bottom-0 flex min-w-0 flex-col gap-2 p-5 text-white sm:p-6">
                <span
                    className={cn(
                        'w-fit rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase',
                        exalted
                            ? 'bg-amber-400 text-amber-950'
                            : 'bg-mythic text-white',
                    )}
                >
                    {exalted ? 'Exalted' : 'Mythic Variant'}
                </span>
                <h3 className="min-w-0 text-2xl font-bold [overflow-wrap:anywhere] drop-shadow sm:text-3xl">
                    {sale.CatalogItem.Name}
                </h3>
                <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm text-white/90">
                    <span>
                        Guaranteed within {sale.ChasePityThreshold} pulls
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                        <LuTimer className="size-4" aria-hidden />
                        {hasEnded(sale.SaleEndAt, now)
                            ? 'Ended, new banner soon'
                            : `Ends in ${calculateTimeUntilEnd(sale.SaleEndAt, now)}`}
                    </span>
                </div>
            </div>
        </article>
    );
}
