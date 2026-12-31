import type {
    CatalogItemRecord,
    CatalogSaleWithItemRecord,
    MythicSaleWithItemRecord,
    SanctumSaleWithItemRecord,
    YourShopSaleRecord,
} from './types';

const base = 'https://api.rotations.lol/v1/rotations';

type Item = {
    itemId: string;
    riotItemId: number;
    type: { id: number };
    name: string;
    imageUrl: string | null;
    skinline: { name: string | null; universe: { id: number } | null } | null;
};

type WindowDates = { startsAt: string; endsAt: string };
type Price = { amount: number; currency: string };
type Sale = WindowDates & {
    saleId: string;
    item: Item;
    salePrice: Price;
    regularPrice: Price;
    limited: boolean;
    percentOff: number;
};
type Mythic = WindowDates & {
    offerId: string;
    primaryItem: Item;
    price: Price;
    isBundle: boolean;
    bundleType: string | null;
    includedContentIds: string[];
};
type Banner = WindowDates & {
    bannerId: string;
    item: Item;
    rarity: SanctumSaleWithItemRecord['Rarity'];
    chasePityThreshold: number;
    bannerImageUrl: string | null;
};

async function read<T>(path: string): Promise<T> {
    const response = await fetch(base + path, {
        credentials: 'omit',
        signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('Shop API returned ' + response.status);
    return response.json();
}

function catalogItem(item: Item): CatalogItemRecord {
    return {
        ItemID: item.itemId,
        ItemType: item.type.id,
        RiotItemID: item.riotItemId,
        Name: item.name,
        ImageURL: item.imageUrl ?? '',
        Skinline: item.skinline && {
            Name: item.skinline.name ?? '',
            UniverseID: item.skinline.universe?.id ?? 0,
        },
    };
}

function activeDates(offer: WindowDates) {
    return {
        SaleStartAt: offer.startsAt,
        SaleEndAt: offer.endsAt,
        IsActive: true,
    };
}

export async function readSales(path: string) {
    const page = await read<{ catalogSales: Sale[]; total: number }>(
        '/sales' + path,
    );
    const data = page.catalogSales.map(
        (sale): CatalogSaleWithItemRecord => ({
            ...activeDates(sale),
            SaleID: sale.saleId,
            RiotItemID: sale.item.riotItemId,
            ItemType: sale.item.type.id,
            SalePrice: sale.salePrice.amount,
            NormalPrice: sale.regularPrice.amount,
            Currency: sale.salePrice.currency,
            PercentOff: sale.percentOff,
            Limited: sale.limited,
            CatalogItem: catalogItem(sale.item),
        }),
    );
    return { data, total: page.total };
}

export async function readFeatured() {
    const page = await read<{ mythicShop: Mythic[] }>(
        '/mythic-sales?section=FEATURED&pageSize=200',
    );
    return page.mythicShop.map(
        (offer): MythicSaleWithItemRecord => ({
            ...activeDates(offer),
            OfferID: offer.offerId,
            PrimaryItemID: offer.primaryItem.itemId,
            CatalogItem: catalogItem(offer.primaryItem),
            Price: offer.price.amount,
            Currency: offer.price.currency,
            IsBundle: offer.isBundle,
            BundleType: offer.bundleType,
            IncludedItems: offer.includedContentIds,
            Section: 'FEATURED',
            StoreType: null,
        }),
    );
}

export async function readSanctum() {
    const page = await read<{ sanctum: Banner[] }>('/sanctum?pageSize=200');
    return page.sanctum.map(
        (banner): SanctumSaleWithItemRecord => ({
            ...activeDates(banner),
            SaleID: banner.bannerId,
            RiotItemID: banner.item.riotItemId,
            ItemType: banner.item.type.id,
            CatalogItem: catalogItem(banner.item),
            Rarity: banner.rarity,
            BannerImageURL: banner.bannerImageUrl,
            ChasePityThreshold: banner.chasePityThreshold,
        }),
    );
}

export async function readYourShop(): Promise<YourShopSaleRecord | null> {
    type Shop = WindowDates & { shopName: string };
    const { yourShop } = await read<{
        yourShop: { currentWindow: Shop | null; recentWindows: Shop[] };
    }>('/your-shop');
    const latest = yourShop.currentWindow ?? yourShop.recentWindows[0];
    if (!latest) return null;
    return {
        ShopName: latest.shopName,
        SaleStartAt: latest.startsAt,
        SaleEndAt: latest.endsAt,
        HubEnabled: !!yourShop.currentWindow,
        IsActive: !!yourShop.currentWindow,
    };
}
