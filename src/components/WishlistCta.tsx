import { Link } from 'react-router';
import { LuBell } from 'react-icons/lu';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthContext';
import { useAuthModal } from '@/providers/AuthModalContext';
import { track } from '@/lib/umami';
import { cn } from '@/lib/utils';

// Converts browsers into account holders. Shown after the main content on
// the busiest pages, where most visitors leave after a single page view.
export default function WishlistCta({
    title,
    body,
    location,
    className,
}: {
    title: string;
    body: string;
    location: string;
    className?: string;
}) {
    const { session } = useAuth();
    const { openModal } = useAuthModal();

    return (
        <section
            className={cn(
                'border-primary/25 from-primary/12 via-card to-card relative w-full overflow-hidden rounded-2xl border bg-gradient-to-br p-6 sm:p-8',
                className,
            )}
        >
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="flex max-w-2xl gap-4">
                    <span className="bg-primary text-primary-foreground hidden size-12 shrink-0 items-center justify-center rounded-xl shadow-md sm:flex">
                        <LuBell className="size-6" aria-hidden />
                    </span>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">
                            {title}
                        </h2>
                        <p className="text-muted-foreground mt-2 text-sm leading-6">
                            {body}
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-3">
                    {session ? (
                        <Button asChild size="lg" className="font-semibold">
                            <Link to="/wishlist">Open my wishlist</Link>
                        </Button>
                    ) : (
                        <Button
                            size="lg"
                            className="cursor-pointer font-semibold"
                            onClick={() => {
                                track('cta_signup_click', { location });
                                openModal('sign-up');
                            }}
                        >
                            Get free alerts
                        </Button>
                    )}
                    <Button asChild size="lg" variant="outline">
                        <Link to="/catalog">Browse all skins</Link>
                    </Button>
                </div>
            </div>
        </section>
    );
}
