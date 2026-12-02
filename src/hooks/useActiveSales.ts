import { useCallback, useEffect, useState } from 'react';
import supabase from '@/lib/supabase';
import { useMythicStatus } from '@/lib/mythicStatus';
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
    catalog: CatalogSaleRecord[];
    mythic: MythicSaleRecord[];
};

// Loads every live skin sale and Mythic Shop offer once, so pages that show
// catalog items (wishlist, leaderboard) can flag the ones on sale right now.
// Mythic offers are skipped while Mythic Shop tracking is paused for review.
export function useActiveSales() {
    const { canShowOffers } = useMythicStatus();
    const [sales, setSales] = useState<ActiveSales>({
        catalog: [],
        mythic: [],
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function fetchSales() {
            const [catalogRes, mythicRes] = await Promise.all([
                supabase.from('CatalogSale').select('*').eq('IsActive', true),
                canShowOffers
                    ? supabase.from('MythicSale').select('*').eq('IsActive', true)
                    : Promise.resolve({ data: [], error: null }),
            ]);
            if (!active) return;
            setSales({
                catalog: (catalogRes.data as CatalogSaleRecord[]) ?? [],
                mythic: (mythicRes.data as MythicSaleRecord[]) ?? [],
            });
            setLoading(false);
        }
        fetchSales();
        return () => {
            active = false;
        };
    }, [canShowOffers]);

    const findSale = useCallback(
        (item: CatalogItemRecord): ActiveSale | undefined => {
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

            const mythicSale = (canShowOffers ? sales.mythic : []).find(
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
        [sales, canShowOffers],
    );

    return { findSale, loading };
}
