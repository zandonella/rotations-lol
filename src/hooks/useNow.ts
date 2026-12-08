import { useEffect, useState } from 'react';

// Returns the current time and re-renders on an interval so countdowns stay
// live. Ticks are aligned to the start of the next interval boundary so every
// countdown on the page updates together.
export function useNow(intervalMs = 60_000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;

        function schedule() {
            const delay = intervalMs - (Date.now() % intervalMs) + 50;
            timer = setTimeout(() => {
                setNow(Date.now());
                schedule();
            }, delay);
        }

        schedule();
        return () => clearTimeout(timer);
    }, [intervalMs]);

    return now;
}
