// The build bakes each page's head tags and a plain HTML copy of its content
// into the HTML file (see scripts/generateRouteHtml.ts). This module decides
// how long those copies stay around once React is running.
//
// Google indexes the rendered page, so the static canonical, title, and
// robots tags must stay until a route has its own tags to replace them with.
// Removing them any earlier leaves a page with no canonical whenever a route
// is still loading or its data request fails.

function normalize(pathname: string) {
    return pathname.replace(/\/+$/, '') || '/';
}

// Read once at startup, before React replaces the contents of #root.
const initialPath = normalize(window.location.pathname);
const prerenderedMain =
    document.querySelector('#root .prerender main')?.innerHTML ?? null;

export function isInitialPath(pathname: string) {
    return normalize(pathname) === initialPath;
}

// The prerendered content for this path, or null when the visitor has moved
// to another page or the page was served from the neutral shell.
export function prerenderedContent(pathname: string) {
    return isInitialPath(pathname) ? prerenderedMain : null;
}

export function removeStaticHead() {
    document
        .querySelectorAll('[data-static-head]')
        .forEach((node) => node.remove());
}
