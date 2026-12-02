import { useEffect, useSyncExternalStore } from 'react';
import { adsHeld, holdAds, subscribeToAdHolds } from '@/lib/ads';

// Keeps every ad slot empty while `active` is true, for example while an
// item page is still loading and has no content of its own yet.
export function useHoldAds(active = true) {
    useEffect(() => (active ? holdAds() : undefined), [active]);
}

export function useAdsHeld() {
    return useSyncExternalStore(subscribeToAdHolds, adsHeld, () => false);
}
