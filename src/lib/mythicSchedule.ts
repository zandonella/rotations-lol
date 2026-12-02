import type { MythicStatus } from './mythicStatus';

// The review window started at midnight Eastern after the November 3 refresh.
// It ended on December 2, 2026, when featured-only tracking went live.
export const MYTHIC_REVIEW_AT = '2026-11-04T05:00:00Z';
export const MYTHIC_REVIEW_TIME = Date.parse(MYTHIC_REVIEW_AT);

export function scheduledMythicState(now = Date.now()): MythicStatus {
    return now >= MYTHIC_REVIEW_TIME ? 'live' : 'upcoming';
}
