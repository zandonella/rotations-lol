// Google AdSense configuration.
//
// Ads stay off until VITE_ADSENSE_CLIENT is set, so builds without it ship no
// ad code at all. Each placement needs its own ad unit (slot) ID from the
// AdSense dashboard so earnings can be reported per placement.
//
//   VITE_ADSENSE_CLIENT=ca-pub-1234567890123456
//   VITE_ADSENSE_SLOT_CONTENT=1111111111   in-content units between sections
//   VITE_ADSENSE_SLOT_RAIL=2222222222      sticky side rails on wide screens
//   VITE_ADSENSE_SLOT_FOOTER=3333333333    unit above the footer
//
// With no client set, nothing renders and no space is reserved, including the
// wide-screen rail columns. A placement with no slot ID renders nothing, so the
// client can be set alone to verify the site before any ad unit exists. Set
// VITE_SHOW_AD_PLACEHOLDERS=true to preview placements without AdSense.

import { PAGES, type PageContent } from '@/content/pages';
import { isItemPath } from '@/content/items';

export type AdPlacement = 'content' | 'rail' | 'footer';

const env = import.meta.env;

export const ADSENSE_CLIENT: string | undefined =
    env.VITE_ADSENSE_CLIENT || undefined;

const SLOTS: Record<AdPlacement, string | undefined> = {
    content: env.VITE_ADSENSE_SLOT_CONTENT || undefined,
    rail: env.VITE_ADSENSE_SLOT_RAIL || undefined,
    footer: env.VITE_ADSENSE_SLOT_FOOTER || undefined,
};

export const SHOW_AD_PLACEHOLDERS = env.VITE_SHOW_AD_PLACEHOLDERS === 'true';

// True when the side rail can render a real AdSense unit or a preview
// placeholder. Setting only the client (for site verification) leaves this
// false, so wide screens never reserve empty rail columns.
export const RAIL_VISIBLE =
    Boolean(ADSENSE_CLIENT && SLOTS.rail) || SHOW_AD_PLACEHOLDERS;

// Ads only run on real content pages. AdSense does not allow ads on error
// pages, so unknown URLs (the 404 page) and account settings never get any.
// Item pages are allowed, and they hold ads back with holdAds() while the
// item is loading or when it does not exist.
const AD_PATHS = new Set(
    Object.values(PAGES as Record<string, PageContent>)
        .map((page) => page.path)
        .filter((path) => path !== PAGES.settings.path),
);

export function adsAllowedOn(pathname: string) {
    const normalized =
        pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    return AD_PATHS.has(normalized) || isItemPath(normalized);
}

let holds = 0;
const holdListeners = new Set<() => void>();

function notifyHoldListeners() {
    holdListeners.forEach((listener) => listener());
}

// Hides every ad slot until the returned release function is called.
export function holdAds() {
    holds += 1;
    notifyHoldListeners();
    let released = false;
    return () => {
        if (released) return;
        released = true;
        holds -= 1;
        notifyHoldListeners();
    };
}

export function adsHeld() {
    return holds > 0;
}

export function subscribeToAdHolds(listener: () => void) {
    holdListeners.add(listener);
    return () => {
        holdListeners.delete(listener);
    };
}

export function getAdSlot(placement: AdPlacement) {
    return ADSENSE_CLIENT ? SLOTS[placement] : undefined;
}

declare global {
    interface Window {
        adsbygoogle?: unknown[];
    }
}

let scriptRequested = false;

// Loads adsbygoogle.js once, the first time an ad unit mounts, so pages
// without ads never pay for the script.
export function loadAdSenseScript() {
    if (scriptRequested || !ADSENSE_CLIENT || typeof document === 'undefined')
        return;
    scriptRequested = true;

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
    document.head.appendChild(script);
}
