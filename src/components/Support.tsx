import { SiKofi } from 'react-icons/si';
import { LuHeart } from 'react-icons/lu';
import { FaDiscord } from 'react-icons/fa6';
import { DISCORD_URL, KOFI_URL } from '@/lib/site';
import { track } from '@/lib/umami';
import { cn } from '@/lib/utils';

type KofiLinkProps = {
    // Where the link lives, reported to analytics so placements can be compared.
    location: string;
    variant?: 'solid' | 'ghost' | 'compact';
    className?: string;
    label?: string;
};

export function KofiLink({
    location,
    variant = 'solid',
    className,
    label = 'Support on Ko-fi',
}: KofiLinkProps) {
    return (
        <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('kofi_click', { location })}
            className={cn(
                'focus-visible:ring-ring/50 inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-[3px]',
                variant === 'solid' &&
                    'bg-kofi hover:bg-kofi/90 h-10 px-4 text-white shadow-sm hover:-translate-y-px',
                variant === 'ghost' &&
                    'text-foreground/80 hover:text-foreground hover:bg-accent h-9 px-3',
                variant === 'compact' &&
                    'border-kofi/40 text-foreground hover:bg-kofi/10 h-8 border px-3 text-xs',
                className,
            )}
        >
            <SiKofi
                className={cn(
                    'size-4',
                    variant === 'solid' ? 'text-white' : 'text-kofi',
                )}
                aria-hidden
            />
            {label}
        </a>
    );
}

// The main "support the project" call to action. Shown near the end of the
// busiest pages, after the content people came for.
export function SupportCard({
    location,
    className,
}: {
    location: string;
    className?: string;
}) {
    return (
        <section
            className={cn(
                'border-border bg-card relative w-full overflow-hidden rounded-2xl border p-6 sm:p-8',
                className,
            )}
            data-og-hide
        >
            <div
                aria-hidden
                className="bg-kofi/15 pointer-events-none absolute -top-24 -right-24 size-64 rounded-full blur-3xl"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="max-w-xl">
                    <p className="text-kofi flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
                        <LuHeart className="size-3.5" aria-hidden />
                        Support Rotations.lol
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-balance">
                        Enjoying the site? Help keep it running.
                    </h2>
                    <p className="text-muted-foreground mt-2 text-sm leading-6">
                        Rotations.lol is built and maintained by one person and
                        stays free for everyone. If it saved you a trip to the
                        client or caught a skin you wanted, a coffee on Ko-fi
                        helps cover servers and new features.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <KofiLink location={location} />
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border-border bg-background/40 hover:bg-accent inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors"
                    >
                        <FaDiscord
                            className="size-4 text-[#5865F2]"
                            aria-hidden
                        />
                        Join the Discord
                    </a>
                </div>
            </div>
        </section>
    );
}
