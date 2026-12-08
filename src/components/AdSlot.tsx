import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { cn } from '@/lib/utils';
import {
    ADSENSE_CLIENT,
    SHOW_AD_PLACEHOLDERS,
    adsAllowedOn,
    getAdSlot,
    loadAdSenseScript,
    type AdPlacement,
} from '@/lib/ads';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useAdsHeld } from '@/hooks/useAdHold';

type AdSlotProps = {
    placement: AdPlacement;
    className?: string;
};

// Space is reserved up front for every unit so ads never push content around
// (layout shift hurts both readers and Core Web Vitals).
const LAYOUT: Record<
    AdPlacement,
    { format: string; mobileFormat: string; minHeight: string; hint: string }
> = {
    content: {
        format: 'horizontal',
        mobileFormat: 'rectangle',
        minHeight: 'min-h-[250px] md:min-h-[90px]',
        hint: '728×90 on desktop, 300×250 on mobile',
    },
    footer: {
        format: 'horizontal',
        mobileFormat: 'horizontal',
        minHeight: 'min-h-[100px] md:min-h-[90px]',
        hint: '728×90 or 320×100',
    },
    rail: {
        format: 'vertical',
        mobileFormat: 'vertical',
        minHeight: 'min-h-[600px]',
        hint: '160×600 or 300×600',
    },
};

export default function AdSlot({ placement, className }: AdSlotProps) {
    const { pathname } = useLocation();
    const slot = getAdSlot(placement);
    const isDesktop = useMediaQuery('(min-width: 768px)');
    const layout = LAYOUT[placement];
    const held = useAdsHeld();

    if (held || !adsAllowedOn(pathname)) return null;

    if (!slot) {
        if (!SHOW_AD_PLACEHOLDERS) return null;
        return (
            <AdFrame className={className}>
                <div
                    className={cn(
                        'border-border/80 text-muted-foreground flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-[repeating-linear-gradient(135deg,transparent,transparent_10px,var(--color-muted)_10px,var(--color-muted)_11px)] p-4 text-center text-xs',
                        layout.minHeight,
                    )}
                >
                    <span className="font-semibold">
                        Ad placement ({placement})
                    </span>
                    <span>{layout.hint}</span>
                </div>
            </AdFrame>
        );
    }

    return (
        <AdFrame className={className}>
            <AdUnit
                // A fresh <ins> per route lets AdSense serve a new ad after
                // client side navigation.
                key={`${pathname}-${isDesktop}`}
                slot={slot}
                format={isDesktop ? layout.format : layout.mobileFormat}
                minHeight={layout.minHeight}
            />
        </AdFrame>
    );
}

function AdFrame({
    className,
    children,
}: {
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <aside
            aria-label="Advertisement"
            className={cn('w-full', className)}
            data-og-hide
        >
            <p className="text-muted-foreground/70 mb-1 text-center text-[11px]">
                Advertisement
            </p>
            {children}
        </aside>
    );
}

function AdUnit({
    slot,
    format,
    minHeight,
}: {
    slot: string;
    format: string;
    minHeight: string;
}) {
    const ref = useRef<HTMLModElement>(null);

    useEffect(() => {
        loadAdSenseScript();
        const ins = ref.current;
        if (!ins || ins.dataset.adsbygoogleStatus) return;
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
            // AdSense throws when a unit is filled twice (React StrictMode
            // runs effects twice in development). Safe to ignore.
        }
    }, []);

    return (
        <ins
            ref={ref}
            className={cn('adsbygoogle block w-full', minHeight)}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={slot}
            data-ad-format={format}
            data-full-width-responsive="true"
        />
    );
}
