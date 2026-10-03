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
// Set VITE_SHOW_AD_PLACEHOLDERS=true to preview placements without AdSense.
// Placeholders are always shown in `npm run dev` when no client is set.

import { PAGES, type PageContent } from '@/content/pages';

export type AdPlacement = 'content' | 'rail' | 'footer';

const env = import.meta.env;

export const ADSENSE_CLIENT: string | undefined =
    env.VITE_ADSENSE_CLIENT || undefined;

const SLOTS: Record<AdPlacement, string | undefined> = {
    content: env.VITE_ADSENSE_SLOT_CONTENT || undefined,
    rail: env.VITE_ADSENSE_SLOT_RAIL || undefined,
    footer: env.VITE_ADSENSE_SLOT_FOOTER || undefined,
};

export const SHOW_AD_PLACEHOLDERS =
    env.VITE_SHOW_AD_PLACEHOLDERS === 'true' ||
    (env.DEV && !ADSENSE_CLIENT && env.VITE_SHOW_AD_PLACEHOLDERS !== 'false');

// Ads only run on real content pages. AdSense does not allow ads on error
// pages, so unknown URLs (the 404 page) and account settings never get any.
const AD_PATHS = new Set(
    Object.values(PAGES as Record<string, PageContent>)
        .map((page) => page.path)
        .filter((path) => path !== PAGES.settings.path),
);

export function adsAllowedOn(pathname: string) {
    const normalized =
        pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    return AD_PATHS.has(normalized);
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
