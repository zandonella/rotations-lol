import type { CatalogFilters } from '@/lib/types';

export const ALL_ITEM_TYPES = [1, 2, 3, 4, 5, 6];

export const DEFAULT_FILTERS: CatalogFilters = {
    championIDs: [],
    skinlineIDs: [],
    itemTypeIDs: ALL_ITEM_TYPES,
    search: '',
};

function parseIds(value: string | null): number[] {
    if (!value) return [];
    return value
        .split(',')
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0);
}

// Catalog filters live in the URL so searches can be shared and the back
// button restores them. Defaults are left out to keep URLs short.
export function filtersFromParams(params: URLSearchParams): CatalogFilters {
    const types = parseIds(params.get('type')).filter((id) =>
        ALL_ITEM_TYPES.includes(id),
    );
    return {
        search: params.get('q')?.trim() ?? '',
        championIDs: parseIds(params.get('champion')),
        skinlineIDs: parseIds(params.get('skinline')),
        itemTypeIDs: types.length > 0 ? types : ALL_ITEM_TYPES,
    };
}

export function filtersToParams(
    filters: CatalogFilters,
    page: number,
): URLSearchParams {
    const params = new URLSearchParams();
    if (filters.search) params.set('q', filters.search);
    if (filters.championIDs.length > 0) {
        params.set('champion', filters.championIDs.join(','));
    }
    if (filters.skinlineIDs.length > 0) {
        params.set('skinline', filters.skinlineIDs.join(','));
    }
    const allTypes =
        filters.itemTypeIDs.length === ALL_ITEM_TYPES.length &&
        ALL_ITEM_TYPES.every((id) => filters.itemTypeIDs.includes(id));
    if (!allTypes && filters.itemTypeIDs.length > 0) {
        params.set('type', filters.itemTypeIDs.join(','));
    }
    if (page > 1) params.set('page', String(page));
    return params;
}

export function hasActiveFilters(filters: CatalogFilters) {
    return filtersToParams(filters, 1).toString() !== '';
}
