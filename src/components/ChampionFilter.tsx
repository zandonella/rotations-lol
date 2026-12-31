import {
    MultiSelect,
    MultiSelectContent,
    MultiSelectGroup,
    MultiSelectItem,
    MultiSelectTrigger,
    MultiSelectValue,
} from '@/components/ui/multi-select';
import { loadFilters } from '@/lib/catalogApi';
import type { ChampionRecord } from '@/lib/types';
import { useEffect, useState } from 'react';

interface ChampionFilterProps {
    selectedChampions: number[];
    setSelectedChampions: (champIDs: number[]) => void;
}

export default function ChampionFilter({
    selectedChampions,
    setSelectedChampions,
}: ChampionFilterProps) {
    const [champs, setChamps] = useState<ChampionRecord[]>([]);
    useEffect(() => {
        let active = true;
        loadFilters()
            .then((data) => {
                if (active) setChamps(data.Champion);
            })
            .catch(() => console.error('Could not load catalog filters.'));
        return () => {
            active = false;
        };
    }, []);

    return (
        <MultiSelect
            values={selectedChampions.map(String)}
            onValuesChange={(values) =>
                setSelectedChampions(values.map(Number))
            }
        >
            <MultiSelectTrigger className="min-h-10 w-full flex-1 shrink rounded-lg">
                <MultiSelectValue
                    placeholder="Select champions..."
                    overflowBehavior="cutoff"
                />
            </MultiSelectTrigger>
            <MultiSelectContent>
                <MultiSelectGroup>
                    {champs.map((champ) => (
                        <MultiSelectItem
                            key={champ.Slug}
                            value={champ.id.toString()}
                            badgeLabel={champ.Name}
                            className="cursor-pointer"
                        >
                            {/* Dropdown content */}
                            <div className="flex items-center gap-2">
                                <img
                                    src={champ.ImageURL}
                                    alt={champ.Name}
                                    className="h-12 w-12 rounded object-cover"
                                />
                                <p className="text-">{champ.Name}</p>
                            </div>
                        </MultiSelectItem>
                    ))}
                </MultiSelectGroup>
            </MultiSelectContent>
        </MultiSelect>
    );
}
