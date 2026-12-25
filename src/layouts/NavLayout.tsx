import { Suspense, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AdSlot from '../components/AdSlot';
import AnnouncementBanner from '../components/AnnouncementBanner';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { RAIL_VISIBLE } from '@/lib/ads';
import { isInitialPath, removeStaticHead } from '@/lib/staticPage';

// Side rail ads only render when there is room beside the 80rem content
// column, so they never squeeze the page on laptops or phones. With ads off
// the rail columns are left out entirely.
const RAIL_QUERY = '(min-width: 1680px)';

export default function NavLayout() {
    const showRails = useMediaQuery(RAIL_QUERY) && RAIL_VISIBLE;
    const { pathname } = useLocation();

    // The static head tags describe the page the visitor landed on, so they
    // must not follow them to another one.
    useLayoutEffect(() => {
        if (!isInitialPath(pathname)) removeStaticHead();
    }, [pathname]);

    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            {/* Outside the sticky header so it scrolls away and never
                covers sticky in-page navigation. */}
            <AnnouncementBanner />
            <div className="flex w-full grow justify-center gap-6">
                {showRails && <Rail />}
                <main
                    id="main"
                    className="page-container min-w-0 grow outline-none"
                    tabIndex={-1}
                >
                    <Suspense fallback={<RouteFallback />}>
                        <Outlet />
                    </Suspense>
                    <AdSlot
                        placement="footer"
                        className="mx-auto mt-16 max-w-4xl"
                    />
                </main>
                {showRails && <Rail />}
            </div>
            <Footer />
        </div>
    );
}

function Rail() {
    return (
        <div className="w-[160px] shrink-0 pt-8 min-[1940px]:w-[300px]">
            <div className="sticky top-24">
                <AdSlot placement="rail" />
            </div>
        </div>
    );
}

function RouteFallback() {
    return (
        <div className="flex flex-col gap-4 py-10" aria-busy>
            <div className="bg-muted h-4 w-40 animate-pulse rounded" />
            <div className="bg-muted h-12 w-full max-w-xl animate-pulse rounded-lg" />
            <div className="bg-muted h-5 w-full max-w-2xl animate-pulse rounded" />
        </div>
    );
}
