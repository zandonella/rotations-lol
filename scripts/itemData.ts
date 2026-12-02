// Loads the full catalog and sale history from Supabase for the item page
// prerender in generateRouteHtml.ts. Uses the same public URL and
// publishable key as the app, so it only reads data the site already shows.
// Each table is fetched in pages because PostgREST caps responses at 1000
// rows.
import type { ItemFacts, ItemKey } from '../src/content/items.ts';

const PAGE_SIZE = 1000;

// Related item lists match the limits used by src/routes/ItemPage.tsx.
const CHAMPION_SKIN_LIMIT = 80;
const SKINLINE_SKIN_LIMIT = 40;

type CatalogItemRow = {
    ItemID: string;
    ItemType: number;
    RiotItemID: number | null;
    Name: string;
    ImageURL: string | null;
    ChampionID: number | null;
    SkinlineID: number | null;
    ParentItemID: string | null;
    CreatedAt: string | null;
};

type SaleRow = ItemFacts['sales'][number] & {
    ItemType: number;
    RiotItemID: number;
};

type MythicRow = ItemFacts['mythic'][number] & {
    PrimaryItemID: string;
    IncludedItems: string[] | null;
};

type SanctumRow = ItemFacts['sanctum'][number] & {
    ItemType: number;
    RiotItemID: number;
};

export type ItemEntry = {
    facts: ItemFacts;
    chromas: ItemKey[];
    championSkins: ItemKey[];
    skinlineItems: ItemKey[];
    // YYYY-MM-DD of the newest change we know about, for the sitemap.
    lastmod: string;
};

type Client = { url: string; key: string };

async function fetchAll<T>(
    client: Client,
    table: string,
    select: string,
    order: string,
): Promise<T[]> {
    const rows: T[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
        const params = new URLSearchParams({
            select,
            order,
            offset: String(offset),
            limit: String(PAGE_SIZE),
        });
        const response = await fetch(
            `${client.url}/rest/v1/${table}?${params}`,
            { headers: { apikey: client.key } },
        );
        if (!response.ok) {
            throw new Error(
                `${table} request failed with HTTP ${response.status}: ${await response.text()}`,
            );
        }
        const page = (await response.json()) as T[];
        rows.push(...page);
        if (page.length < PAGE_SIZE) return rows;
    }
}

function keyOf(itemType: number, riotItemID: number) {
    return `${itemType}:${riotItemID}`;
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
    const list = map.get(key);
    if (list) list.push(value);
    else map.set(key, [value]);
}

function newestFirst<T extends { SaleStartAt: string }>(rows: T[]) {
    return rows.sort(
        (a, b) => Date.parse(b.SaleStartAt) - Date.parse(a.SaleStartAt),
    );
}

function toKey(item: CatalogItemRow): ItemKey {
    return {
        ItemType: item.ItemType,
        RiotItemID: item.RiotItemID as number,
        Name: item.Name,
    };
}

