type Umami = {
    track?: (event: string, data?: Record<string, unknown>) => void;
};

declare global {
    interface Window {
        umami?: Umami;
    }
}

export function track(event: string, data?: Record<string, unknown>) {
    window.umami?.track?.(event, data);
}
