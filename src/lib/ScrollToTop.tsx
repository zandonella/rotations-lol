import { useEffect } from 'react';
import { useLocation } from 'react-router';

// Scrolls to the top on page changes, or to the matching element when the
// URL has a hash (for example /mythic#daily).
export default function ScrollToTop() {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (hash) {
            const target = document.getElementById(
                decodeURIComponent(hash.slice(1)),
            );
            if (target) {
                target.scrollIntoView();
                return;
            }
        }
        window.scrollTo(0, 0);
    }, [pathname, hash]);

    return null;
}