export async function loadItemEntries(
    url: string,
    key: string,
): Promise<ItemEntry[]> {
    const client = { url: url.replace(/\/+$/, ''), key };

    const [items, champions, skinlines, universes, sales, mythic, sanctum] =
        await Promise.all([
            fetchAll<CatalogItemRow>(
                client,
                'CatalogItem',
                'ItemID,ItemType,RiotItemID,Name,ImageURL,ChampionID,SkinlineID,ParentItemID,CreatedAt',
                'ItemID',
            ),
            fetchAll<{ id: number; Name: string }>(
                client,
                'Champion',
                'id,Name',
                'id',
            ),
            fetchAll<{
                id: number;
                Name: string | null;
                UniverseID: number | null;
            }>(client, 'Skinline', 'id,Name,UniverseID', 'id'),
            fetchAll<{ id: number; Name: string }>(
                client,
                'Universe',
                'id,Name',
                'id',
            ),
            fetchAll<SaleRow>(
                client,
                'CatalogSale',
                'ItemType,RiotItemID,SaleStartAt,SaleEndAt,SalePrice,NormalPrice,PercentOff,Currency,Limited',
                'SaleID',
            ),
            fetchAll<MythicRow>(
                client,
                'MythicSale',
                'PrimaryItemID,IncludedItems,SaleStartAt,SaleEndAt,Price,Section,IsBundle',
                'SaleID',
            ),
            fetchAll<SanctumRow>(
                client,
                'SanctumSale',
                'ItemType,RiotItemID,SaleStartAt,SaleEndAt,Rarity',
                'SaleID',
            ),
        ]);

    const championByID = new Map(champions.map((row) => [row.id, row]));
    const skinlineByID = new Map(skinlines.map((row) => [row.id, row]));
    const universeByID = new Map(universes.map((row) => [row.id, row.Name]));
    const itemByID = new Map(items.map((row) => [row.ItemID, row]));

    const salesByKey = new Map<string, ItemFacts['sales']>();
    for (const sale of sales) {
        push(salesByKey, keyOf(sale.ItemType, sale.RiotItemID), {
            SaleStartAt: sale.SaleStartAt,
            SaleEndAt: sale.SaleEndAt,
            SalePrice: sale.SalePrice,
            NormalPrice: sale.NormalPrice,
            PercentOff: sale.PercentOff,
            Currency: sale.Currency,
            Limited: sale.Limited,
        });
    }

    // A bundle counts as an appearance for every item inside it, the same
    // way the item route queries PrimaryItemID or IncludedItems.
    const mythicByItem = new Map<string, ItemFacts['mythic']>();
    for (const offer of mythic) {
        const offerFacts = {
            SaleStartAt: offer.SaleStartAt,
            SaleEndAt: offer.SaleEndAt,
            Price: offer.Price,
            Section: offer.Section,
            IsBundle: offer.IsBundle,
        };
        const ids = new Set([offer.PrimaryItemID, ...(offer.IncludedItems ?? [])]);
        for (const id of ids) push(mythicByItem, id, offerFacts);
    }

    const sanctumByKey = new Map<string, ItemFacts['sanctum']>();
    for (const banner of sanctum) {
        push(sanctumByKey, keyOf(banner.ItemType, banner.RiotItemID), {
            SaleStartAt: banner.SaleStartAt,
            SaleEndAt: banner.SaleEndAt,
            Rarity: banner.Rarity,
        });
    }

    const pageable = items.filter((item) => item.RiotItemID !== null);
    const chromasBySkin = new Map<string, CatalogItemRow[]>();
    const skinsByChampion = new Map<number, CatalogItemRow[]>();
    const skinsBySkinline = new Map<number, CatalogItemRow[]>();
    for (const item of pageable) {
        if (
            item.ItemType === 2 &&
            item.ParentItemID &&
            item.ParentItemID !== item.ItemID
        ) {
            push(chromasBySkin, item.ParentItemID, item);
        }
        if (item.ItemType === 1 && item.ChampionID !== null) {
            push(skinsByChampion, item.ChampionID, item);
        }
        if (item.ItemType === 1 && item.SkinlineID !== null) {
            push(skinsBySkinline, item.SkinlineID, item);
        }
    }
    const byName = (a: CatalogItemRow, b: CatalogItemRow) =>
        a.Name.localeCompare(b.Name);
    const byNewest = (a: CatalogItemRow, b: CatalogItemRow) =>
        (b.RiotItemID ?? 0) - (a.RiotItemID ?? 0);
    for (const list of chromasBySkin.values()) list.sort(byName);
    for (const list of skinsByChampion.values()) list.sort(byNewest);
    for (const list of skinsBySkinline.values()) list.sort(byNewest);

    return pageable.map((item) => {
        const parent =
            item.ParentItemID && item.ParentItemID !== item.ItemID
                ? (itemByID.get(item.ParentItemID) ?? null)
                : null;
        const chromaOf = item.ItemType === 1 ? item.ItemID : parent?.ItemID;
        const chromas = (chromaOf ? (chromasBySkin.get(chromaOf) ?? []) : [])
            .filter((other) => other.ItemID !== item.ItemID);
        const championSkins =
            item.ChampionID !== null && item.ItemType <= 2
                ? (skinsByChampion.get(item.ChampionID) ?? [])
                      .filter((other) => other.ItemID !== item.ItemID)
                      .slice(0, CHAMPION_SKIN_LIMIT)
                : [];
        const skinlineItems =
            item.SkinlineID !== null && item.ItemType !== 2
                ? (skinsBySkinline.get(item.SkinlineID) ?? [])
                      .filter((other) => other.ItemID !== item.ItemID)
                      .slice(0, SKINLINE_SKIN_LIMIT)
                      .filter(
                          (other) =>
                              item.ChampionID === null ||
                              other.ChampionID !== item.ChampionID,
                      )
                : [];

        const skinline =
            item.SkinlineID !== null ? skinlineByID.get(item.SkinlineID) : null;
        const champion =
            item.ChampionID !== null
                ? (championByID.get(item.ChampionID) ?? null)
                : null;
        const itemKey = keyOf(item.ItemType, item.RiotItemID as number);

        const facts: ItemFacts = {
            item: {
                ItemID: item.ItemID,
                ItemType: item.ItemType,
                RiotItemID: item.RiotItemID as number,
                Name: item.Name,
                ImageURL: item.ImageURL,
            },
            champion: champion ? { id: champion.id, Name: champion.Name } : null,
            skinline:
                skinline && skinline.Name != null
                    ? { id: skinline.id, Name: skinline.Name }
                    : null,
            universe:
                skinline?.UniverseID != null
                    ? (universeByID.get(skinline.UniverseID) ?? null)
                    : null,
            parent: parent && parent.RiotItemID !== null ? toKey(parent) : null,
            chromaCount: item.ItemType === 1 ? chromas.length : 0,
            sales: newestFirst(salesByKey.get(itemKey) ?? []),
            mythic: newestFirst(mythicByItem.get(item.ItemID) ?? []),
            sanctum: newestFirst(sanctumByKey.get(itemKey) ?? []),
        };

        const dates = [
            item.CreatedAt,
            facts.sales[0]?.SaleStartAt,
            facts.mythic[0]?.SaleStartAt,
            facts.sanctum[0]?.SaleStartAt,
        ]
            .filter((value): value is string => !!value)
            .map((value) => Date.parse(value))
            .filter((value) => Number.isFinite(value) && value <= Date.now());
        const lastmod = new Date(dates.length ? Math.max(...dates) : Date.now())
            .toISOString()
            .slice(0, 10);

        return {
            facts,
            chromas: chromas.map(toKey),
            championSkins: championSkins.map(toKey),
            skinlineItems: skinlineItems.map(toKey),
            lastmod,
        };
    });
}
