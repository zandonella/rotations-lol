import { Link } from 'react-router';
import { LuChevronRight } from 'react-icons/lu';
import { PAGES, type PageContent } from '@/content/pages';
import { cn } from '@/lib/utils';

type PageHeaderProps = {
    page: PageContent;
    // Small label above the title, for example a live status.
    eyebrow?: React.ReactNode;
    // Overrides page.intro when the description needs markup.
    description?: React.ReactNode;
    // Right side content on wide screens, such as countdown stats.
    aside?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
};

export default function PageHeader({
    page,
    eyebrow,
    description,
    aside,
    children,
    className,
}: PageHeaderProps) {
    return (
        <header
            className={cn(
                'border-border/70 relative w-full border-b pt-4 pb-8 sm:pt-6 sm:pb-10',
                className,
            )}
        >
            <Breadcrumbs page={page} />
            <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                <div className="max-w-3xl">
                    {eyebrow && <div className="mb-3">{eyebrow}</div>}
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                        {page.h1}
                    </h1>
                    <p className="text-muted-foreground mt-4 max-w-2xl text-base leading-7 sm:text-[17px]">
                        {description ?? page.intro}
                    </p>
                    {children}
                </div>
                {aside && <div className="min-w-0">{aside}</div>}
            </div>
        </header>
    );
}

export function Breadcrumbs({ page }: { page: PageContent }) {
    if (page.path === '/') return null;

    const parent = Object.values(PAGES).find(
        (candidate) =>
            candidate.path !== '/' &&
            candidate.path !== page.path &&
            page.path.startsWith(`${candidate.path}/`),
    );
    const trail = [PAGES.home, ...(parent ? [parent] : [])];

    return (
        <nav aria-label="Breadcrumb">
            <ol className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs font-medium">
                {trail.map((crumb) => (
                    <li key={crumb.path} className="flex items-center gap-1">
                        <Link
                            to={crumb.path}
                            className="hover:text-foreground transition-colors"
                        >
                            {crumb.name}
                        </Link>
                        <LuChevronRight className="size-3" aria-hidden />
                    </li>
                ))}
                <li aria-current="page" className="text-foreground/80">
                    {page.name}
                </li>
            </ol>
        </nav>
    );
}
