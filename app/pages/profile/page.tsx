"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { EditIcon, TrashIcon, UserIcon } from "../../components/icons";

type User = {
    id: number;
    name: string;
    email: string;
    age: number | null;
    weight: number | null;
    height: number | null;
    avatarUrl: string | null;
    createdAt: string;
};

type EditingField = "name" | "email" | "age" | "weight" | "height" | "avatarUrl" | null;

function formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function ProfilePage() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [editingField, setEditingField] = useState<EditingField>(null);
    const [fieldValue, setFieldValue] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetch("/api/users/me")
            .then((r) => {
                if (r.status === 401) router.push("/login");
                return r.json();
            })
            .then((data) => data.id && setUser(data));
    }, [router]);

    function startEdit(field: EditingField) {
        if (!user || !field) return;
        setEditingField(field);
        const val = user[field];
        setFieldValue(val != null ? String(val) : "");
        setError("");
    }

    function cancelEdit() {
        setEditingField(null);
        setFieldValue("");
        setError("");
    }

    async function saveField() {
        if (!user || !editingField || saving) return;
        setSaving(true);
        setError("");

        const numericFields = ["age", "weight", "height"];
        let parsed: string | number | null = fieldValue.trim() === "" ? null : fieldValue.trim();
        if (numericFields.includes(editingField) && parsed !== null) {
            const n = parseFloat(parsed as string);
            if (isNaN(n) || n < 0) {
                setError("Enter a valid positive number.");
                setSaving(false);
                return;
            }
            parsed = n;
        }

        const res = await fetch("/api/users/me", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [editingField]: parsed }),
        });

        if (res.ok) {
            const updated = await res.json();
            setUser(updated);
            setEditingField(null);
            setFieldValue("");
        } else {
            setError("Failed to save. Try again.");
        }
        setSaving(false);
    }

    async function deleteAccount() {
        setDeleting(true);
        const res = await fetch("/api/users/me", { method: "DELETE" });
        if (res.ok) {
            setDeleting(false);
            setConfirmDelete(false);
            router.push("/login");
        } else {
            setDeleting(false);
            setConfirmDelete(false);
        }
    }

    if (!user) {
        return (
            <div className="page">
                <Sidebar />
                <main className="page-content">
                    <p className="page-subtitle">Loading…</p>
                </main>
            </div>
        );
    }

    const identityFields: { key: EditingField; label: string; type: string; display: string }[] = [
        { key: "name",      label: "Name",       type: "text",  display: user.name },
        { key: "email",     label: "Email",      type: "email", display: user.email },
        { key: "avatarUrl", label: "Avatar URL", type: "url",   display: user.avatarUrl ?? "—" },
    ];

    const statsFields: { key: EditingField; label: string; type: string; display: string }[] = [
        { key: "age",    label: "Age",    type: "number", display: user.age    != null ? `${user.age} yrs`    : "—" },
        { key: "weight", label: "Weight", type: "number", display: user.weight != null ? `${user.weight} kg`  : "—" },
        { key: "height", label: "Height", type: "number", display: user.height != null ? `${user.height} cm`  : "—" },
    ];

    function renderField(field: typeof identityFields[0], isLast: boolean) {
        return (
            <div
                key={field.key}
                className={`profile-field-divider ${!isLast ? "border-b" : ""}`}
            >
                <div className="flex flex-col flex-1 min-w-0">
                    <span className="profile-field-label">{field.label}</span>
                    {editingField === field.key ? (
                        <div className="flex flex-col gap-2 mt-1">
                            <input
                                type={field.type}
                                value={fieldValue}
                                onChange={(e) => setFieldValue(e.target.value)}
                                className="input"
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") void saveField();
                                    if (e.key === "Escape") cancelEdit();
                                }}
                                min={field.type === "number" ? 0 : undefined}
                                step={field.type === "number" ? "any" : undefined}
                            />
                            {error && <span className="profile-field-error">{error}</span>}
                            <div className="flex gap-2">
                                <button onClick={saveField} disabled={saving} className="btn btn-primary btn-sm">
                                    {saving ? "Saving…" : "Save"}
                                </button>
                                <button onClick={cancelEdit} className="btn btn-secondary btn-sm">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <span className={`profile-field-value${field.key === "avatarUrl" ? " truncate" : ""}`}>{field.display}</span>
                    )}
                </div>
                {editingField !== field.key && (
                    <button
                        onClick={() => startEdit(field.key)}
                        className="btn btn-icon btn-sm shrink-0"
                        aria-label={`Edit ${field.label}`}
                    >
                        <EditIcon className="icon" />
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">
                    <div className="flex flex-col gap-1 mb-8">
                        <h1 className="page-title mb-0">Profile</h1>
                        <p className="page-subtitle mb-0">
                            Member since {formatDate(user.createdAt)}
                        </p>
                    </div>

                    <div className="flex flex-col gap-4 mb-4">
                        {/* Identity card — avatar + name/email */}
                        <p className="profile-section-title">
                            General
                        </p>
                        <div className="profile-card flex flex-row items-stretch">
                            <div className="profile-avatar-col">
                                <div className="profile-avatar-circle overflow-hidden">
                                    {user.avatarUrl
                                        ? <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                        : <UserIcon className="profile-avatar-icon" />
                                    }
                                </div>
                            </div>
                            <div className="flex flex-col flex-1 min-w-0">
                                {identityFields.map((f, i) =>
                                    renderField(f, i === identityFields.length - 1)
                                )}
                            </div>
                        </div>

                        {/* Stats card — age / weight / height */}
                        <p className="profile-section-title">
                            Physical Stats
                        </p>
                        <div className="profile-card">
                            {statsFields.map((f, i) =>
                                renderField(f, i === statsFields.length - 1)
                            )}
                        </div>
                    </div>

                    <div className="profile-danger-section">
                        <div className="flex flex-col gap-1 mb-4">
                            <p className="profile-section-title">
                                Danger zone
                            </p>
                            <p className="profile-danger-description">
                                Permanently delete your account and all your data.
                            </p>
                        </div>

                        {!confirmDelete ? (
                            <button
                                onClick={() => setConfirmDelete(true)}
                                className="btn btn-secondary btn-sm profile-delete-btn"
                            >
                                <TrashIcon className="icon" />
                                Delete account
                            </button>
                        ) : (
                            <div className="profile-confirm-box">
                                <p className="profile-confirm-title">
                                    Are you sure? This cannot be undone.
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={deleteAccount}
                                        disabled={deleting}
                                        className="btn btn-sm btn-destructive-fill"
                                    >
                                        {deleting ? "Deleting…" : "Yes, delete my account"}
                                    </button>
                                    <button
                                        onClick={() => setConfirmDelete(false)}
                                        className="btn btn-secondary btn-sm"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}