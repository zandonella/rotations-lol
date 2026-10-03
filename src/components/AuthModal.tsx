import { useState } from 'react';
import validator from 'validator';
import { toast } from 'sonner';
import {
    LuBell,
    LuCheck,
    LuHeart,
    LuMailCheck,
    LuShieldCheck,
} from 'react-icons/lu';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/AuthContext';
import { useAuthModal } from '@/providers/AuthModalContext';
import type { ModalMode } from '@/lib/types';

const PASSWORD_RULES = {
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
};

// Turns raw Supabase auth errors into something a player can act on.
function friendlyAuthError(message: string | undefined): string {
    const text = (message ?? '').toLowerCase();
    if (text.includes('invalid login credentials')) {
        return 'That email and password do not match. Check for typos or reset your password.';
    }
    if (text.includes('email not confirmed')) {
        return 'Please confirm your email first. We can send the confirmation link again.';
    }
    if (text.includes('already registered')) {
        return 'An account with this email already exists. Try signing in instead.';
    }
    if (text.includes('rate limit') || text.includes('too many')) {
        return 'Too many attempts. Please wait a minute and try again.';
    }
    return message || 'Something went wrong. Please try again.';
}

export default function AuthModal() {
    const { open, setOpen, mode, setMode, notice } = useAuthModal();
    const { signUp, signIn, sendPasswordResetEmail, resendConfirmation } =
        useAuth();
    const [errors, setErrors] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    // Email waiting on confirmation, after sign up or a failed sign in.
    const [pendingEmail, setPendingEmail] = useState<string | null>(null);
    const [checkInbox, setCheckInbox] = useState(false);
    const [resetSent, setResetSent] = useState(false);

    function reset() {
        setErrors([]);
        setPendingEmail(null);
        setCheckInbox(false);
        setResetSent(false);
    }

    function updateMode(newMode: ModalMode) {
        setMode(newMode);
        reset();
    }

    function handleOpenChange(nextOpen: boolean) {
        setOpen(nextOpen);
        if (!nextOpen) {
            setMode('sign-up');
            reset();
        }
    }

    async function handleResend() {
        if (!pendingEmail) return;
        setLoading(true);
        const result = await resendConfirmation(pendingEmail);
        setLoading(false);
        if (result.success) {
            toast.success('Confirmation email sent. Check your inbox.');
        } else {
            toast.error(friendlyAuthError(result.error?.message));
        }
    }

    async function submitHandler(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErrors([]);

        const formData = new FormData(e.currentTarget);
        const email = String(formData.get('email') ?? '').trim();
        const password = String(formData.get('password') ?? '');
        const confirmPassword = String(formData.get('confirmPassword') ?? '');

        const errs: string[] = [];
        if (!validator.isEmail(email))
            errs.push('Enter a valid email address.');

        if (mode === 'sign-up') {
            if (!validator.isStrongPassword(password, PASSWORD_RULES)) {
                errs.push(
                    'Use at least 8 characters with an uppercase letter, a lowercase letter, a number, and a symbol.',
                );
            }
            if (!confirmPassword || password !== confirmPassword) {
                errs.push('The passwords do not match.');
            }
        }
        if (mode === 'sign-in' && !password) {
            errs.push('Enter your password.');
        }
        if (errs.length > 0) {
            setErrors(errs);
            return;
        }

        setLoading(true);
        try {
            if (mode === 'sign-up') {
                const result = await signUp(email, password);
                if (!result.success) {
                    setErrors([friendlyAuthError(result.error?.message)]);
                    return;
                }
                setPendingEmail(email);
                setCheckInbox(true);
            } else if (mode === 'sign-in') {
                const result = await signIn(email, password);
                if (!result.success) {
                    const message: string | undefined = result.error?.message;
                    if (
                        message?.toLowerCase().includes('email not confirmed')
                    ) {
                        setPendingEmail(email);
                    }
                    setErrors([friendlyAuthError(message)]);
                    return;
                }
                handleOpenChange(false);
                toast.success('Welcome back!');
            } else {
                const result = await sendPasswordResetEmail(email);
                if (!result.success) {
                    setErrors([friendlyAuthError(result.error?.message)]);
                    return;
                }
                setResetSent(true);
            }
        } catch {
            setErrors(['Something went wrong. Please try again.']);
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[440px]">
                {checkInbox && pendingEmail ? (
                    <CheckInbox
                        email={pendingEmail}
                        loading={loading}
                        onResend={handleResend}
                        onSignIn={() => updateMode('sign-in')}
                    />
                ) : (
                    <form noValidate onSubmit={submitHandler}>
                        <ModalHeader mode={mode} />

                        <div className="grid gap-4 px-6 pt-2 pb-6">
                            {notice && (
                                <p className="border-primary/30 bg-primary/10 rounded-lg border p-3 text-sm">
                                    {notice}
                                </p>
                            )}

                            {mode === 'sign-up' && <SignUpPerks />}

                            <Field label="Email" htmlFor="auth-email">
                                <Input
                                    id="auth-email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    required
                                />
                            </Field>

                            {mode !== 'forgot-password' && (
                                <Field
                                    label="Password"
                                    htmlFor="auth-password"
                                    action={
                                        mode === 'sign-in' && (
                                            <button
                                                type="button"
                                                className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium underline-offset-4 hover:underline"
                                                onClick={() =>
                                                    updateMode(
                                                        'forgot-password',
                                                    )
                                                }
                                            >
                                                Forgot password?
                                            </button>
                                        )
                                    }
                                >
                                    <Input
                                        id="auth-password"
                                        name="password"
                                        type="password"
                                        autoComplete={
                                            mode === 'sign-up'
                                                ? 'new-password'
                                                : 'current-password'
                                        }
                                        placeholder={
                                            mode === 'sign-up'
                                                ? 'Create a password'
                                                : 'Your password'
                                        }
                                        required
                                    />
                                </Field>
                            )}

                            {mode === 'sign-up' && (
                                <Field
                                    label="Confirm password"
                                    htmlFor="auth-confirm"
                                >
                                    <Input
                                        id="auth-confirm"
                                        name="confirmPassword"
                                        type="password"
                                        autoComplete="new-password"
                                        placeholder="Type it again"
                                        required
                                    />
                                </Field>
                            )}

                            {errors.length > 0 && (
                                <ul
                                    role="alert"
                                    className="border-destructive/40 bg-destructive/10 space-y-1 rounded-lg border p-3 text-sm"
                                >
                                    {errors.map((error) => (
                                        <li key={error}>{error}</li>
                                    ))}
                                </ul>
                            )}

                            {pendingEmail && mode === 'sign-in' && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="cursor-pointer"
                                    disabled={loading}
                                    onClick={handleResend}
                                >
                                    Resend confirmation email
                                </Button>
                            )}

                            {resetSent && (
                                <p className="border-success/40 bg-success/10 rounded-lg border p-3 text-sm">
                                    If an account exists for that email, a reset
                                    link is on its way. Check your inbox and
                                    spam folder.
                                </p>
                            )}

                            <Button
                                type="submit"
                                size="lg"
                                className="mt-1 w-full cursor-pointer font-semibold"
                                disabled={loading}
                            >
                                {loading
                                    ? 'Please wait...'
                                    : mode === 'sign-up'
                                      ? 'Create free account'
                                      : mode === 'sign-in'
                                        ? 'Sign in'
                                        : 'Send reset link'}
                            </Button>

                            <ModeSwitch mode={mode} onChange={updateMode} />
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function ModalHeader({ mode }: { mode: ModalMode }) {
    const copy = {
        'sign-up': {
            title: 'Create your free account',
            description:
                'Wishlist the skins you want and we will email you when they show up.',
        },
        'sign-in': {
            title: 'Welcome back',
            description: 'Sign in to manage your wishlist and alerts.',
        },
        'forgot-password': {
            title: 'Reset your password',
            description:
                'Enter your email and we will send you a link to choose a new password.',
        },
    }[mode];

    return (
        <DialogHeader className="hero-glow border-border border-b px-6 pt-6 pb-5 text-left">
            <DialogTitle className="text-xl font-bold tracking-tight">
                {copy.title}
            </DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
    );
}

function SignUpPerks() {
    const perks = [
        { icon: <LuHeart />, text: 'Wishlist up to 50 skins and cosmetics' },
        {
            icon: <LuBell />,
            text: 'One email when they hit a sale or the Mythic Shop',
        },
        {
            icon: <LuShieldCheck />,
            text: 'No Riot login needed, just an email',
        },
    ];
    return (
        <ul className="grid gap-2">
            {perks.map((perk) => (
                <li
                    key={perk.text}
                    className="text-muted-foreground flex items-center gap-2.5 text-sm [&_svg]:size-4"
                >
                    <span className="bg-primary/15 text-highlight flex size-7 shrink-0 items-center justify-center rounded-full">
                        {perk.icon}
                    </span>
                    {perk.text}
                </li>
            ))}
        </ul>
    );
}

function Field({
    label,
    htmlFor,
    action,
    children,
}: {
    label: string;
    htmlFor: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="grid gap-2">
            <div className="flex items-center justify-between">
                <Label htmlFor={htmlFor}>{label}</Label>
                {action}
            </div>
            {children}
        </div>
    );
}

function ModeSwitch({
    mode,
    onChange,
}: {
    mode: ModalMode;
    onChange: (mode: ModalMode) => void;
}) {
    const linkClass =
        'text-foreground cursor-pointer font-semibold underline-offset-4 hover:underline';
    return (
        <p className="text-muted-foreground text-center text-sm">
            {mode === 'sign-up' ? (
                <>
                    Already have an account?{' '}
                    <button
                        type="button"
                        className={linkClass}
                        onClick={() => onChange('sign-in')}
                    >
                        Sign in
                    </button>
                </>
            ) : mode === 'sign-in' ? (
                <>
                    New to Rotations.lol?{' '}
                    <button
                        type="button"
                        className={linkClass}
                        onClick={() => onChange('sign-up')}
                    >
                        Create a free account
                    </button>
                </>
            ) : (
                <>
                    Remembered it?{' '}
                    <button
                        type="button"
                        className={linkClass}
                        onClick={() => onChange('sign-in')}
                    >
                        Back to sign in
                    </button>
                </>
            )}
        </p>
    );
}

function CheckInbox({
    email,
    loading,
    onResend,
    onSignIn,
}: {
    email: string;
    loading: boolean;
    onResend: () => void;
    onSignIn: () => void;
}) {
    return (
        <div className="hero-glow flex flex-col items-center gap-4 px-6 py-10 text-center">
            <span className="bg-success/15 text-success flex size-14 items-center justify-center rounded-full">
                <LuMailCheck className="size-7" aria-hidden />
            </span>
            <DialogTitle className="text-xl font-bold tracking-tight">
                Check your inbox
            </DialogTitle>
            <DialogDescription className="max-w-sm">
                We sent a confirmation link to{' '}
                <span className="text-foreground font-semibold break-all">
                    {email}
                </span>
                . Click it to activate your account, then come back and start
                your wishlist.
            </DialogDescription>
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <LuCheck className="size-3.5" aria-hidden />
                The email can take a minute. Check your spam folder too.
            </p>
            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
                <Button
                    variant="outline"
                    className="flex-1 cursor-pointer"
                    disabled={loading}
                    onClick={onResend}
                >
                    Resend email
                </Button>
                <Button className="flex-1 cursor-pointer" onClick={onSignIn}>
                    I confirmed, sign in
                </Button>
            </div>
        </div>
    );
}
