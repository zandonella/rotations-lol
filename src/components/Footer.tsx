import { Link } from 'react-router';
import { FaDiscord } from 'react-icons/fa6';
import { CONTACT_EMAIL, DISCORD_URL } from '@/lib/site';
import Logo from './Logo';
import { KofiLink } from './Support';

// Footer links double as internal links for search engines, so every
// indexable page is reachable from every page.
const COLUMNS = [
    {
        title: 'Trackers',
        links: [
            { to: '/sales', label: 'LoL Skin Sales' },
            { to: '/mythic', label: 'Mythic Shop Rotation' },
            { to: '/sanctum-calculator', label: 'Sanctum Rotation' },
            { to: '/your-shop', label: 'Your Shop Dates' },
        ],
    },
    {
        title: 'Browse',
        links: [
            { to: '/catalog', label: 'All LoL Skins' },
            { to: '/leaderboard', label: 'Most Wishlisted Skins' },
            { to: '/wishlist', label: 'My Wishlist' },
        ],
    },
    {
        title: 'Rotations.lol',
        links: [
            { to: '/about', label: 'About' },
            { to: '/developers', label: 'Free LoL Shop API' },
            { to: '/privacy', label: 'Privacy Policy' },
            { to: '/terms', label: 'Terms of Use' },
        ],
    },
];

export default function Footer() {
    return (
        <footer className="border-border/70 bg-sidebar text-sidebar-foreground mt-16 w-full border-t">
            <div className="page-container py-12">
                <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
                    <div className="max-w-sm space-y-4">
                        <Logo />
                        <p className="text-muted-foreground text-sm leading-6">
                            The League of Legends shop tracker. Check skin
                            sales, the Mythic Shop, and Sanctum banners at a
                            glance, and get an email when the skins you want
                            come back.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <KofiLink location="footer" variant="compact" />
                            <a
                                href={DISCORD_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="border-border hover:bg-accent inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors"
                            >
                                <FaDiscord
                                    className="size-4 text-[#7983f5]"
                                    aria-hidden
                                />
                                Discord
                            </a>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
                        {COLUMNS.map((column) => (
                            <div key={column.title}>
                                <p className="text-foreground text-sm font-semibold">
                                    {column.title}
                                </p>
                                <ul className="mt-3 space-y-2.5">
                                    {column.links.map((link) => (
                                        <li key={link.to}>
                                            <Link
                                                to={link.to}
                                                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                    {column.title === 'Rotations.lol' && (
                                        <li>
                                            <a
                                                href={`mailto:${CONTACT_EMAIL}`}
                                                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                                            >
                                                Contact
                                            </a>
                                        </li>
                                    )}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border-border/70 text-muted-foreground mt-10 flex flex-col gap-4 border-t pt-6 text-xs leading-relaxed md:flex-row md:justify-between">
                    <p className="shrink-0">
                        &copy; {new Date().getFullYear()} Rotations.lol
                    </p>
                    <p className="max-w-3xl md:text-right">
                        Rotations.lol isn't endorsed by Riot Games and doesn't
                        reflect the views or opinions of Riot Games or anyone
                        officially involved in producing or managing Riot Games
                        properties. Riot Games, and all associated properties
                        are trademarks or registered trademarks of Riot Games,
                        Inc.
                    </p>
                </div>
            </div>
        </footer>
    );
}
