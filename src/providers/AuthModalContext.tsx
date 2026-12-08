import type { ModalMode } from '@/lib/types';
import { createContext, useContext, useEffect, useState } from 'react';

interface AuthModalContextType {
    open: boolean;
    mode: ModalMode;
    // Informational message shown at the top of the modal.
    notice: string | null;
    openModal: (mode?: ModalMode, notice?: string) => void;
    closeModal: () => void;
    setOpen: (open: boolean) => void;
    setMode: (mode: ModalMode) => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(
    undefined,
);

interface AuthModalProviderProps {
    children: React.ReactNode;
}

// Supabase sends people back with "#error=...&error_code=otp_expired" when a
// confirmation or reset link is stale. Turn that into a helpful message
// instead of leaving the raw error in the address bar.
function readAuthErrorFromHash(): string | null {
    const hash = window.location.hash;
    if (!hash.includes('error')) return null;

    const params = new URLSearchParams(hash.slice(1));
    const code = params.get('error_code');
    if (!code && !params.get('error')) return null;

    if (code === 'otp_expired') {
        return 'That email link has expired or was already used. Sign in below, or use "Forgot password" to get a fresh link.';
    }
    return 'That email link could not be used. Please sign in or request a new link.';
}

export function AuthModalProvider({ children }: AuthModalProviderProps) {
    // Read once on first render so a stale email link opens sign in
    // straight away.
    const [initialNotice] = useState(readAuthErrorFromHash);
    const [open, setOpen] = useState(initialNotice !== null);
    const [mode, setMode] = useState<ModalMode>(
        initialNotice ? 'sign-in' : 'sign-up',
    );
    const [notice, setNotice] = useState<string | null>(initialNotice);

    // Drop the raw error from the address bar once it has been read.
    useEffect(() => {
        if (initialNotice) {
            window.history.replaceState(
                null,
                '',
                window.location.pathname + window.location.search,
            );
        }
    }, [initialNotice]);

    function openModal(newMode?: ModalMode, newNotice?: string) {
        if (newMode) {
            setMode(newMode);
        }
        setNotice(newNotice ?? null);
        setOpen(true);
    }

    function closeModal() {
        setOpen(false);
    }

    function handleSetOpen(next: boolean) {
        setOpen(next);
        if (!next) setNotice(null);
    }

    return (
        <AuthModalContext.Provider
            value={{
                open,
                mode,
                notice,
                openModal,
                closeModal,
                setOpen: handleSetOpen,
                setMode,
            }}
        >
            {children}
        </AuthModalContext.Provider>
    );
}

export function useAuthModal() {
    const ctx = useContext(AuthModalContext);
    if (!ctx)
        throw new Error('useAuthModal must be used within AuthModalProvider');
    return ctx;
}
