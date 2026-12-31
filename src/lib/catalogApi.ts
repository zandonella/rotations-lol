import type {
    CatalogItemRecord,
    ChampionRecord,
    ItemTypeRecord,
    SkinlineRecord,
} from './types';

export async function catalogRead<T>(
    path: string,
    params: Record<string, string> = {},
    signal?: AbortSignal,
): Promise<T> {
    const timeout = AbortSignal.timeout(15000);
    const response = await fetch(
        'https://api.rotations.lol/v1/catalog/' +
            path +
            '?' +
            new URLSearchParams(params),
        {
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        },
    );
    if (!response.ok) throw Error('Catalog request failed');
    return response.json();
}
type Filters = {
    Champion: ChampionRecord[];
    ItemType: ItemTypeRecord[];
    Skinline: SkinlineRecord[];
};
let pending: Promise<Filters> | undefined;
export function loadFilters() {
    return (pending ??= catalogRead<Filters>('filters').finally(() => {
        pending = undefined;
    }));
}
export async function itemsById(ids: string[]) {
    const batches: Promise<CatalogItemRecord[]>[] = [];
    for (let i = 0; i < ids.length; i += 50)
        batches.push(
            catalogRead<CatalogItemRecord[]>('items', {
                ids: ids.slice(i, i + 50).join(','),
            }),
        );
    return (await Promise.all(batches)).flat();
}
