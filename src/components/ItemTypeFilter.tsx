import {
    MultiSelect,
    MultiSelectContent,
    MultiSelectGroup,
    MultiSelectItem,
    MultiSelectTrigger,
    MultiSelectValue,
} from '@/components/ui/multi-select';
import { useEffect, useState } from 'react';
import { loadFilters } from '@/lib/catalogApi';
import type { ItemTypeRecord } from '@/lib/types.ts';

interface ItemTypeFilterProps {
    setItemTypes: (types: number[]) => void;
    itemTypes: number[];
}

export default function ItemTypeFilter({
    setItemTypes,
    itemTypes,
}: ItemTypeFilterProps) {
    const [types, setTypes] = useState<ItemTypeRecord[]>([]);

    useEffect(() => {
        let active = true;
        loadFilters()
            .then((data) => {
                if (active) setTypes(data.ItemType);
            })
            .catch(() => console.error('Could not load catalog filters.'));
        return () => {
            active = false;
        };
    }, []);

    return (
        <MultiSelect
            values={itemTypes.map(String)}
            onValuesChange={(values) => setItemTypes(values.map(Number))}
        >
            <MultiSelectTrigger className="min-h-10 w-full flex-1 shrink rounded-lg">
                <MultiSelectValue
                    placeholder="Select item types..."
                    overflowBehavior="cutoff"
                />
            </MultiSelectTrigger>
            <MultiSelectContent>
                <MultiSelectGroup>
                    {types.map((type) => (
                        <MultiSelectItem
                            key={type.id}
                            value={type.id.toString()}
                            className="cursor-pointer"
                        >
                            {type.Type}
                        </MultiSelectItem>
                    ))}
                </MultiSelectGroup>
            </MultiSelectContent>
        </MultiSelect>
    );
}
