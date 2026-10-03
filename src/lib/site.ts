// Site wide links and navigation. Change external URLs here and every
// header, footer, and support card picks them up.

// TODO: replace with the real Ko-fi page before merging.
export const KOFI_URL = 'https://ko-fi.com/rotationslol';
export const DISCORD_URL = 'https://discord.gg/Fpzg57GMDR';
export const CONTACT_EMAIL = 'contact@rotations.lol';

export type NavItem = {
    to: string;
    label: string;
    description?: string;
};

// Ordered by traffic. The Mythic Shop is by far the most visited page.
export const PRIMARY_NAV: NavItem[] = [
    { to: '/mythic', label: 'Mythic Shop' },
    { to: '/sales', label: 'Skin Sales' },
    { to: '/catalog', label: 'Catalog' },
    { to: '/wishlist', label: 'Wishlist' },
];

export const TOOLS_NAV: NavItem[] = [
    {
        to: '/mythic/history',
        label: 'Mythic Shop History',
        description: 'Every past rotation, searchable by skin.',
    },
    {
        to: '/sanctum-calculator',
        label: 'Sanctum Calculator',
        description: 'Current banners, pity, and RP cost.',
    },
    {
        to: '/your-shop',
        label: 'Your Shop Dates',
        description: 'Live status and the next expected Your Shop.',
    },
    {
        to: '/leaderboard',
        label: 'Most Wishlisted',
        description: 'The 20 skins players want most.',
    },
];
