import { createContext, useContext } from 'react';

// 'live' means featured-only tracking: since Patch 26.22 only the featured
// Mythic Shop offers are shared, and ingestion stores nothing else.
export type MythicStatus = 'checking' | 'upcoming' | 'review' | 'live';
export const MythicStatusContext = createContext<MythicStatus>('checking');
export function useMythicStatus() {
    const state = useContext(MythicStatusContext);
    return {
        state,
        canShowOffers: state === 'upcoming' || state === 'live',
        paused: state === 'review',
    };
}
