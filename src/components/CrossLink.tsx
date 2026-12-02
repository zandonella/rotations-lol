import { Link } from 'react-router';

// Card linking to a related tracker, used to keep visitors moving between pages.
export default function CrossLink({
    to,
    icon,
    title,
    body,
}: {
    to: string;
    icon: React.ReactNode;
    title: string;
    body: string;
}) {
    return (
        <Link
            to={to}
            className="group border-border bg-card hover:border-primary/40 flex items-start gap-4 rounded-2xl border p-5 transition-colors"
        >
            <span className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                {icon}
            </span>
            <span className="min-w-0">
                <span className="group-hover:text-highlight block font-semibold transition-colors">
                    {title}
                </span>
                <span className="text-muted-foreground mt-1 block text-sm leading-6">
                    {body}
                </span>
            </span>
        </Link>
    );
}
