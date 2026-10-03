import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export default function Logo({
    className,
    onClick,
}: {
    className?: string;
    onClick?: () => void;
}) {
    return (
        <Link
            to="/"
            onClick={onClick}
            aria-label="Rotations.lol home"
            className={cn(
                'group focus-visible:ring-ring/50 flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-[3px]',
                className,
            )}
        >
            <img
                src="/favicon/favicon.svg"
                alt=""
                width={32}
                height={32}
                className="size-8 rounded-lg shadow-sm ring-1 ring-white/10 transition-transform duration-300 group-hover:-rotate-6"
            />
            <span className="text-lg font-extrabold tracking-tight">
                Rotations<span className="text-highlight">.lol</span>
            </span>
        </Link>
    );
}
