// Single source of truth for every page's SEO metadata and static copy.
//
// Consumed by the React routes (through <Seo /> and <PageHeader />) and by the
// build scripts in scripts/ (sitemap, per-route static HTML, OG screenshots).
// The scripts run under `node --experimental-strip-types`, so this file must
// stay plain data with no path aliases and no imports that are not `.ts`.
//
// All copy follows the workspace content style. Write complete sentences and
// do not break sentences apart with dashes or colons.

export type FAQ = {
    title: string;
    content: string;
};

export type PageContent = {
    path: string;
    // Used for the OG image file name (og/<slug>.png).
    slug: string;
    // Short label for breadcrumbs and navigation.
    name: string;
    title: string;
    description: string;
    h1: string;
    intro: string;
    faqs?: FAQ[];
    // Indexable pages are listed in the sitemap and get prerendered HTML.
    indexable: boolean;
    priority?: string;
    changefreq?: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
    // Breadcrumbs between Home and this page. Pages listed in PAGES work it
    // out from their path, so only generated pages (items) set this.
    trail?: { name: string; path: string }[];
};

export const SITE_NAME = 'Rotations.lol';
export const BASE_URL = 'https://rotations.lol';

// Public Supabase storage bucket where the OG screenshot workflow uploads
// per-page images (see .github/workflows/og-images.yml).
export const OG_IMAGE_BASE =
    'https://qyupmavkpeocwhitussr.supabase.co/storage/v1/object/public/og';

const YEAR = new Date().getFullYear();

const homeFAQs: FAQ[] = [
    {
        title: 'What does Rotations.lol track?',
        content:
            'Rotations.lol is a League of Legends shop tracker. It follows the Mythic Shop rotation, the weekly skin sale, Sanctum banners, and Your Shop. It also has a searchable catalog of more than 16,000 cosmetics, and every item has its own page with the sales we have recorded for it.',
    },
    {
        title: 'How do I get notified when a skin goes on sale in League of Legends?',
        content:
            'Create a free account, then add any skin, chroma, emote, icon, or ward from the catalog to your wishlist. After each shop update, Rotations.lol sends you one email that lists the wishlisted items now in a skin sale or the Mythic Shop.',
    },
    {
        title: 'Does the catalog include every League of Legends skin?',
        content:
            'The catalog includes more than 16,000 League of Legends cosmetics, including skins, chromas, emotes, icons, and wards. You can search and wishlist items even when they are not in the current Mythic Shop or skin sale.',
    },
    {
        title: 'Can every item appear in a skin sale or the Mythic Shop?',
        content:
            'No. League of Legends skin sales and the Mythic Shop use limited rotation pools controlled by Riot Games. Some skins appear often, some appear rarely, and others may never return.',
    },
    {
        title: 'Do I need an account to use Rotations.lol?',
        content:
            'No. You can browse the Mythic Shop, skin sales, Sanctum banners, and the catalog without an account. You only need one to build a wishlist and receive email alerts.',
    },
    {
        title: 'Is Rotations.lol free?',
        content:
            'Yes. Rotations.lol is free to use and is supported by ads and by players who choose to support the project on Ko-fi.',
    },
];

const mythicFAQs: FAQ[] = [
    {
        title: 'What is the League of Legends Mythic Shop?',
        content:
            'The Mythic Shop is a rotating store in League of Legends where you spend Mythic Essence on Prestige skins, Mythic chromas, and other exclusive cosmetics. These items are not sold in the regular store and only return when they rotate back into the Mythic Shop.',
    },
    {
        title: 'What is in the Mythic Shop today?',
        content:
            'This page lists everything in the current LoL Mythic Shop, including the featured offer and the biweekly, weekly, and daily rotations. It updates automatically after every reset.',
    },
    {
        title: 'When is the next Mythic Shop rotation?',
        content:
            'The daily offers reset every day at 00:00 UTC, which is 5:00 PM Pacific time during daylight saving time and 4:00 PM Pacific time in winter. The weekly offers change once a week and the biweekly offers change every two weeks, both at 00:00 UTC. The featured offer has its own end date. Each section on this page has a countdown to its next reset.',
    },
    {
        title: 'How much Mythic Essence do Mythic Shop items cost?',
        content:
            'Prices vary by item. Prestige skins usually cost 125 or more Mythic Essence, while chromas, icons, and emotes cost less. Each card on this page shows the current Mythic Essence price.',
    },
    {
        title: 'Can I see past Mythic Shop rotations?',
        content:
            'Yes. The Mythic Shop history page lists the rotations Rotations.lol has recorded since it started tracking the Mythic Shop. Search for a skin to see when it last appeared.',
    },
    {
        title: 'Do Mythic Shop skins come back?',
        content:
            'Many Mythic Shop skins return in later rotations, but Riot Games controls the schedule and does not announce it ahead of time. Add a skin to your wishlist and Rotations.lol will email you when it is back.',
    },
    {
        title: 'Does the Mythic Shop include discounted skins?',
        content:
            'No. The Mythic Shop uses Mythic Essence and is separate from the weekly League of Legends skin sale. For RP discounts, check the current skin sale page.',
    },
    {
        title: 'Do I need an account to check the Mythic Shop?',
        content:
            'No account is required to view the current Mythic Shop. You only need one if you want a wishlist and an email when your items return.',
    },
];

