import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/opsz.css';
import './index.css';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router';
import { AuthContextProvider } from './providers/AuthContext.tsx';
import { AuthModalProvider } from './providers/AuthModalContext.tsx';
import { WishlistProvider } from './providers/WishlistContext.tsx';
import { TooltipProvider } from '@/components/ui/tooltip';
import MythicStatusProvider from './providers/MythicStatusProvider';
import NavLayout from './layouts/NavLayout.tsx';
import ProtectedRoute from './layouts/ProtectedRoute.tsx';
import ScrollToTop from './lib/ScrollToTop.tsx';
import { ITEM_TYPE_PATHS } from './content/items.ts';
// The highest traffic pages are bundled up front. Everything else loads on
// demand so the Mythic Shop page ships as little JavaScript as possible.
import Home from './routes/home.tsx';
import MythicShop from './routes/mythicShop.tsx';
import SkinSales from './routes/skinSales.tsx';

const MythicHistory = lazy(() => import('./routes/MythicHistory.tsx'));
const Catalog = lazy(() => import('./routes/catalog.tsx'));
const Wishlist = lazy(() => import('./routes/wishlist.tsx'));
const Leaderboard = lazy(() => import('./routes/Leaderboard.tsx'));
const YourShop = lazy(() => import('./routes/YourShop.tsx'));
const SanctumCalculator = lazy(() => import('./routes/SanctumCalculator.tsx'));
const About = lazy(() => import('./routes/about.tsx'));
const Privacy = lazy(() => import('./routes/privacy.tsx'));
const Terms = lazy(() => import('./routes/terms.tsx'));
const Settings = lazy(() => import('./routes/settings.tsx'));
const ItemPage = lazy(() => import('./routes/ItemPage.tsx'));
const NotFound = lazy(() => import('./routes/NotFound.tsx'));

// index.html ships static SEO tags for crawlers that do not run JavaScript.
// Once React is running, each route renders its own tags through <Seo />, so
// the static copies are removed to avoid duplicate titles and canonicals.
document
    .querySelectorAll('[data-static-head]')
    .forEach((node) => node.remove());

// Old or guessed URLs seen in analytics, sent to the right page.
const REDIRECTS: Record<string, string> = {
    '/mythic-shop': '/mythic',
    '/mythicshop': '/mythic',
    '/mythic-shop-rotation': '/mythic',
    '/sale': '/sales',
    '/skin-sales': '/sales',
    '/skins': '/catalog',
    '/sanctum': '/sanctum-calculator',
    '/my-shop': '/your-shop',
    '/yourshop': '/your-shop',
};

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter>
            <MythicStatusProvider>
                <TooltipProvider>
                    <AuthContextProvider>
                        <AuthModalProvider>
                            <WishlistProvider>
                                <ScrollToTop />
                                <Routes>
                                    <Route element={<NavLayout />}>
                                        <Route path="/" element={<Home />} />
                                        <Route
                                            path="/mythic"
                                            element={<MythicShop />}
                                        />
                                        <Route
                                            path="/mythic/history"
                                            element={<MythicHistory />}
                                        />
                                        <Route
                                            path="/sales"
                                            element={<SkinSales />}
                                        />
                                        <Route
                                            path="/catalog"
                                            element={<Catalog />}
                                        />
                                        <Route
                                            path="/wishlist"
                                            element={<Wishlist />}
                                        />
                                        <Route
                                            path="/leaderboard"
                                            element={<Leaderboard />}
                                        />
                                        <Route
                                            path="/your-shop"
                                            element={<YourShop />}
                                        />
                                        <Route
                                            path="/sanctum-calculator"
                                            element={<SanctumCalculator />}
                                        />
                                        <Route path="/about" element={<About />} />
                                        <Route
                                            path="/privacy"
                                            element={<Privacy />}
                                        />
                                        <Route path="/terms" element={<Terms />} />
                                        <Route element={<ProtectedRoute />}>
                                            <Route
                                                path="/settings"
                                                element={<Settings />}
                                            />
                                        </Route>
                                        {/* One page per catalog item, such as
                                        /skins/star-guardian-ahri-103015. */}
                                        {ITEM_TYPE_PATHS.map((typePath) => (
                                            <Route
                                                key={typePath}
                                                path={`/${typePath}/:slug`}
                                                element={<ItemPage />}
                                            />
                                        ))}
                                        {Object.entries(REDIRECTS).map(
                                            ([from, to]) => (
                                                <Route
                                                    key={from}
                                                    path={from}
                                                    element={
                                                        <Navigate to={to} replace />
                                                    }
                                                />
                                            ),
                                        )}
                                        <Route path="*" element={<NotFound />} />
                                    </Route>
                                </Routes>
                            </WishlistProvider>
                        </AuthModalProvider>
                    </AuthContextProvider>
                </TooltipProvider>
            </MythicStatusProvider>
        </BrowserRouter>
    </StrictMode>,
);
