import {
    MultiSelect,
    MultiSelectContent,
    MultiSelectGroup,
    MultiSelectItem,
    MultiSelectTrigger,
    MultiSelectValue,
} from '@/components/ui/multi-select';
import { loadFilters } from '@/lib/catalogApi';
import type { SkinlineRecord } from '@/lib/types';
import { useEffect, useState } from 'react';

interface SkinlineFilterProps {
    selectedSkinlines: number[];
    setSelectedSkinlines: (skinlineIDs: number[]) => void;
}

export default function SkinlineFilter({
    selectedSkinlines,
    setSelectedSkinlines,
}: SkinlineFilterProps) {
    const [skinlines, setSkinlines] = useState<SkinlineRecord[]>([]);
    useEffect(() => {
        let active = true;
        loadFilters()
            .then((data) => {
                if (active) setSkinlines(data.Skinline);
            })
            .catch(() => console.error('Could not load catalog filters.'));
        return () => {
            active = false;
        };
    }, []);

    return (
        <MultiSelect
            values={selectedSkinlines.map(String)}
            onValuesChange={(values) =>
                setSelectedSkinlines(values.map(Number))
            }
        >
            <MultiSelectTrigger className="min-h-10 w-full flex-1 shrink rounded-lg">
                <MultiSelectValue
                    placeholder="Select skinlines..."
                    overflowBehavior="cutoff"
                />
            </MultiSelectTrigger>
            <MultiSelectContent>
                <MultiSelectGroup>
                    {skinlines.map((skinline) => (
                        <MultiSelectItem
                            key={skinline.id}
                            value={skinline.id.toString()}
                            className="cursor-pointer"
                        >
                            {skinline.Name}
                        </MultiSelectItem>
                    ))}
                </MultiSelectGroup>
            </MultiSelectContent>
        </MultiSelect>
    );
}
