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
            'Rotations.lol is a League of Legends shop tracker. It follows the Mythic Shop rotation, weekly skin sales, Sanctum banners, and Your Shop dates, and it keeps a searchable catalog of more than 16,000 cosmetics. Everything updates automatically, so you can check the LoL shop without opening the client.',
    },
    {
        title: 'How do I get notified when a skin goes on sale in League of Legends?',
        content:
            'Create a free account, then wishlist any skin, chroma, emote, icon, or ward from the catalog. Rotations.lol checks every rotation automatically and sends you one email when a wishlisted item appears in a skin sale or the Mythic Shop.',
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
            'No. You can browse the Mythic Shop, skin sales, Sanctum banners, and Your Shop dates without an account. An account is only needed to build a wishlist and receive email alerts.',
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
            'This page lists everything in the current LoL Mythic Shop, including the featured offer and the biweekly, weekly, and daily rotations. It updates automatically after every reset so it always shows the Mythic Shop for today.',
    },
    {
        title: 'When is the next Mythic Shop rotation?',
        content:
            'The daily Mythic Shop offers reset every day at 00:00 UTC, which is 5:00 PM Pacific time. The weekly rotation resets every Wednesday at the same time, and the biweekly rotation resets every other Wednesday. The featured offer has its own end date. The countdowns on this page show exactly how long each rotation has left.',
    },
    {
        title: 'How much Mythic Essence do Mythic Shop items cost?',
        content:
            'Prices vary by item. Prestige skins usually cost 125 or more Mythic Essence, while chromas, icons, and emotes cost less. Each card on this page shows the current Mythic Essence price.',
    },
    {
        title: 'Can I see past Mythic Shop rotations?',
        content:
            'Yes. The Mythic Shop history page records every past rotation day by day, so you can see when a skin last appeared and how often it returns.',
    },
    {
        title: 'Do Mythic Shop skins come back?',
        content:
            'Many Mythic Shop skins return in later rotations, but Riot Games controls the schedule and does not announce it ahead of time. Wishlist a skin and Rotations.lol will email you when it is back.',
    },
    {
        title: 'Does the Mythic Shop include discounted skins?',
        content:
            'No. The Mythic Shop uses Mythic Essence and is separate from the weekly League of Legends skin sale. For RP discounts, check the current skin sale page.',
    },
    {
        title: 'Do I need an account to check the Mythic Shop?',
        content:
            'No account is required to view the current Mythic Shop. An account is only needed if you want to wishlist items and get an email when they return.',
    },
];

const mythicHistoryFAQs: FAQ[] = [
    {
        title: 'How far back does the Mythic Shop history go?',
        content:
            'The history begins when Rotations.lol started recording the Mythic Shop automatically, and it grows with every daily, weekly, and biweekly reset. Older rotations stay available so you can look back over months of Mythic Shop offers.',
    },
    {
        title: 'How do I check when a skin was last in the Mythic Shop?',
        content:
            'Type the skin name into the search box on this page. The results show every rotation that included the item, with the newest appearance first.',
    },
    {
        title: 'Can the history predict the next Mythic Shop rotation?',
        content:
            'Riot Games does not publish future Mythic Shop rotations, so nobody can say for certain what comes next. The history does show how often an item has returned, which is a useful hint about how long you might wait.',
    },
    {
        title: 'How can I get notified when a skin returns to the Mythic Shop?',
        content:
            'Wishlist the skin with a free account. Rotations.lol checks every rotation and sends you an email when the item is back in the Mythic Shop.',
    },
];

const salesFAQs: FAQ[] = [
    {
        title: 'What skins are on sale in LoL this week?',
        content:
            'This page lists every League of Legends skin, chroma, and bundle in the current sale, with the sale price, original price, and percent off. It updates automatically so it always shows the LoL skin sale for this week.',
    },
    {
        title: 'When is the next League of Legends skin sale?',
        content:
            'League of Legends skin sales rotate every week. A new weekly sale usually starts on Monday morning Pacific time, and the countdown on this page shows exactly how long the current sale has left.',
    },
    {
        title: 'Can I see next week’s LoL skin sale early?',
        content:
            'Riot Games does not publish upcoming skin sales ahead of time. Rotations.lol updates this page as soon as the new sale goes live, and wishlist alerts are sent shortly after.',
    },
    {
        title: 'How much are skins discounted in League of Legends sales?',
        content:
            'Weekly skin sales usually range from about 20% to 60% off. Limited sales, chroma sales, and the Blue Essence Emporium use their own prices, which are shown on each card.',
    },
    {
        title: 'Can I get an alert when a skin goes on sale?',
        content:
            'Yes. Wishlist any skin with a free account and Rotations.lol will email you when it appears in a League of Legends skin sale or the Mythic Shop.',
    },
    {
        title: 'Do League of Legends skin sales come back?',
        content:
            'Most regular skins go on sale a few times a year, but Riot Games controls the rotation and does not guarantee when a specific skin will return. Some skins rarely or never go on sale.',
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
        title: 'What does adding an item to my wishlist do?',
        content:
            'Wishlisting tells Rotations.lol to watch for that item. When it appears in a skin sale or the Mythic Shop, you get an email so you can buy it before the rotation ends.',
    },
    {
        title: 'Why can some items not be wishlisted?',
        content:
            'A few item types never appear in tracked rotations, so wishlisting them would never send an alert. Those items are still listed so the catalog stays complete.',
    },
];

