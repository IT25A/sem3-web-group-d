"use client";

import { useState, useId, useRef } from "react";
import { useRouter } from "next/navigation";

type Tab = "signin" | "signup";

type SignInFields = {
    email: string;
    password: string;
};

type SignUpFields = {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    age: string;
    weight: string;
    height: string;
};

type FieldErrors = Partial<Record<string, string>>;

function FieldRow({
    label,
    id,
    type = "text",
    value,
    onChange,
    placeholder,
    error,
    autoComplete,
}: {
    label: string;
    id: string;
    type?: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    error?: string;
    autoComplete?: string;
}) {
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {label}
            </label>
            <input
                id={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                autoComplete={autoComplete}
                className={`rounded-lg border px-4 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white dark:scheme-dark placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
                    error
                        ? "border-red-400 dark:border-red-500"
                        : "border-gray-200 dark:border-gray-700"
                }`}
            />
            {error && (
                <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
            )}
        </div>
    );
}

function Divider({ label }: { label: string }) {
    return (
        <div className="flex items-center gap-3 my-1">
            <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
            <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest">{label}</span>
            <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
        </div>
    );
}

export default function LoginPage() {
    const router = useRouter();
    const uid = useId();
    const cardRef = useRef<HTMLDivElement>(null);

    const [tab, setTab] = useState<Tab>("signin");
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const [signin, setSignin] = useState<SignInFields>({ email: "", password: "" });
    const [signup, setSignup] = useState<SignUpFields>({
        name: "", email: "", password: "", confirmPassword: "",
        age: "", weight: "", height: "",
    });
    const [errors, setErrors] = useState<FieldErrors>({});

    function switchTab(next: Tab) {
        setTab(next);
        setErrors({});
        setServerError(null);
        cardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function validateSignIn(): FieldErrors {
        const e: FieldErrors = {};
        if (!signin.email.trim()) e.email = "Email is required.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signin.email)) e.email = "Enter a valid email.";
        if (!signin.password) e.password = "Password is required.";
        return e;
    }

    function validateSignUp(): FieldErrors {
        const e: FieldErrors = {};
        if (!signup.name.trim()) e.name = "Name is required.";
        if (!signup.email.trim()) e.email = "Email is required.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signup.email)) e.email = "Enter a valid email.";
        if (!signup.password) e.password = "Password is required.";
        else if (signup.password.length < 8) e.password = "Password must be at least 8 characters.";
        if (signup.confirmPassword !== signup.password) e.confirmPassword = "Passwords don't match.";
        if (signup.age && (isNaN(Number(signup.age)) || Number(signup.age) < 1 || Number(signup.age) > 120))
            e.age = "Enter a valid age (1–120).";
        if (signup.weight && (isNaN(Number(signup.weight)) || Number(signup.weight) <= 0))
            e.weight = "Enter a valid weight.";
        if (signup.height && (isNaN(Number(signup.height)) || Number(signup.height) <= 0))
            e.height = "Enter a valid height.";
        return e;
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setServerError(null);

        const fieldErrors = tab === "signin" ? validateSignIn() : validateSignUp();
        if (Object.keys(fieldErrors).length > 0) {
            setErrors(fieldErrors);
            return;
        }
        setErrors({});
        setSubmitting(true);

        try {
            if (tab === "signup") {
                const res = await fetch("/api/users", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: signup.name.trim(),
                        email: signup.email.trim(),
                        password: signup.password,
                        age: signup.age ? Number(signup.age) : undefined,
                        weight: signup.weight ? Number(signup.weight) : undefined,
                        height: signup.height ? Number(signup.height) : undefined,
                    }),
                });
                if (!res.ok) {
                    const data = await res.json();
                    if (res.status === 409) setServerError("An account with that email already exists.");
                    else setServerError(data.error ?? "Something went wrong. Please try again.");
                    return;
                }
                await fetch("/api/auth/session", { method: "POST" });
            } else {
                const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: signin.email.trim(), password: signin.password }),
                });
                if (!res.ok) {
                    const data = await res.json();
                    setServerError(data.error ?? "Something went wrong. Please try again.");
                    return;
                }
            }
            router.push("/");
        } catch {
            setServerError("Network error. Check your connection and try again.");
        } finally {
            setSubmitting(false);
        }
    }

    const id = (suffix: string) => `${uid}-${suffix}`;

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 dark:bg-gray-900 px-4 py-12">
            <div className="mb-8 flex flex-col items-center gap-1">
                <span className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">RepLog</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Log your fitness journey</span>
            </div>

            <div
                ref={cardRef}
                className="w-full max-w-md rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm overflow-hidden"
                style={{ boxShadow: "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.06)" }}
            >
                {/* Tab bar */}
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    {(["signin", "signup"] as Tab[]).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => switchTab(t)}
                            className={`flex-1 py-3 text-sm font-medium transition-colors cursor-pointer ${
                                tab === t
                                    ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 -mb-px bg-white dark:bg-gray-800"
                                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 bg-zinc-50 dark:bg-gray-900/40"
                            }`}
                        >
                            {t === "signin" ? "Sign In" : "Sign Up"}
                        </button>
                    ))}
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate className="p-6 flex flex-col gap-4">
                    {tab === "signin" ? (
                        <>
                            <FieldRow
                                label="Email"
                                id={id("si-email")}
                                type="email"
                                value={signin.email}
                                onChange={(v) => setSignin((s) => ({ ...s, email: v }))}
                                placeholder="you@example.com"
                                error={errors.email}
                                autoComplete="email"
                            />
                            <FieldRow
                                label="Password"
                                id={id("si-password")}
                                type="password"
                                value={signin.password}
                                onChange={(v) => setSignin((s) => ({ ...s, password: v }))}
                                placeholder="••••••••"
                                error={errors.password}
                                autoComplete="current-password"
                            />
                        </>
                    ) : (
                        <>
                            <FieldRow
                                label="Name"
                                id={id("su-name")}
                                value={signup.name}
                                onChange={(v) => setSignup((s) => ({ ...s, name: v }))}
                                placeholder="Your name"
                                error={errors.name}
                                autoComplete="name"
                            />
                            <FieldRow
                                label="Email"
                                id={id("su-email")}
                                type="email"
                                value={signup.email}
                                onChange={(v) => setSignup((s) => ({ ...s, email: v }))}
                                placeholder="you@example.com"
                                error={errors.email}
                                autoComplete="email"
                            />
                            <FieldRow
                                label="Password"
                                id={id("su-password")}
                                type="password"
                                value={signup.password}
                                onChange={(v) => setSignup((s) => ({ ...s, password: v }))}
                                placeholder="At least 8 characters"
                                error={errors.password}
                                autoComplete="new-password"
                            />
                            <FieldRow
                                label="Confirm password"
                                id={id("su-confirm")}
                                type="password"
                                value={signup.confirmPassword}
                                onChange={(v) => setSignup((s) => ({ ...s, confirmPassword: v }))}
                                placeholder="••••••••"
                                error={errors.confirmPassword}
                                autoComplete="new-password"
                            />

                            <Divider label="Physical stats (optional)" />

                            <div className="grid grid-cols-3 gap-3">
                                <FieldRow
                                    label="Age"
                                    id={id("su-age")}
                                    type="number"
                                    value={signup.age}
                                    onChange={(v) => setSignup((s) => ({ ...s, age: v }))}
                                    placeholder="25"
                                    error={errors.age}
                                />
                                <FieldRow
                                    label="Weight (kg)"
                                    id={id("su-weight")}
                                    type="number"
                                    value={signup.weight}
                                    onChange={(v) => setSignup((s) => ({ ...s, weight: v }))}
                                    placeholder="70"
                                    error={errors.weight}
                                />
                                <FieldRow
                                    label="Height (cm)"
                                    id={id("su-height")}
                                    type="number"
                                    value={signup.height}
                                    onChange={(v) => setSignup((s) => ({ ...s, height: v }))}
                                    placeholder="175"
                                    error={errors.height}
                                />
                            </div>
                        </>
                    )}

                    {serverError && (
                        <p
                            role="alert"
                            className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3"
                        >
                            {serverError}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-1 w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer"
                    >
                        {submitting
                            ? tab === "signin" ? "Signing in…" : "Creating account…"
                            : tab === "signin" ? "Sign In" : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
}