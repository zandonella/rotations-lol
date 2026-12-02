import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Countdown text such as "2d 4h 13m". Pass `now` from useNow() so the value
// re-renders as time passes.
export function calculateTimeUntilEnd(
    endDateStr: string,
    now: number = Date.now(),
): string {
    const diffMs = new Date(endDateStr).getTime() - now;

    if (diffMs <= 0) {
        return 'Ended, new rotation soon';
    }

    const days = Math.floor(diffMs / DAY);
    const hours = Math.floor((diffMs % DAY) / HOUR);
    const minutes = Math.floor((diffMs % HOUR) / MINUTE);

    if (days === 0 && hours === 0 && minutes === 0) {
        return 'Less than a minute';
    }

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0 || days > 0) parts.push(`${hours}h`);
    if (days === 0) parts.push(`${minutes}m`);

    return parts.join(' ');
}

export function hasEnded(endDateStr: string, now: number = Date.now()) {
    return new Date(endDateStr).getTime() <= now;
}

// Earliest end date in a list, or null when the list is empty.
export function soonestEnd<T extends { SaleEndAt: string }>(
    items: T[],
): string | null {
    let soonest: string | null = null;
    for (const item of items) {
        if (
            !soonest ||
            new Date(item.SaleEndAt).getTime() < new Date(soonest).getTime()
        ) {
            soonest = item.SaleEndAt;
        }
    }
    return soonest;
}

// "Friday, October 9 at 7:00 PM GMT+2" in the visitor's own time zone.
export function formatLocalDateTime(iso: string): string {
    const date = new Date(iso);
    const day = date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });
    const time = date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
    });
    return `${day} at ${time}`;
}

// "7:00 PM GMT+2" in the visitor's own time zone.
export function formatLocalTime(iso: string): string {
    return new Date(iso).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
    });
}

export function formatDate(iso: string, options?: { utc?: boolean }) {
    return new Date(iso).toLocaleDateString('en-US', {
        timeZone: options?.utc ? 'UTC' : undefined,
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

export function getNextOfferEndLabel(offers: { SaleEndAt: string }[]) {
    const now = Date.now();
    const endTimes = offers
        .map((offer) => Date.parse(offer.SaleEndAt))
        .filter((endTime) => Number.isFinite(endTime) && endTime > now);

    if (endTimes.length === 0) return undefined;

    const nextEnd = new Date(Math.min(...endTimes));
    const label = nextEnd.toLocaleString('en-US', {
        timeZone: 'America/Los_Angeles',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
    });

    return `Next listed offer ends ${label}`;
}

// Supabase image URLs are sometimes protocol relative ("//wsrv.nl/...").
export function absoluteUrl(url: string) {
    return url.startsWith('//') ? `https:${url}` : url;
}
