// Site wide links and navigation. Change external URLs here and every
// header, footer, and support card picks them up.

export const KOFI_URL = 'https://ko-fi.com/zandonella';
export const DISCORD_URL = 'https://discord.gg/Fpzg57GMDR';
export const API_DOCS_URL = 'https://api.rotations.lol/docs/';
export const CONTACT_EMAIL = 'contact@rotations.lol';

export type NavItem = {
    to: string;
    label: string;
    description?: string;
};

// Ordered by priority. Skin sales lead now that only the featured
// Mythic Shop offers are tracked.
export const PRIMARY_NAV: NavItem[] = [
    { to: '/sales', label: 'Skin Sales' },
    { to: '/mythic', label: 'Mythic Shop' },
    { to: '/catalog', label: 'Catalog' },
    { to: '/wishlist', label: 'Wishlist' },
];

export const TOOLS_NAV: NavItem[] = [
    {
        to: '/sanctum-calculator',
        label: 'Sanctum Calculator',
        description: 'Current banners, pity, and RP cost.',
    },
    {
        to: '/your-shop',
        label: 'Your Shop Status',
        description: 'Whether Your Shop is live right now.',
    },
    {
        to: '/leaderboard',
        label: 'Most Wishlisted',
        description: 'The 50 skins players want most.',
    },
];
