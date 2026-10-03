import { LuHeart, LuInfo } from 'react-icons/lu';
import { useAuth } from '@/providers/AuthContext';
import { cn } from '@/lib/utils';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

type WishlistButtonProps = {
    wishlisted: boolean;
    itemType?: number;
    itemName?: string;
    onToggleWishlist: () => void;
    className?: string;
};

export default function WishlistButton({
    wishlisted,
    itemType,
    itemName,
    onToggleWishlist,
    className,
}: WishlistButtonProps) {
    const { session } = useAuth();
    const authed = !!session;
    const eligible = !!itemType && itemType <= 6;
    const base =
        'flex size-9 cursor-pointer items-center justify-center rounded-full shadow-md backdrop-blur-md transition duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-90';

    if (authed && !eligible && !wishlisted) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        type="button"
                        aria-label="This item cannot be wishlisted"
                        className={cn(
                            base,
                            'cursor-help bg-black/45 text-white/80',
                            className,
                        )}
                    >
                        <LuInfo className="size-[18px]" aria-hidden />
                    </button>
                </TooltipTrigger>
                <TooltipContent>
                    <p className="max-w-xs text-center text-sm">
                        This item never appears in tracked rotations, so it
                        cannot be wishlisted. It is listed to show the full
                        shop.
                    </p>
                </TooltipContent>
            </Tooltip>
        );
    }

    const subject = itemName ? ` ${itemName}` : '';
    const label = !authed
        ? `Sign in to wishlist${subject}`
        : wishlisted
          ? `Remove${subject} from wishlist`
          : `Add${subject} to wishlist`;

    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={authed ? wishlisted : undefined}
            title={label}
            onClick={onToggleWishlist}
            className={cn(
                base,
                wishlisted
                    ? 'bg-primary text-primary-foreground hover:bg-primary/85'
                    : 'hover:bg-primary hover:text-primary-foreground bg-black/45 text-white',
                className,
            )}
        >
            <LuHeart
                className={cn('size-[18px]', wishlisted && 'fill-current')}
                aria-hidden
            />
        </button>
    );
}
