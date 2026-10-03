import { LuTimer } from 'react-icons/lu';
import { calculateTimeUntilEnd, cn, hasEnded } from '@/lib/utils';

type SectionHeaderProps = {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    count?: number;
    action?: React.ReactNode;
    as?: 'h2' | 'h3';
    className?: string;
};

export function SectionHeader({
    title,
    subtitle,
    count,
    action,
    as: Heading = 'h2',
    className,
}: SectionHeaderProps) {
    return (
        <div
            className={cn(
                'flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
                className,
            )}
        >
            <div className="min-w-0">
                <Heading className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-[28px]">
                    {title}
                    {count !== undefined && (
                        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums">
                            {count}
                        </span>
                    )}
                </Heading>
                {subtitle && (
                    <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm leading-6">
                        {subtitle}
                    </p>
                )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

// Pill showing how long a rotation has left. Pass `now` from useNow().
export function CountdownChip({
    endsAt,
    now,
    label = 'Ends in',
    className,
}: {
    endsAt: string;
    now: number;
    label?: string;
    className?: string;
}) {
    const ended = hasEnded(endsAt, now);
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap tabular-nums',
                ended
                    ? 'border-border bg-muted text-muted-foreground'
                    : 'border-primary/30 bg-primary/10 text-highlight',
                className,
            )}
            title={new Date(endsAt).toLocaleString()}
        >
            <LuTimer className="size-3.5" aria-hidden />
            {ended ? (
                calculateTimeUntilEnd(endsAt, now)
            ) : (
                <>
                    <span className="text-muted-foreground font-medium">
                        {label}
                    </span>
                    {calculateTimeUntilEnd(endsAt, now)}
                </>
            )}
        </span>
    );
}

export function LiveDot({ className }: { className?: string }) {
    return (
        <span className={cn('relative flex size-2', className)} aria-hidden>
            <span className="bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden" />
            <span className="bg-success relative inline-flex size-2 rounded-full" />
        </span>
    );
}

export function LiveBadge({ children }: { children: React.ReactNode }) {
    return (
        <span className="border-success/30 bg-success/10 text-success inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold">
            <LiveDot />
            {children}
        </span>
    );
}

export function EmptyState({
    icon,
    title,
    children,
    className,
}: {
    icon?: React.ReactNode;
    title: string;
    children?: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'border-border bg-card/50 flex w-full flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center',
                className,
            )}
        >
            {icon && (
                <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
                    {icon}
                </div>
            )}
            <h3 className="text-lg font-semibold">{title}</h3>
            {children && (
                <div className="text-muted-foreground flex max-w-md flex-col items-center gap-4 text-sm leading-6">
                    {children}
                </div>
            )}
        </div>
    );
}

export function ErrorNotice({
    message,
    onRetry,
}: {
    message: string;
    onRetry?: () => void;
}) {
    return (
        <div className="border-destructive/40 bg-destructive/10 flex w-full flex-col items-center gap-3 rounded-xl border p-4 text-center text-sm sm:flex-row sm:justify-between sm:text-left">
            <p>{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="border-border bg-background hover:bg-accent shrink-0 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold"
                >
                    Try again
                </button>
            )}
        </div>
    );
}
