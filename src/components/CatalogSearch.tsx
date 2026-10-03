import { LuSearch, LuX } from 'react-icons/lu';
import type { CatalogFilters } from '@/lib/types';
import { ALL_ITEM_TYPES } from '@/lib/catalog';
import ItemTypeFilter from './ItemTypeFilter';
import ChampionFilter from './ChampionFilter';
import SkinlineFilter from './SkinlineFilter';
import { Button } from './ui/button';

interface CatalogSearchProps {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    setFilters: (partial: Partial<CatalogFilters>) => void;
    onReset: () => void;
    filters: CatalogFilters;
    canReset: boolean;
}

export default function CatalogSearch({
    searchQuery,
    setSearchQuery,
    setFilters,
    onReset,
    filters,
    canReset,
}: CatalogSearchProps) {
    return (
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto]">
            <label className="relative block sm:col-span-2 lg:col-span-1">
                <span className="sr-only">Search the catalog</span>
                <LuSearch
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden
                />
                <input
                    type="search"
                    placeholder="Search skins, chromas, emotes"
                    className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-lg border pr-9 pl-9 text-sm outline-none focus-visible:ring-[3px]"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                />
                {searchQuery && (
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery('')}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md"
                    >
                        <LuX className="size-4" aria-hidden />
                    </button>
                )}
            </label>
            <ItemTypeFilter
                itemTypes={filters.itemTypeIDs}
                setItemTypes={(types) =>
                    setFilters({
                        itemTypeIDs: types.length > 0 ? types : ALL_ITEM_TYPES,
                    })
                }
            />
            <ChampionFilter
                selectedChampions={filters.championIDs}
                setSelectedChampions={(championIDs) =>
                    setFilters({ championIDs })
                }
            />
            <SkinlineFilter
                selectedSkinlines={filters.skinlineIDs}
                setSelectedSkinlines={(skinlineIDs) =>
                    setFilters({ skinlineIDs })
                }
            />
            <Button
                onClick={onReset}
                disabled={!canReset}
                className="h-10 cursor-pointer sm:col-span-2 lg:col-span-1"
                variant="outline"
            >
                Reset filters
            </Button>
        </div>
    );
}
