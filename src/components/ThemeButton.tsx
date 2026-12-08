import { LuSun, LuMoon } from 'react-icons/lu';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

// Labeled switch used on the settings page.
export default function ThemeButton() {
    const [theme, setTheme] = useTheme();

    return (
        <div className="flex items-center gap-3">
            <LuSun className="text-primary dark:text-muted-foreground size-4" />
            <Switch
                checked={theme === 'dark'}
                onCheckedChange={(dark) => setTheme(dark ? 'dark' : 'light')}
                aria-label="Toggle dark mode"
            />
            <LuMoon className="text-muted-foreground dark:text-chart-5 size-4" />
        </div>
    );
}

// Compact icon button used in the header and mobile menu.
export function ThemeToggle({ className }: { className?: string }) {
    const [theme, setTheme] = useTheme();
    const next = theme === 'dark' ? 'light' : 'dark';

    return (
        <button
            type="button"
            onClick={() => setTheme(next)}
            aria-label={`Switch to ${next} mode`}
            title={`Switch to ${next} mode`}
            className={cn(
                'text-foreground/70 hover:text-foreground hover:bg-accent focus-visible:ring-ring/50 inline-flex size-9 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-[3px]',
                className,
            )}
        >
            {theme === 'dark' ? (
                <LuSun className="size-[18px]" aria-hidden />
            ) : (
                <LuMoon className="size-[18px]" aria-hidden />
            )}
        </button>
    );
}
