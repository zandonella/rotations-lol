import { useLayoutEffect } from 'react';
import { Link } from 'react-router';
import { PRIMARY_NAV, TOOLS_NAV } from '@/lib/site';
import { useHoldAds } from '@/hooks/useAdHold';
import { removeStaticHead } from '@/lib/staticPage';
import { Button } from '@/components/ui/button';

const SUGGESTIONS = [...PRIMARY_NAV.slice(0, 3), ...TOOLS_NAV.slice(0, 3)];

export default function NotFound() {
    // Item URLs are allowed to show ads, so a missing item has to switch
    // them off here. AdSense does not allow ads on error pages.
    useHoldAds();
    useLayoutEffect(removeStaticHead, []);

    return (
        <div className="flex flex-col items-center py-16 text-center sm:py-24">
            <title>Page not found | Rotations.lol</title>
            <meta name="robots" content="noindex, follow" />

            <p className="text-muted-foreground text-sm font-medium">
                Error 404
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Page not found
            </h1>
            <p className="text-muted-foreground mt-3 max-w-lg leading-7">
                The link may be broken, or the page may have moved. Try one of
                these pages instead.
            </p>

            <ul className="mt-10 grid w-full max-w-3xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
                {SUGGESTIONS.map((link) => (
                    <li key={link.to}>
                        <Link
                            to={link.to}
                            className="border-border bg-card hover:border-primary/40 block rounded-xl border px-4 py-3 font-semibold transition-colors"
                        >
                            {link.label}
                        </Link>
                    </li>
                ))}
            </ul>

            <Button asChild size="lg" className="mt-10">
                <Link to="/">Go to the home page</Link>
            </Button>
        </div>
    );
}
