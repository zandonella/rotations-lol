import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { Link } from 'react-router';
import { useMythicStatus } from '@/lib/mythicStatus';

export default function AnnouncementBanner() {
    const { state, paused } = useMythicStatus();
    const ANNOUNCEMENT_ID =
        state === 'live'
            ? 'mythic-26-22-featured-v1'
            : `mythic-26-22-${paused ? 'review' : 'upcoming'}-v1`;
    const [dismissedIds, setDismissedIds] = useState(() => {
        const ids = [
            'mythic-26-22-upcoming-v1',
            'mythic-26-22-review-v1',
            'mythic-26-22-featured-v1',
        ];
        try {
            return new Set(
                ids.filter((id) =>
                    localStorage.getItem(`announcement-dismissed-${id}`),
                ),
            );
        } catch {
            return new Set<string>();
        }
    });
    const visible = !dismissedIds.has(ANNOUNCEMENT_ID);
    const handleDismiss = () => {
        try {
            localStorage.setItem(
                `announcement-dismissed-${ANNOUNCEMENT_ID}`,
                'true',
            );
        } catch {
            /* In-memory dismissal still works. */
        }
        setDismissedIds((previous) => new Set([...previous, ANNOUNCEMENT_ID]));
    };

    if (!visible) return null;

    return (
        <div className="bg-chart-5 text-white" data-og-hide>
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
                <p className="text-sm">
                    <span className="font-bold">
                        {state === 'live'
                            ? 'Mythic Shop tracking is back.'
                            : paused
                              ? 'Mythic Shop tracking is temporarily paused.'
                              : 'Mythic Shop changes are coming.'}
                    </span>{' '}
                    {state === 'live'
                        ? 'Riot now personalizes the daily, weekly, and biweekly rotations for each player, so we track the featured offers that everyone sees. '
                        : paused
                          ? 'We’re reviewing Riot’s personalized offers. Mythic listings and emails are on hold; regular sale alerts continue. '
                          : 'Riot plans personalized Mythic offers during Patch 26.22. Mythic emails will pause after the November 3 evening refresh, and listings will pause at midnight Eastern on November 4 while we review the changes. '}
                    <Link to="/mythic" className="font-bold underline">
                        {state === 'live'
                            ? 'See the featured Mythic Shop'
                            : 'View Mythic Shop status'}
                    </Link>
                    . Join us on{' '}
                    <a
                        href="https://discord.com/invite/Fpzg57GMDR"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary font-bold underline"
                    >
                        Discord
                    </a>{' '}
                    for updates.
                </p>

                <button
                    onClick={handleDismiss}
                    className="ml-4 cursor-pointer opacity-80 hover:opacity-100"
                    aria-label="Dismiss announcement"
                >
                    <LuX size={20} />
                </button>
            </div>
        </div>
    );
}
