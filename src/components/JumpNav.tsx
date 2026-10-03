import { cn } from '@/lib/utils';

export type JumpNavItem = {
    id: string;
    label: string;
    count?: number;
    meta?: string;
};

// Sticky row of section links under the header. Scrolls sideways on phones.
export default function JumpNav({
    items,
    label,
    className,
}: {
    items: JumpNavItem[];
    label: string;
    className?: string;
}) {
    if (items.length < 2) return null;

    return (
        <nav
            aria-label={label}
            className={cn(
                'bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-16 z-30 -mx-4 border-b px-4 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-6',
                className,
            )}
        >
            <ul className="no-scrollbar flex gap-2 overflow-x-auto">
                {items.map((item) => (
                    <li key={item.id} className="shrink-0">
                        <a
                            href={`#${item.id}`}
                            className="border-border bg-card hover:border-primary/50 hover:bg-accent flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                            {item.label}
                            {item.count !== undefined && (
                                <span className="text-muted-foreground text-xs tabular-nums">
                                    {item.count}
                                </span>
                            )}
                            {item.meta && (
                                <span className="text-highlight text-xs font-medium tabular-nums">
                                    {item.meta}
                                </span>
                            )}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
