import { Suspense, lazy, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import {
    LuChevronDown,
    LuHeart,
    LuLogOut,
    LuMenu,
    LuSettings,
    LuUserRound,
} from 'react-icons/lu';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/providers/AuthContext';
import { useAuthModal } from '@/providers/AuthModalContext';
import { DISCORD_URL, PRIMARY_NAV, TOOLS_NAV } from '@/lib/site';
import { cn } from '@/lib/utils';
import Logo from './Logo';

// The sign in dialog pulls in the form validation library, which public pages
// never need until someone opens it, so it loads on first use.
const AuthModal = lazy(() => import('./AuthModal'));

function LazyAuthModal() {
    const { open } = useAuthModal();
    const [requested, setRequested] = useState(open);
    if (open && !requested) setRequested(true);
    if (!requested) return null;
    return (
        <Suspense fallback={null}>
            <AuthModal />
        </Suspense>
    );
}
import { KofiLink } from './Support';
import { ThemeToggle } from './ThemeButton';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
        'relative rounded-md px-3 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        isActive
            ? 'text-foreground after:bg-primary after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full'
            : 'text-foreground/65 hover:text-foreground',
    );

export default function Navbar() {
    return (
        <header className="sticky top-0 z-50">
            <a
                href="#main"
                className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-4 py-2 text-sm font-semibold focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
            >
                Skip to content
            </a>
            <div className="border-border/70 bg-background/80 supports-[backdrop-filter]:bg-background/65 border-b backdrop-blur-xl">
                <nav
                    aria-label="Main"
                    className="page-container flex h-16 items-center gap-2"
                >
                    <Logo className="mr-4" />

                    <div className="hidden items-center gap-0.5 lg:flex">
                        {PRIMARY_NAV.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end
                                className={navLinkClass}
                            >
                                {label}
                            </NavLink>
                        ))}
                        <ToolsMenu />
                    </div>

                    <div className="ml-auto flex items-center gap-1">
                        <KofiLink
                            location="header"
                            variant="ghost"
                            label="Support"
                            className="hidden xl:inline-flex"
                        />
                        <ThemeToggle className="hidden sm:inline-flex" />
                        <AccountArea />
                        <MobileMenu />
                    </div>
                </nav>
            </div>
            <LazyAuthModal />
        </header>
    );
}

function ToolsMenu() {
    const [open, setOpen] = useState(false);
    const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const { pathname } = useLocation();
    const active = TOOLS_NAV.some((link) => pathname === link.to);

    // Opens on hover for mouse users and on click or keyboard for everyone.
    function hoverOpen() {
        clearTimeout(closeTimer.current);
        setOpen(true);
    }
    function hoverClose() {
        closeTimer.current = setTimeout(() => setOpen(false), 120);
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                onMouseEnter={hoverOpen}
                onMouseLeave={hoverClose}
                className={cn(
                    navLinkClass({ isActive: active }),
                    'flex cursor-pointer items-center gap-1',
                )}
            >
                Tools
                <LuChevronDown
                    className={cn(
                        'size-3.5 transition-transform duration-200',
                        open && 'rotate-180',
                    )}
                    aria-hidden
                />
            </PopoverTrigger>
            <PopoverContent
                align="start"
                sideOffset={14}
                onMouseEnter={hoverOpen}
                onMouseLeave={hoverClose}
                className="w-80 rounded-xl p-2"
            >
                <ul className="grid gap-0.5">
                    {TOOLS_NAV.map((link) => (
                        <li key={link.to}>
                            <NavLink
                                to={link.to}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) =>
                                    cn(
                                        'hover:bg-accent block rounded-lg px-3 py-2.5 transition-colors',
                                        isActive && 'bg-accent',
                                    )
                                }
                            >
                                <span className="block text-sm font-semibold">
                                    {link.label}
                                </span>
                                <span className="text-muted-foreground block text-xs">
                                    {link.description}
                                </span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </PopoverContent>
        </Popover>
    );
}

function AccountArea() {
    const { session, loading, signOut } = useAuth();
    const { openModal } = useAuthModal();
    const [open, setOpen] = useState(false);

    if (loading) {
        return <Skeleton className="h-9 w-24 rounded-md" />;
    }

    if (!session) {
        return (
            <div className="flex items-center gap-1">
                <Button
                    variant="ghost"
                    className="hidden cursor-pointer font-semibold sm:inline-flex"
                    onClick={() => openModal('sign-in')}
                >
                    Sign in
                </Button>
                <Button
                    className="cursor-pointer font-semibold"
                    onClick={() => openModal('sign-up')}
                >
                    Sign up free
                </Button>
            </div>
        );
    }

    const email = session.user.email ?? 'Your account';

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                aria-label="Account menu"
                className="border-border bg-card hover:border-primary/60 focus-visible:ring-ring/50 flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-[3px]"
            >
                <span className="text-highlight text-sm font-bold uppercase">
                    {email.charAt(0)}
                </span>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                sideOffset={10}
                className="w-64 rounded-xl p-2"
            >
                <div className="border-border mb-1 border-b px-3 pt-1 pb-3">
                    <p className="text-muted-foreground text-xs">
                        Signed in as
                    </p>
                    <p className="truncate text-sm font-semibold">{email}</p>
                </div>
                <AccountLink
                    to="/wishlist"
                    icon={<LuHeart />}
                    onClick={() => setOpen(false)}
                >
                    My wishlist
                </AccountLink>
                <AccountLink
                    to="/settings"
                    icon={<LuSettings />}
                    onClick={() => setOpen(false)}
                >
                    Settings
                </AccountLink>
                <button
                    type="button"
                    onClick={() => {
                        setOpen(false);
                        signOut();
                    }}
                    className="text-muted-foreground hover:bg-accent hover:text-foreground flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4"
                >
                    <LuLogOut />
                    Sign out
                </button>
            </PopoverContent>
        </Popover>
    );
}

