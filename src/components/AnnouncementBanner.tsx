import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { FaDiscord } from 'react-icons/fa6';
import { DISCORD_URL } from '@/lib/site';

// Bump the ID to show a new announcement to people who dismissed the last one.
// scripts/generateOgImages.ts pre-dismisses this ID for screenshots.
const ANNOUNCEMENT_ID = 'discord-improving-v1';
const STORAGE_KEY = `announcement-dismissed-${ANNOUNCEMENT_ID}`;

export default function AnnouncementBanner() {
    const [visible, setVisible] = useState(() => {
        try {
            return !localStorage.getItem(STORAGE_KEY);
        } catch {
            // Storage blocked. Leave the banner hidden.
            return false;
        }
    });

    const handleDismiss = () => {
        try {
            localStorage.setItem(STORAGE_KEY, 'true');
        } catch {
            // Ignore. The banner still hides for this page view.
        }
        setVisible(false);
    };

    if (!visible) return null;

    return (
        <div
            className="border-border/60 from-mythic/25 via-background/90 to-background/90 border-b bg-gradient-to-r backdrop-blur-xl"
            data-og-hide
        >
            <div className="page-container flex items-center gap-3 py-2">
                <FaDiscord
                    className="hidden size-4 shrink-0 text-[#7983f5] sm:block"
                    aria-hidden
                />
                <p className="text-foreground/90 min-w-0 flex-1 text-xs sm:text-sm">
                    <span className="font-semibold">
                        Rotations.lol is always improving.
                    </span>{' '}
                    Join the{' '}
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground font-semibold underline underline-offset-2 hover:no-underline"
                    >
                        Discord
                    </a>{' '}
                    to share feedback, report bugs, and request features.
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