const leaderboardFAQs: FAQ[] = [
    {
        title: 'What is the most wishlisted skin in League of Legends?',
        content:
            'The number one item on this leaderboard is the most wishlisted skin on Rotations.lol right now. The top 20 ranks the League of Legends skins and cosmetics that players are waiting on most, and it updates live as wishlists change.',
    },
    {
        title: 'What are the most popular LoL skins?',
        content:
            'Popularity is usually measured by ownership or play rate, which only Riot can see. This leaderboard measures demand instead, meaning the skins players want next. Highly wishlisted skins tend to be fan favorite thematics, older skins that rarely go on sale, and skins for heavily played champions.',
    },
    {
        title: 'Where does this data come from?',
        content:
            'The ranking is built from anonymous wishlist counts on Rotations.lol. No account information is shown, only how many players are waiting for each item.',
    },
    {
        title: 'Does wishlisting a skin help it go on sale?',
        content:
            'No. Sale rotations are controlled entirely by Riot Games. Wishlisting means you get an email from us the moment the item appears in a sale or the Mythic Shop.',
    },
    {
        title: 'Do Mythic and Prestige skins appear on this leaderboard?',
        content:
            'Yes. The leaderboard covers everything in the catalog, including Mythic Shop content and Prestige skins. When a ranked item is available right now, its card shows the live price and time remaining.',
    },
];

const yourShopFAQs: FAQ[] = [
    {
        title: 'When is the next Your Shop in League of Legends?',
        content:
            'Riot does not publish a fixed schedule, but Your Shop has returned roughly every two to three months, about five times per year. This page estimates the next window from recent Your Shop dates and switches to a live countdown as soon as the League client reports a new Your Shop.',
    },
    {
        title: 'Is Your Shop the same as My Shop?',
        content:
            'Yes. Your Shop is the personalized discount shop in League of Legends that many players still call My Shop. It gives every player six discounted skin offers chosen for their account.',
    },
    {
        title: 'What is Your Shop in League of Legends?',
        content:
            'Your Shop is a limited time, personalized skin sale. Each player gets six discounted skin offers based on their match history over roughly the previous six months, with discounts usually between 20% and 70% off. Each Your Shop typically stays open for three to four weeks.',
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
            'Track today’s LoL Mythic Shop rotation, weekly skin sales, Sanctum banners, and Your Shop dates. Wishlist any skin and get an email when it comes back.',
        h1: 'Today’s League of Legends shop, tracked live.',
        intro: 'Rotations.lol tracks the Mythic Shop rotation, weekly skin sales, Sanctum banners, and Your Shop dates so you never have to open the client to check. Wishlist any skin, chroma, or emote and we will email you the moment it shows up.',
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
        h1: 'Today’s LoL Mythic Shop Rotation',
        intro: 'Every offer in the current League of Legends Mythic Shop, from featured Prestige skins to the daily Mythic Essence deals. This page updates automatically after every reset, so you can see what is in the Mythic Shop today and wishlist anything you want to catch next time.',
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
            'Browse past League of Legends Mythic Shop rotations day by day. Search any skin to see when it was last in the Mythic Shop and how often it returns.',
        h1: 'Mythic Shop Rotation History',
        intro: 'A day by day record of past League of Legends Mythic Shop rotations, collected automatically from the live client. Search for a skin to see when it last appeared in the Mythic Shop and how often it has come back.',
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
            'See every League of Legends skin on sale this week with sale prices, percent off, and a live countdown to the next sale rotation. Updated automatically.',
        h1: 'LoL Skin Sale This Week',
        intro: 'Every League of Legends skin, chroma, and bundle on sale right now, with sale prices, discounts, and the time left before the next rotation. The weekly skin sale updates automatically, so you can check the current LoL sale without opening the client.',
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
            'Search every League of Legends skin, chroma, emote, icon, and ward. Filter by champion or skinline and wishlist any cosmetic to get sale alerts.',
        h1: 'All League of Legends Skins and Cosmetics',
        intro: 'Search the full catalog of more than 16,000 League of Legends cosmetics. Filter by champion, skinline, or item type, then wishlist anything you want and get an email when it appears in a sale or the Mythic Shop.',
        faqs: catalogFAQs,
        indexable: true,
        priority: '0.80',
        changefreq: 'weekly',
    },
    leaderboard: {
        path: '/leaderboard',
        slug: 'leaderboard',
        name: 'Most Wishlisted',
        title: 'Most Wishlisted LoL Skins | Top 20 Most Wanted League Skins',
        description:
            'The top 20 most wishlisted League of Legends skins, ranked by live community wishlist counts. See the most wanted LoL skins and which are on sale right now.',
        h1: 'Most Wishlisted LoL Skins',
        intro: 'The top 20 League of Legends skins and cosmetics the Rotations.lol community wants most, ranked by live wishlist counts. Wishlist an item and you will get an email the moment it hits a sale or the Mythic Shop.',
        faqs: leaderboardFAQs,
        indexable: true,
        priority: '0.70',
        changefreq: 'daily',
    },
    yourShop: {
        path: '/your-shop',
        slug: 'your-shop',
        name: 'Your Shop Dates',
        title: `When Is the Next Your Shop? LoL Your Shop Dates ${YEAR}`,
        description: `Is Your Shop live right now? See recent League of Legends Your Shop dates, an estimate for the next Your Shop in ${YEAR}, and how My Shop discounts work.`,
        h1: 'When Is the Next Your Shop?',
        intro: 'Track League of Legends Your Shop, the personalized skin sale that many players still call My Shop. See whether Your Shop is live right now, when past Your Shops ran, and when the next one is likely to open based on recent dates.',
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
        h1: 'LoL Sanctum Rotation and Pity Calculator',
        intro: 'Check the current League of Legends Sanctum banners, see when each one ends, and compare its live pity limit. Then enter your pull count to estimate your remaining odds and RP cost.',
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
        h1: 'Your Wishlist',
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