const mythicHistoryFAQs: FAQ[] = [
    {
        title: 'How far back does the Mythic Shop history go?',
        content:
            'The history starts when Rotations.lol began recording the Mythic Shop, so it covers recent rotations only. Every daily, weekly, and biweekly reset since then is included, and the record grows after each reset.',
    },
    {
        title: 'How do I check when a skin was last in the Mythic Shop?',
        content:
            'Type the skin name into the search box on this page. The results show every recorded rotation that included the item, with the newest appearance first. Each skin also has its own page with the same history.',
    },
    {
        title: 'Can the history predict the next Mythic Shop rotation?',
        content:
            'No. Riot Games does not publish future Mythic Shop rotations. The history shows how often an item has come back since tracking began, which gives a rough idea of how long you might wait.',
    },
    {
        title: 'How can I get notified when a skin returns to the Mythic Shop?',
        content:
            'Add the skin to your wishlist with a free account. Rotations.lol sends you an email when the item is back in the Mythic Shop.',
    },
];

const salesFAQs: FAQ[] = [
    {
        title: 'What skins are on sale in LoL this week?',
        content:
            'This page lists every League of Legends skin, chroma, and bundle in the current sale, with the sale price, the original price, and the discount. It updates automatically when the sale changes.',
    },
    {
        title: 'When is the next League of Legends skin sale?',
        content:
            'A new weekly skin sale starts every Monday at 10:00 AM Pacific time and runs for one week. The countdown on this page shows how long the current sale has left.',
    },
    {
        title: 'Can I see next week’s LoL skin sale early?',
        content:
            'Riot Games does not publish upcoming skin sales ahead of time. Rotations.lol updates this page as soon as the new sale goes live, and wishlist alerts are sent shortly after.',
    },
    {
        title: 'How much are skins discounted in League of Legends sales?',
        content:
            'Skins in the weekly sale are usually between 20% and 60% off. Limited sales, chroma sales, and the Blue Essence Emporium use their own prices, which are shown on each card.',
    },
    {
        title: 'Can I get an alert when a skin goes on sale?',
        content:
            'Yes. Add any skin to your wishlist with a free account and Rotations.lol will email you when it appears in a League of Legends skin sale or the Mythic Shop.',
    },
    {
        title: 'Do League of Legends skin sales come back?',
        content:
            'Most regular skins go on sale a few times a year, but Riot Games controls the rotation and does not say when a specific skin will return. Some skins rarely or never go on sale. Each skin page lists the sales we have recorded for it.',
    },
    {
        title: 'Does the skin sale include Mythic Shop skins?',
        content:
            'No. Mythic Shop skins rotate separately and cost Mythic Essence. Check the Mythic Shop page for Prestige skins and other Mythic content.',
    },
];

const catalogFAQs: FAQ[] = [
    {
        title: 'Does the catalog include every League of Legends skin?',
        content:
            'The catalog includes more than 16,000 League of Legends cosmetics, including skins, chromas, emotes, icons, and wards. Legacy and limited skins are included even though many of them rarely return to the store.',
    },
    {
        title: 'How do I find every skin for one champion?',
        content:
            'Choose the champion in the champion filter. You can also filter by skinline or item type, or search by name to narrow the list further.',
    },
    {
        title: 'Does every skin have its own page?',
        content:
            'Yes. Every item in the catalog has its own page with its price, its chromas, and the skin sales and Mythic Shop rotations Rotations.lol has recorded for it. Select an item name to open its page.',
    },
    {
        title: 'What does adding an item to my wishlist do?',
        content:
            'Rotations.lol watches every item on your wishlist. When one appears in a skin sale or the Mythic Shop, you get an email with the price and the date the offer ends.',
    },
    {
        title: 'Why can some items not be wishlisted?',
        content:
            'A few item types never appear in the rotations we track, so a wishlist alert for them would never be sent. Those items are still listed so the catalog stays complete.',
    },
];

