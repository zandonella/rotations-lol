// Reset times for the rotations Rotations.lol tracks.
//
// Countdowns read the end time of the rotation we last saw. Ingestion can lag
// a reset by a while, so when that end time has passed this steps forward one
// rotation length at a time. The countdown then keeps following Riot's
// schedule instead of showing that the rotation has ended.

const DAY = 86_400_000;

// The weekly skin sale starts at the same Pacific time all year, so its UTC
// time moves by an hour when daylight saving time starts or ends.
export const RIOT_TIME_ZONE = 'America/Los_Angeles';

export const ROTATION_DAYS = {
    mythicDaily: 1,
    mythicWeekly: 7,
    mythicBiweekly: 14,
    skinSale: 7,
} as const;

// Minutes the zone is ahead of UTC at a moment, for example -420 for PDT.
function zoneOffsetMinutes(timestamp: number, timeZone: string): number {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    }).formatToParts(new Date(timestamp));
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((entry) => entry.type === type)?.value ?? 0);
    const wallClock = Date.UTC(
        part('year'),
        part('month') - 1,
        part('day'),
        part('hour'),
        part('minute'),
    );
    return Math.round((wallClock - Math.floor(timestamp / 60_000) * 60_000) / 60_000);
}

// Next time a rotation resets, given the last end time we know about and
// how many days each rotation lasts. Pass a time zone when Riot keeps the
// reset at a fixed local time in that zone.
export function nextReset(
    lastEnd: string | null,
    periodDays: number,
    now: number,
    timeZone?: string,
): string | null {
    if (!lastEnd) return null;
    const end = Date.parse(lastEnd);
    if (Number.isNaN(end)) return null;
    if (end > now) return lastEnd;

    const period = periodDays * DAY;
    let steps = Math.floor((now - end) / period) + 1;
    for (;;) {
        let next = end + steps * period;
        if (timeZone) {
            next +=
                (zoneOffsetMinutes(end, timeZone) -
                    zoneOffsetMinutes(next, timeZone)) *
                60_000;
        }
        if (next > now) return new Date(next).toISOString();
        steps += 1;
    }
}

// True when the rotation we have on screen ended and the next one has not
// been picked up yet.
export function isBehindSchedule(lastEnd: string | null, now: number) {
    return !!lastEnd && Date.parse(lastEnd) <= now;
}
