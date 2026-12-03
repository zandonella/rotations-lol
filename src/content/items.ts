// URLs, SEO copy, and FAQs for the per-item pages (/skins/<name>-<id> and
// friends). Shared by the item route and scripts/generateRouteHtml.ts, which
// prerenders one page per catalog item, so both always say the same thing.
// Like pages.ts, this file must stay importable from Node with
// `--experimental-strip-types`: relative `.ts` imports only.
import { PAGES, SITE_NAME, type FAQ, type PageContent } from './pages.ts';

export type ItemTypeInfo = {
    // First URL segment, for example "skins".
    path: string;
    // Lowercase noun used in sentences, for example "summoner icon".
    noun: string;
    // Title case label, for example "Summoner Icon".
    label: string;
};

export const ITEM_TYPES: Record<number, ItemTypeInfo> = {
    1: { path: 'skins', noun: 'skin', label: 'Skin' },
    2: { path: 'chromas', noun: 'chroma', label: 'Chroma' },
    3: { path: 'emotes', noun: 'emote', label: 'Emote' },
    4: { path: 'icons', noun: 'summoner icon', label: 'Summoner Icon' },
    5: { path: 'finishers', noun: 'finisher', label: 'Finisher' },
    6: { path: 'wards', noun: 'ward skin', label: 'Ward Skin' },
    7: { path: 'titles', noun: 'title', label: 'Title' },
};

export const ITEM_TYPE_PATHS = Object.values(ITEM_TYPES).map(
    (type) => type.path,
);

export type ItemKey = {
    ItemType: number;
    RiotItemID: number;
    Name: string;
};

export function slugify(name: string): string {
    return name
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// The Riot ID at the end keeps the URL working even if Riot renames the item.
export function itemPath(item: ItemKey): string {
    const type = ITEM_TYPES[item.ItemType] ?? ITEM_TYPES[1];
    const slug = slugify(item.Name);
    return `/${type.path}/${slug ? `${slug}-` : ''}${item.RiotItemID}`;
}

export function parseItemPath(
    pathname: string,
): { itemType: number; riotItemID: number } | null {
    const match = /^\/([a-z]+)\/(?:[a-z0-9-]*-)?(\d+)\/?$/.exec(pathname);
    if (!match) return null;
    const entry = Object.entries(ITEM_TYPES).find(
        ([, type]) => type.path === match[1],
    );
    if (!entry) return null;
    return { itemType: Number(entry[0]), riotItemID: Number(match[2]) };
}

export function isItemPath(pathname: string): boolean {
    return parseItemPath(pathname) !== null;
}

export function itemImageUrl(imageUrl: string | null | undefined) {
    if (!imageUrl || imageUrl.endsWith('url=null')) return null;
    return imageUrl.startsWith('//') ? `https:${imageUrl}` : imageUrl;
}

// Everything the item page copy is built from. The route fills this from
// Supabase at runtime and the build script fills it from a full export.
export type ItemFacts = {
    item: ItemKey & {
        ItemID: string;
        ImageURL: string | null;
    };
    champion: { id: number; Name: string } | null;
    skinline: { id: number; Name: string } | null;
    universe: string | null;
    // The skin a chroma belongs to.
    parent: ItemKey | null;
    chromaCount: number;
    // Newest first.
    sales: {
        SaleStartAt: string;
        SaleEndAt: string;
        SalePrice: number;
        NormalPrice: number;
        PercentOff: number;
        Currency: string;
        Limited: boolean;
    }[];
    // Newest first.
    mythic: {
        SaleStartAt: string;
        SaleEndAt: string;
        Price: number;
        Section: string;
        IsBundle: boolean;
    }[];
    // Newest first.
    sanctum: {
        SaleStartAt: string;
        SaleEndAt: string;
        Rarity: string;
    }[];
};

export type ItemPageContent = PageContent & {
    trail: { name: string; path: string }[];
    image: string | null;
};

const CURRENCY_NAMES: Record<string, string> = {
    RP: 'RP',
    IP: 'Blue Essence',
    ME: 'Mythic Essence',
};

export function currencyName(currency: string) {
    return CURRENCY_NAMES[currency] ?? currency;
}

export function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });
}

function shortDate(iso: string, withYear: boolean) {
    return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: withYear ? 'numeric' : undefined,
        timeZone: 'UTC',
    });
}

// "Sep 21, 2026" for one day offers, otherwise "Sep 21 to Sep 28, 2026".
export function formatDateRange(start: string, end: string) {
    const startMs = Date.parse(start);
    const endMs = Date.parse(end);
    if (endMs - startMs <= 26 * 60 * 60 * 1000) return shortDate(start, true);
    const sameYear =
        new Date(startMs).getUTCFullYear() === new Date(endMs).getUTCFullYear();
    return `${shortDate(start, !sameYear)} to ${shortDate(end, true)}`;
}