const leaderboardFAQs: FAQ[] = [
    {
        title: 'What is the most wishlisted skin in League of Legends?',
        content:
            'The number one item on this leaderboard is the most wishlisted skin on Rotations.lol right now. The leaderboard ranks the 50 League of Legends skins and cosmetics on the most wishlists, and the order changes as players update their wishlists.',
    },
    {
        title: 'What are the most popular LoL skins?',
        content:
            'Ownership and play rate are the usual measures of popularity, and only Riot can see them. This leaderboard counts wishlists, which shows the skins players want to buy next. The top spots usually go to popular skinlines, older skins that rarely go on sale, and skins for heavily played champions.',
    },
    {
        title: 'Where does this data come from?',
        content:
            'The ranking is built from anonymous wishlist counts on Rotations.lol. No account information is shown, only how many players are waiting for each item.',
    },
    {
        title: 'Does wishlisting a skin help it go on sale?',
        content:
            'No. Riot Games decides which skins go on sale. A wishlist only means you get an email from Rotations.lol when the item appears in a sale or the Mythic Shop.',
    },
    {
        title: 'Do Mythic and Prestige skins appear on this leaderboard?',
        content:
            'Yes. The leaderboard covers everything in the catalog, including Mythic Shop content and Prestige skins. When a ranked item is on sale right now, its card is highlighted and shows the price and the time left.',
    },
];

const yourShopFAQs: FAQ[] = [
    {
        title: 'When is the next Your Shop in League of Legends?',
        content:
            'Riot does not publish Your Shop dates ahead of time, and the gap between one Your Shop and the next varies. This page switches to a live countdown as soon as a new Your Shop appears in the League client.',
    },
    {
        title: 'Is Your Shop the same as My Shop?',
        content:
            'Yes. Your Shop is the personalized discount shop in League of Legends that many players still call My Shop. It gives every player six discounted skin offers chosen for their account.',
    },
    {
        title: 'What is Your Shop in League of Legends?',
        content:
            'Your Shop is a limited time, personalized skin sale. Each player gets six discounted skin offers based on their match history over roughly the previous six months, with discounts usually between 20% and 70% off. Each Your Shop usually stays open for three to four weeks.',
    },
    {
        title: 'How do I check my Your Shop?',
        content:
            'Open the League of Legends client while Your Shop is active and click the Your Shop tab in the store. You reveal your six offers by clicking each card. Your Shop is only available in the desktop client.',
    },
    {
        title: 'Can you reroll Your Shop offers?',
        content:
            'No. Your six offers are fixed for the entire sale. There is no reroll, refresh, or swap, so the only option is to wait for the next Your Shop.',
    },
    {
        title: 'Do Legendary skins appear in Your Shop?',
        content:
            'Usually Your Shop only includes skins priced at 1350 RP or less, but Riot occasionally adds a Legendary discount for special occasions such as the holiday season and big events like Worlds.',
    },
    {
        title: 'Which skins never appear in Your Shop?',
        content:
            'Ultimate skins, skins released within the last 90 days, Limited and Loot exclusive skins, ranked reward skins, Mythic and Exalted content, bundle exclusive skins, and skins that are already on sale are excluded from Your Shop.',
    },
    {
        title: 'Can you gift skins from Your Shop?',
        content:
            'No. Your Shop offers are tied to your account and can only be bought for yourself. To gift a skin, you have to buy it at its regular store price.',
    },
];

const sanctumFAQs: FAQ[] = [
    {
        title: 'What is the Sanctum in League of Legends?',
        content:
            'The Sanctum is a rotating League of Legends shop where players spend Ancient Sparks to draw rewards. Each Ancient Spark costs 400 RP. Exalted banners and Mythic Variant banners use separate guarantee counters.',
    },
    {
        title: 'What is the current Sanctum rotation?',
        content:
            'The current Sanctum banners section shows every active Exalted and Mythic Variant banner. Each banner includes its guarantee limit and the time remaining before it ends.',
    },
    {
        title: 'What are the Sanctum reward odds?',
        content:
            'Riot lists a 0.5 percent base chance for the featured S tier reward. An Exalted skin is guaranteed by pull 80, and a Mythic Variant is guaranteed by pull 40.',
    },
    {
        title: 'How much does it cost to hit pity?',
        content:
            'Each pull costs 400 RP. The maximum cost from zero progress is 32,000 RP for an Exalted banner and 16,000 RP for a Mythic Variant banner. Starting from zero, the expected pull count is about 66.1 for an Exalted reward and about 36.3 for a Mythic Variant reward.',
    },
    {
        title: 'Does the pity counter carry over between Sanctum banners?',
        content:
            'The pity counter carries over between banners of the same type. Exalted progress carries forward to the next Exalted banner, and Mythic Variant progress carries forward to the next Mythic Variant banner. Progress does not transfer between the two types, and each counter resets when you receive its featured reward.',
    },
    {
        title: 'How does the Sanctum pity calculator work?',
        content:
            'The calculator assumes your previous pulls did not award the featured S tier reward. It applies the published 0.5 percent base rate to each remaining pull and assigns all remaining probability to the guaranteed pull. The expected cost equals the expected number of remaining pulls multiplied by 400 RP.',
    },
    {
        title: 'Are these odds official?',
        content:
            'The calculator uses the base rate and pull price published by Riot. The guarantee limits come from the current banner data in the League client. Riot can change these values, so review the disclosure in the client before spending.',
    },
];

