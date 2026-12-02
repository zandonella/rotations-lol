import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { FaDiscord } from 'react-icons/fa6';
import { Link } from 'react-router';
import { DISCORD_URL } from '@/lib/site';
import { useMythicStatus } from '@/lib/mythicStatus';

// Bump the IDs to show a new announcement to people who dismissed the last one.
// scripts/generateOgImages.ts pre-dismisses these IDs for screenshots.
const ANNOUNCEMENT_IDS = [
    'mythic-26-22-upcoming-v1',
    'mythic-26-22-review-v1',
] as const;

const storageKey = (id: string) => `announcement-dismissed-${id}`;

export default function AnnouncementBanner() {
    const { paused } = useMythicStatus();
    const announcementId = paused ? ANNOUNCEMENT_IDS[1] : ANNOUNCEMENT_IDS[0];
    const [dismissedIds, setDismissedIds] = useState(() => {
        try {
            return new Set<string>(
                ANNOUNCEMENT_IDS.filter((id) =>
                    localStorage.getItem(storageKey(id)),
                ),
            );
        } catch {
            return new Set<string>();
        }
    });

    const handleDismiss = () => {
        try {
            localStorage.setItem(storageKey(announcementId), 'true');
        } catch {
            // Ignore. The banner still hides for this page view.
        }
        setDismissedIds((previous) => new Set([...previous, announcementId]));
    };

    if (dismissedIds.has(announcementId)) return null;

    return (
        <div className="border-border/60 bg-card border-b" data-og-hide>
            <div className="page-container flex items-center gap-3 py-2">
                <FaDiscord
                    className="hidden size-4 shrink-0 text-[#7983f5] sm:block"
                    aria-hidden
                />
                <p className="text-foreground/90 min-w-0 flex-1 text-xs sm:text-sm">
                    <span className="text-foreground font-semibold">
                        {paused
                            ? 'Mythic Shop tracking is temporarily paused.'
                            : 'Mythic Shop changes are coming.'}
                    </span>{' '}
                    {paused
                        ? 'We’re reviewing Riot’s personalized offers. Mythic listings and emails are on hold; regular sale alerts continue. '
                        : 'Riot plans personalized Mythic offers during Patch 26.22. Mythic emails will pause after the November 3 evening refresh, and listings will pause at midnight Eastern on November 4 while we review the changes. '}
                    <Link
                        to="/mythic"
                        className="text-foreground font-semibold underline underline-offset-2 hover:no-underline"
                    >
                        View Mythic Shop status
                    </Link>
                    . Join us on the{' '}
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground font-semibold underline underline-offset-2 hover:no-underline"
                    >
                        Rotations.lol Discord
                    </a>{' '}
                    for updates.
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
