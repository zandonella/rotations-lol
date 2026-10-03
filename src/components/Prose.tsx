import { cn } from '@/lib/utils';

// Long form text styling for the About and legal pages.
export default function Prose({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'text-muted-foreground max-w-3xl text-[15px] leading-7',
                '[&_h2]:text-foreground [&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:scroll-mt-24 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2:first-child]:mt-0',
                '[&_h3]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:font-semibold',
                '[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5',
                '[&_a]:text-highlight [&_a]:font-medium [&_a]:underline-offset-4 [&_a:hover]:underline',
                '[&_strong]:text-foreground [&_strong]:font-semibold',
                className,
            )}
        >
            {children}
        </div>
    );
}
