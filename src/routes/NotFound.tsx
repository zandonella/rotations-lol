import { Link } from 'react-router';
import { LuArrowRight } from 'react-icons/lu';
import { PRIMARY_NAV, TOOLS_NAV } from '@/lib/site';
import { Button } from '@/components/ui/button';

const SUGGESTIONS = [...PRIMARY_NAV.slice(0, 3), ...TOOLS_NAV.slice(0, 3)];

export default function NotFound() {
    return (
        <div className="flex flex-col items-center py-16 text-center sm:py-24">
            <title>Page not found | Rotations.lol</title>
            <meta name="robots" content="noindex, follow" />

            <p className="from-primary to-mythic bg-gradient-to-r bg-clip-text text-7xl font-extrabold tracking-tight text-transparent sm:text-8xl">
                404
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight">
                This page is not in the rotation
            </h1>
            <p className="text-muted-foreground mt-3 max-w-lg leading-7">
                The page you are looking for does not exist. It may have moved,
                or the link may have a typo. These pages are a good place to
                start.
            </p>

            <ul className="mt-10 grid w-full max-w-3xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
                {SUGGESTIONS.map((link) => (
                    <li key={link.to}>
                        <Link
                            to={link.to}
                            className="group border-border bg-card hover:border-primary/40 flex items-center justify-between rounded-xl border px-4 py-3 font-semibold transition-colors"
                        >
                            {link.label}
                            <LuArrowRight className="text-muted-foreground size-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    </li>
                ))}
            </ul>

            <Button asChild size="lg" className="mt-10">
                <Link to="/">Back to the home page</Link>
            </Button>
        </div>
    );
}
