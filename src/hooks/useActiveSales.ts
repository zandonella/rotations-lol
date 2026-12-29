import { useCallback, useEffect, useState } from 'react';
import supabase from '@/lib/supabase';
import type {
    CatalogItemRecord,
    CatalogSaleRecord,
    MythicSaleRecord,
} from '@/lib/types';
import type { ItemCardSale } from '@/components/itemCard';

export type ActiveSale = ItemCardSale & {
    source: 'sale' | 'mythic';
};

type ActiveSales = {
    catalog: Pick<
        CatalogSaleRecord,
        | 'ItemType'
        | 'RiotItemID'
        | 'SaleEndAt'
        | 'SalePrice'
        | 'NormalPrice'
        | 'Currency'
        | 'PercentOff'
    >[];
    mythic: Pick<
        MythicSaleRecord,
        'PrimaryItemID' | 'IncludedItems' | 'SaleEndAt' | 'Price' | 'Currency'
    >[];
};

type SaleItem = Pick<CatalogItemRecord, 'ItemID' | 'ItemType' | 'RiotItemID'>;

// Keep the two UUID filters in a Mythic query short enough for a GET URL.
const BATCH_SIZE = 50;

async function fetchSaleMatches(
    items: SaleItem[],
    signal: AbortSignal,
): Promise<ActiveSales> {
    const ids = items.map((item) => item.ItemID);
    const riotIdsByType = new Map<number, Set<number>>();
    for (const { ItemType, RiotItemID } of items) {
        const riotIds = riotIdsByType.get(ItemType) ?? new Set<number>();
        riotIds.add(RiotItemID);
        riotIdsByType.set(ItemType, riotIds);
    }
    const catalogFilter = Array.from(
        riotIdsByType,
        ([type, riotIds]) =>
            `and(ItemType.eq.${type},RiotItemID.in.(${[...riotIds].join(',')}))`,
    ).join(',');
    const endAfter = new Date().toISOString();
    const [catalog, mythic] = await Promise.all([
        supabase
            .from('CatalogSale')
            .select(
                'ItemType,RiotItemID,SaleEndAt,SalePrice,NormalPrice,Currency,PercentOff',
            )
            .eq('IsActive', true)
            .gt('SaleEndAt', endAfter)
            .or(catalogFilter)
            .abortSignal(signal),
        supabase
            .from('MythicSale')
            .select('PrimaryItemID,IncludedItems,SaleEndAt,Price,Currency')
            .eq('IsActive', true)
            .gt('SaleEndAt', endAfter)
            .or(
                `PrimaryItemID.in.(${ids.join(',')}),IncludedItems.ov.{${ids.join(',')}}`,
            )
            .abortSignal(signal),
    ]);
    return { catalog: catalog.data ?? [], mythic: mythic.data ?? [] };
}

export function useActiveSales(items: readonly SaleItem[]) {
    const [result, setResult] = useState<{
        items: readonly SaleItem[];
        sales: ActiveSales;
    } | null>(null);

    useEffect(() => {
        if (items.length === 0) return;
        const controller = new AbortController();
        async function fetchSales() {
            const uniqueItems = [
                ...new Map(items.map((item) => [item.ItemID, item])).values(),
            ];
            const batches: Promise<ActiveSales>[] = [];
            for (
                let offset = 0;
                offset < uniqueItems.length;
                offset += BATCH_SIZE
            ) {
                batches.push(
                    fetchSaleMatches(
                        uniqueItems.slice(offset, offset + BATCH_SIZE),
                        controller.signal,
                    ),
                );
            }
            const matches = await Promise.all(batches);
            if (controller.signal.aborted) return;
            setResult({
                items,
                sales: {
                    catalog: matches.flatMap((match) => match.catalog),
                    mythic: matches.flatMap((match) => match.mythic),
                },
            });
        }
        fetchSales();
        return () => controller.abort();
    }, [items]);

    const sales = result?.items === items ? result.sales : null;

    const findSale = useCallback(
        (item: SaleItem): ActiveSale | undefined => {
            if (!sales) return undefined;
            // Rows stay active until the next ingestion run, so skip any
            // offer whose end time has already passed.
            const now = Date.now();
            const live = (sale: { SaleEndAt: string }) =>
                Date.parse(sale.SaleEndAt) > now;

            const catalogSale = sales.catalog.find(
                (sale) =>
                    live(sale) &&
                    sale.RiotItemID === item.RiotItemID &&
                    sale.ItemType === item.ItemType,
            );
            if (catalogSale) {
                return {
                    source: 'sale',
                    endsAt: catalogSale.SaleEndAt,
                    price: catalogSale.SalePrice,
                    normalPrice: catalogSale.NormalPrice,
                    currency: catalogSale.Currency,
                    percentOff: catalogSale.PercentOff,
                };
            }

            const mythicSale = sales.mythic.find(
                (sale) =>
                    live(sale) &&
                    (sale.PrimaryItemID === item.ItemID ||
                        sale.IncludedItems?.includes(item.ItemID)),
            );
            if (mythicSale) {
                return {
                    source: 'mythic',
                    endsAt: mythicSale.SaleEndAt,
                    price: mythicSale.Price,
                    currency: mythicSale.Currency,
                };
            }
            return undefined;
        },
        [sales],
    );

    return { findSale, loading: items.length > 0 && sales === null };
}
