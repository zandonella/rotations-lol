import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { FaDiscord } from 'react-icons/fa6';
import { DISCORD_URL } from '@/lib/site';

// Bump the ID to show a new announcement to people who dismissed the last one.
// Use the form <topic>-<year>-<month>-v<n>. scripts/generateOgImages.ts
// pre-dismisses every ID for screenshots, so add new IDs there too.
const ANNOUNCEMENT_ID = 'site-refresh-2026-12-v1';

const storageKey = (id: string) => `announcement-dismissed-${id}`;

export default function AnnouncementBanner() {
    const [dismissed, setDismissed] = useState(() => {
        try {
            return !!localStorage.getItem(storageKey(ANNOUNCEMENT_ID));
        } catch {
            return false;
        }
    });

    const handleDismiss = () => {
        try {
            localStorage.setItem(storageKey(ANNOUNCEMENT_ID), 'true');
        } catch {
            // Ignore. The banner still hides for this page view.
        }
        setDismissed(true);
    };

    if (dismissed) return null;

    return (
        <div className="border-border/60 bg-card border-b" data-og-hide>
            <div className="page-container flex items-center gap-3 py-2">
                <FaDiscord
                    className="hidden size-4 shrink-0 text-[#7983f5] sm:block"
                    aria-hidden
                />
                <p className="text-foreground/90 min-w-0 flex-1 text-xs sm:text-sm">
                    <span className="text-foreground font-semibold">
                        Rotations.lol has a new look.
                    </span>{' '}
                    We would love to hear what you think, so tell us what works
                    and what does not on the{' '}
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground font-semibold underline underline-offset-2 hover:no-underline"
                    >
                        Rotations.lol Discord
                    </a>
                    .
                </p>
                <button
                    onClick={handleDismiss}
                    className="text-foreground/60 hover:text-foreground hover:bg-accent -mr-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors"
                    aria-label="Dismiss announcement"
                >
                    <LuX className="size-4" />
                </button>
            </div>
        </div>
    );
}