function AccountLink({
    to,
    icon,
    onClick,
    children,
}: {
    to: string;
    icon: React.ReactNode;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Link
            to={to}
            onClick={onClick}
            className="hover:bg-accent flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4"
        >
            {icon}
            {children}
        </Link>
    );
}

function MobileMenu() {
    const [open, setOpen] = useState(false);
    const { session } = useAuth();
    const { openModal } = useAuthModal();
    const close = () => setOpen(false);

    const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
        cn(
            'flex items-center justify-between rounded-lg px-3 py-2.5 text-base font-semibold transition-colors',
            isActive ? 'bg-accent text-foreground' : 'hover:bg-accent/60',
        );

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <button
                    type="button"
                    aria-label="Open menu"
                    className="hover:bg-accent focus-visible:ring-ring/50 inline-flex size-10 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-[3px] lg:hidden"
                >
                    <LuMenu className="size-6" aria-hidden />
                </button>
            </SheetTrigger>
            <SheetContent
                side="right"
                className="w-[86%] gap-0 overflow-y-auto p-0 sm:max-w-sm"
            >
                <div className="border-border flex h-16 items-center border-b px-5">
                    <Logo onClick={close} />
                </div>
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <SheetDescription className="sr-only">
                    Site navigation
                </SheetDescription>

                <nav aria-label="Mobile" className="flex flex-col gap-6 p-4">
                    <div>
                        <p className="text-muted-foreground px-3 pb-2 text-xs font-medium">
                            Shop trackers
                        </p>
                        {PRIMARY_NAV.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end
                                onClick={close}
                                className={mobileLinkClass}
                            >
                                {label}
                            </NavLink>
                        ))}
                    </div>
                    <div>
                        <p className="text-muted-foreground px-3 pb-2 text-xs font-medium">
                            Tools
                        </p>
                        {TOOLS_NAV.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                onClick={close}
                                className={mobileLinkClass}
                            >
                                {label}
                            </NavLink>
                        ))}
                        <NavLink
                            to="/about"
                            onClick={close}
                            className={mobileLinkClass}
                        >
                            About
                        </NavLink>
                    </div>

                    <div className="border-border flex flex-col gap-3 border-t pt-5">
                        {!session && (
                            <div className="grid grid-cols-2 gap-2">
                                <Button
                                    variant="outline"
                                    className="cursor-pointer"
                                    onClick={() => {
                                        close();
                                        openModal('sign-in');
                                    }}
                                >
                                    Sign in
                                </Button>
                                <Button
                                    className="cursor-pointer"
                                    onClick={() => {
                                        close();
                                        openModal('sign-up');
                                    }}
                                >
                                    Sign up free
                                </Button>
                            </div>
                        )}
                        {session && (
                            <Link
                                to="/settings"
                                onClick={close}
                                className="hover:bg-accent flex items-center gap-2 rounded-lg px-3 py-2.5 text-base font-semibold"
                            >
                                <LuUserRound className="size-5" aria-hidden />
                                Account settings
                            </Link>
                        )}
                        <KofiLink location="mobile-menu" className="w-full" />
                        <div className="flex items-center justify-between px-1">
                            <a
                                href={DISCORD_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-foreground text-sm font-semibold"
                            >
                                Join the Discord
                            </a>
                            <ThemeToggle />
                        </div>
                    </div>
                </nav>
            </SheetContent>
        </Sheet>
    );
}