function number(value: number) {
    return value.toLocaleString('en-US');
}

// "once", "twice", or "5 times".
function times(count: number) {
    if (count === 1) return 'once';
    if (count === 2) return 'twice';
    return `${count} times`;
}

function article(word: string) {
    return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

// Weekly and limited sales in RP or Blue Essence with a real discount.
function discountedSales(facts: ItemFacts) {
    return facts.sales.filter((sale) => sale.SalePrice < sale.NormalPrice);
}

export function usualPrice(facts: ItemFacts) {
    const sale = facts.sales.find(
        (entry) => entry.Currency === 'RP' && entry.NormalPrice > 0,
    );
    return sale ? sale.NormalPrice : null;
}

const MYTHIC_SECTIONS: Record<string, string> = {
    FEATURED: 'Featured offer',
    BIWEEKLY: 'Biweekly rotation',
    WEEKLY: 'Weekly rotation',
    DAILY: 'Daily rotation',
};

export type HistoryRow = {
    start: string;
    end: string;
    // Where the item was offered, for example "Weekly skin sale".
    where: string;
    detail: string | null;
    price: number | null;
    normalPrice: number | null;
    currency: string | null;
    percentOff: number | null;
};

// Every recorded skin sale, Mythic Shop offer, and Sanctum banner for the
// item in one list, newest first.
export function historyRows(facts: ItemFacts): HistoryRow[] {
    const rows: HistoryRow[] = [
        ...facts.sales.map((sale) => ({
            start: sale.SaleStartAt,
            end: sale.SaleEndAt,
            where:
                sale.Currency === 'IP'
                    ? 'Blue Essence Emporium'
                    : sale.Limited
                      ? 'Limited sale'
                      : 'Weekly skin sale',
            detail: null,
            price: sale.SalePrice,
            normalPrice:
                sale.NormalPrice > sale.SalePrice ? sale.NormalPrice : null,
            currency: sale.Currency,
            percentOff: sale.PercentOff > 0 ? sale.PercentOff : null,
        })),
        ...facts.mythic.map((offer) => ({
            start: offer.SaleStartAt,
            end: offer.SaleEndAt,
            where: 'Mythic Shop',
            detail: `${MYTHIC_SECTIONS[offer.Section] ?? 'Rotation'}${offer.IsBundle ? ', in a bundle' : ''}`,
            price: offer.Price,
            normalPrice: null,
            currency: 'ME',
            percentOff: null,
        })),
        ...facts.sanctum.map((banner) => ({
            start: banner.SaleStartAt,
            end: banner.SaleEndAt,
            where: 'Sanctum',
            detail:
                banner.Rarity === 'EXALTED'
                    ? 'Exalted banner'
                    : 'Mythic Variant banner',
            price: null,
            normalPrice: null,
            currency: null,
            percentOff: null,
        })),
    ];
    return rows.sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
}

// One sentence describing what the item is, used as the page's opening.
export function itemSummary(facts: ItemFacts): string {
    const { item, champion, skinline, universe, parent } = facts;
    const type = ITEM_TYPES[item.ItemType] ?? ITEM_TYPES[1];

    if (item.ItemType === 2 && parent) {
        return `${item.Name} is a chroma for the ${parent.Name} skin in League of Legends.`;
    }

    let sentence = `${item.Name} is ${article(type.noun)} League of Legends ${type.noun}`;
    if (champion) sentence += ` for ${champion.Name}`;
    if (skinline) {
        sentence += ` from the ${skinline.Name} skinline`;
        if (universe && universe !== skinline.Name) {
            sentence += ` in the ${universe} universe`;
        }
    }
    return `${sentence}.`;
}

// Sentences about the item's recorded sales, newest first.
export function historySummary(facts: ItemFacts): string {
    const sales = discountedSales(facts);
    const parts: string[] = [];

    if (sales.length > 0) {
        const last = sales[0];
        const price = `${number(last.SalePrice)} ${currencyName(last.Currency)}`;
        parts.push(
            sales.length === 1
                ? `Rotations.lol has recorded it in one sale, which started on ${formatDate(last.SaleStartAt)} with a price of ${price} at ${last.PercentOff}% off.`
                : `Rotations.lol has recorded it in ${sales.length} sales. The most recent one started on ${formatDate(last.SaleStartAt)} with a price of ${price} at ${last.PercentOff}% off.`,
        );
    }
    if (facts.mythic.length > 0) {
        const last = facts.mythic[0];
        const offer = `on ${formatDate(last.SaleStartAt)} for ${number(last.Price)} Mythic Essence`;
        parts.push(
            facts.mythic.length === 1
                ? `It has been in the Mythic Shop once, ${offer}.`
                : `It has been in the Mythic Shop ${times(facts.mythic.length)}, most recently ${offer}.`,
        );
    }
    const emporium = facts.sales.filter((sale) => sale.Currency === 'IP');
    if (emporium.length > 0) {
        parts.push(
            `It was last offered for ${number(emporium[0].SalePrice)} Blue Essence in the Emporium that opened on ${formatDate(emporium[0].SaleStartAt)}.`,
        );
    }
    if (facts.sanctum.length > 0) {
        const opened = formatDate(facts.sanctum[0].SaleStartAt);
        parts.push(
            facts.sanctum.length === 1
                ? `It was the featured reward in a Sanctum banner that opened on ${opened}.`
                : `It has been the featured reward in ${facts.sanctum.length} Sanctum banners, most recently one that opened on ${opened}.`,
        );
    }
    if (parts.length === 0) {
        parts.push(
            'Rotations.lol has not recorded it in a skin sale or the Mythic Shop yet. Add it to your wishlist and we will email you when it shows up.',
        );
    }
    return parts.join(' ');
}

function itemFaqs(facts: ItemFacts): FAQ[] {
    const { item } = facts;
    const faqs: FAQ[] = [];
    const sales = discountedSales(facts);
    const price = usualPrice(facts);

    if (sales.length > 0) {
        const last = sales[0];
        faqs.push({
            title: `When was ${item.Name} last on sale?`,
            content: `The most recent sale Rotations.lol recorded for ${item.Name} ran from ${formatDate(last.SaleStartAt)} to ${formatDate(last.SaleEndAt)}. It cost ${number(last.SalePrice)} ${currencyName(last.Currency)} during that sale, which was ${last.PercentOff}% off.`,
        });
    }

    if (price !== null) {
        const lowest = Math.min(
            ...sales
                .filter((sale) => sale.Currency === 'RP')
                .map((sale) => sale.SalePrice),
        );
        faqs.push({
            title: `How much does ${item.Name} cost?`,
            content: Number.isFinite(lowest)
                ? `${item.Name} normally costs ${number(price)} RP. The lowest sale price Rotations.lol has recorded is ${number(lowest)} RP.`
                : `${item.Name} normally costs ${number(price)} RP.`,
        });
    }

    if (facts.mythic.length > 0) {
        const last = facts.mythic[0];
        faqs.push({
            title: `Has ${item.Name} been in the Mythic Shop?`,
            content: `Yes. ${item.Name} has appeared in the Mythic Shop ${times(facts.mythic.length)} since Rotations.lol started tracking it. The most recent appearance began on ${formatDate(last.SaleStartAt)} with a price of ${number(last.Price)} Mythic Essence.`,
        });
    }

    if (item.ItemType === 1 && facts.chromaCount > 0) {
        faqs.push({
            title: `How many chromas does ${item.Name} have?`,
            content:
                facts.chromaCount === 1
                    ? `${item.Name} has one chroma. It is listed on this page with a link to its own page and sale history.`
                    : `${item.Name} has ${facts.chromaCount} chromas. Each one is listed on this page with a link to its own page and sale history.`,
        });
    }

    return faqs;
}

export function itemPage(facts: ItemFacts): ItemPageContent {
    const { item, champion, parent } = facts;
    const type = ITEM_TYPES[item.ItemType] ?? ITEM_TYPES[1];
    const path = itemPath(item);
    const hasHistory =
        facts.sales.length > 0 ||
        facts.mythic.length > 0 ||
        facts.sanctum.length > 0;

    const title = hasHistory
        ? `${item.Name} Price and Sale History | LoL ${type.label}`
        : `${item.Name} | League of Legends ${type.label} | ${SITE_NAME}`;

    const summary = itemSummary(facts);
    const latest = discountedSales(facts)[0];
    let description: string;
    if (latest) {
        description = `${summary} It was last on sale on ${formatDate(latest.SaleStartAt)} for ${number(latest.SalePrice)} ${currencyName(latest.Currency)}. See every recorded sale and get an email when it is discounted again.`;
    } else if (facts.mythic.length > 0) {
        description = `${summary} It was last in the Mythic Shop on ${formatDate(facts.mythic[0].SaleStartAt)}. See every appearance and get an email when it returns.`;
    } else {
        description = `${summary} Add it to your wishlist to get an email when it shows up in a skin sale or the Mythic Shop.`;
    }

    const trail = [{ name: PAGES.catalog.name, path: PAGES.catalog.path }];
    if (parent) {
        trail.push({ name: parent.Name, path: itemPath(parent) });
    } else if (champion && item.ItemType === 1) {
        trail.push({
            name: `${champion.Name} skins`,
            path: `${PAGES.catalog.path}?champion=${champion.id}`,
        });
    }

    return {
        path,
        slug: path.slice(1).replace(/\//g, '-'),
        name: item.Name,
        title,
        description,
        h1: item.Name,
        intro: `${summary} ${historySummary(facts)}`,
        faqs: itemFaqs(facts),
        indexable: true,
        trail,
        image: itemImageUrl(item.ImageURL),
    };
}
