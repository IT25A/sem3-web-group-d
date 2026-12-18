"use client";

import React, { useState, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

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
            <label htmlFor={id} className="login-field-label">
                {label}
            </label>
            <input
                id={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                autoComplete={autoComplete}
                className={`input${error ? " login-field-input-error" : ""}`}
            />
            {error && (
                <p className="login-field-error">{error}</p>
            )}
        </div>
    );
}

function Divider({ label }: { label: string }) {
    return (
        <div className="flex items-center gap-3 my-1">
            <div className="login-divider-line" />
            <span className="login-divider-label">{label}</span>
            <div className="login-divider-line" />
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

    async function handleSubmit(e: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0]) {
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
        <div className="login-page">
            <div className="mb-8 flex flex-col items-center gap-1">
                <Image
                    src="/logo.png"
                    alt="logo"
                    width={75}
                    height={75}
                />
                <span className="login-header-title">RepLog</span>
                <span className="login-header-subtitle">Log your fitness journey</span>
            </div>

            <div ref={cardRef} className="login-card">
                {/* Tab bar */}
                <div className="login-tabs">
                    {(["signin", "signup"] as Tab[]).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => switchTab(t)}
                            className={`login-tab${tab === t ? " login-tab-active" : ""}`}
                        >
                            {t === "signin" ? "Sign In" : "Sign Up"}
                        </button>
                    ))}
                    <span className={`login-tab-indicator${tab === "signup" ? " login-tab-indicator-signup" : ""}`} />
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate className="p-6 flex flex-col gap-4">
                    {/* Sign-in fields */}
                    <div className={`login-form-panel${tab === "signin" ? " login-form-panel-active" : ""}`} inert={tab !== "signin" || undefined}>
                        <div className="flex flex-col gap-4 overflow-hidden">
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
                        </div>
                    </div>

                    {/* Sign-up fields */}
                    <div className={`login-form-panel${tab === "signup" ? " login-form-panel-active" : ""}`} inert={tab !== "signup" || undefined}>
                        <div className="flex flex-col gap-4 overflow-hidden">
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
                        </div>
                    </div>

                    {serverError && (
                        <p role="alert" className="login-server-error">
                            {serverError}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn btn-primary mt-1 w-full"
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