export const PAGES = {
    home: {
        path: '/',
        slug: 'home',
        name: 'Home',
        title: 'LoL Shop Rotation Today | Mythic Shop and Skin Sale Tracker',
        description:
            'See today’s LoL Mythic Shop rotation, the weekly skin sale, and Sanctum banners. Add any skin to your wishlist and get an email when it goes on sale.',
        h1: 'Today’s League of Legends shop rotation',
        intro: 'Rotations.lol shows what is in the Mythic Shop, the weekly skin sale, and the Sanctum right now, so you can check the LoL shop without opening the client. Add skins to your wishlist and we will email you when one of them goes on sale.',
        faqs: homeFAQs,
        indexable: true,
        priority: '1.00',
        changefreq: 'daily',
    },
    mythic: {
        path: '/mythic',
        slug: 'mythic',
        name: 'Mythic Shop',
        title: 'LoL Mythic Shop Rotation Today | League of Legends Mythic Shop',
        description:
            'See today’s LoL Mythic Shop rotation with featured, biweekly, weekly, and daily offers, Mythic Essence prices, and a live countdown to the next reset.',
        h1: 'Today’s LoL Mythic Shop rotation',
        intro: 'Every offer in the current League of Legends Mythic Shop, from the featured Prestige skins to the daily Mythic Essence offers. The page updates after every reset, and each section shows when its rotation changes next.',
        faqs: mythicFAQs,
        indexable: true,
        priority: '1.00',
        changefreq: 'hourly',
    },
    mythicHistory: {
        path: '/mythic/history',
        slug: 'mythic-history',
        name: 'Mythic Shop History',
        title: 'Mythic Shop Rotation History | Past LoL Mythic Shop Offers',
        description:
            'Browse past League of Legends Mythic Shop rotations recorded by Rotations.lol. Search any skin to see when it was last in the Mythic Shop and what it cost.',
        h1: 'Mythic Shop rotation history',
        intro: 'Past League of Legends Mythic Shop rotations recorded by Rotations.lol. Search for a skin to see which rotations included it and what it cost. The record starts when tracking began, so older rotations are not included.',
        faqs: mythicHistoryFAQs,
        indexable: true,
        priority: '0.80',
        changefreq: 'daily',
    },
    sales: {
        path: '/sales',
        slug: 'sales',
        name: 'Skin Sales',
        title: 'LoL Skin Sale This Week | League of Legends Skin Sales',
        description:
            'See every League of Legends skin on sale this week with sale prices, discounts, and a countdown to the next weekly sale. Updated automatically.',
        h1: 'LoL skin sale this week',
        intro: 'Every League of Legends skin, chroma, and bundle on sale right now, with the sale price, the discount, and the time left before the next weekly sale. The page updates automatically when the sale changes.',
        faqs: salesFAQs,
        indexable: true,
        priority: '0.90',
        changefreq: 'daily',
    },
    catalog: {
        path: '/catalog',
        slug: 'catalog',
        name: 'Catalog',
        title: 'All League of Legends Skins and Chromas | LoL Skin Catalog',
        description:
            'Search every League of Legends skin, chroma, emote, icon, and ward. Filter by champion or skinline, see each item’s sale history, and get sale alerts.',
        h1: 'All League of Legends skins and cosmetics',
        intro: 'Search more than 16,000 League of Legends cosmetics and filter by champion, skinline, or item type. Open any item to see its price and recorded sales, or add it to your wishlist to get an email when it goes on sale.',
        faqs: catalogFAQs,
        indexable: true,
        priority: '0.80',
        changefreq: 'weekly',
    },
    leaderboard: {
        path: '/leaderboard',
        slug: 'leaderboard',
        name: 'Most Wishlisted',
        title: 'Most Wishlisted LoL Skins | Top 50 Most Wanted League Skins',
        description:
            'The 50 most wishlisted League of Legends skins on Rotations.lol, ranked by current wishlist counts. See which skins players want most and which are on sale now.',
        h1: 'Most wishlisted LoL skins',
        intro: 'The 50 League of Legends skins and cosmetics that Rotations.lol players want most, ranked by how many wishlists each one is on. Items that are on sale right now are highlighted.',
        faqs: leaderboardFAQs,
        indexable: true,
        priority: '0.70',
        changefreq: 'daily',
    },
    yourShop: {
        path: '/your-shop',
        slug: 'your-shop',
        name: 'Your Shop',
        title: `When Is the Next Your Shop? LoL Your Shop Status ${YEAR}`,
        description: `Is League of Legends Your Shop live right now? Check the current status, see when the last Your Shop ran, and learn how My Shop picks your six discounts.`,
        h1: 'Is Your Shop live right now?',
        intro: 'Your Shop, which many players still call My Shop, is the personalized skin sale in League of Legends. This page shows whether it is live right now and switches to a countdown when a new Your Shop opens in the client.',
        faqs: yourShopFAQs,
        indexable: true,
        priority: '0.80',
        changefreq: 'daily',
    },
    sanctum: {
        path: '/sanctum-calculator',
        slug: 'sanctum-calculator',
        name: 'Sanctum Calculator',
        title: 'LoL Sanctum Rotation and Pity Calculator | Rotations.lol',
        description:
            'See the current League of Legends Sanctum rotation, banner end times, and Exalted and Mythic Variant pity limits, then calculate your odds and RP cost.',
        h1: 'LoL Sanctum rotation and pity calculator',
        intro: 'See the current League of Legends Sanctum banners, when each one ends, and its pity limit. Then enter your pull count to estimate your remaining odds and RP cost.',
        faqs: sanctumFAQs,
        indexable: true,
        priority: '0.90',
        changefreq: 'daily',
    },
    about: {
        path: '/about',
        slug: 'about',
        name: 'About',
        title: 'About Rotations.lol | League of Legends Shop Tracker',
        description:
            'Rotations.lol is an independent League of Legends shop tracker for the Mythic Shop, skin sales, Sanctum banners, and Your Shop, with free wishlist alerts.',
        h1: 'About Rotations.lol',
        intro: 'Rotations.lol is an independent project that tracks League of Legends shop rotations and sends email alerts when the cosmetics you want become available.',
        indexable: true,
        priority: '0.50',
        changefreq: 'monthly',
    },
    privacy: {
        path: '/privacy',
        slug: 'privacy',
        name: 'Privacy Policy',
        title: 'Privacy Policy | Rotations.lol',
        description:
            'How Rotations.lol collects, uses, and protects your information, including analytics, advertising cookies, and wishlist email alerts.',
        h1: 'Privacy Policy',
        intro: 'This policy explains what information Rotations.lol collects, how it is used, and the choices you have.',
        indexable: true,
        priority: '0.30',
        changefreq: 'yearly',
    },
    terms: {
        path: '/terms',
        slug: 'terms',
        name: 'Terms of Use',
        title: 'Terms of Use | Rotations.lol',
        description:
            'The terms that apply when you use Rotations.lol, the League of Legends shop tracker and wishlist alert service.',
        h1: 'Terms of Use',
        intro: 'These terms explain the rules for using Rotations.lol and its features.',
        indexable: true,
        priority: '0.30',
        changefreq: 'yearly',
    },
    wishlist: {
        path: '/wishlist',
        slug: 'wishlist',
        name: 'Wishlist',
        title: 'My Wishlist | Rotations.lol',
        description:
            'Your League of Legends skin wishlist. Get an email when any wishlisted skin appears in a sale or the Mythic Shop.',
        h1: 'Your wishlist',
        intro: 'Track up to 50 League of Legends skins and cosmetics. We email you when a wishlisted item appears in a supported skin sale or the Mythic Shop.',
        indexable: false,
    },
    settings: {
        path: '/settings',
        slug: 'settings',
        name: 'Settings',
        title: 'Settings | Rotations.lol',
        description: 'Manage your Rotations.lol account.',
        h1: 'Settings',
        intro: 'Manage your account, password, and display preferences.',
        indexable: false,
    },
} satisfies Record<string, PageContent>;

export type PageKey = keyof typeof PAGES;

export function pageUrl(page: Pick<PageContent, 'path'>): string {
    return page.path === '/' ? `${BASE_URL}/` : `${BASE_URL}${page.path}`;
}
