'use client';

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "../../../components/Sidebar";

type Muscle = {
    group: string;
    anatomical: string[];
};

type Exercise = {
    id: string;
    name: string;
    bodyPart: string;
    target: string;
    equipment: string;
    difficulty: string;
    category: string;
    mechanic?: string;
    force?: string;
    caloriesPerMinute?: number;
    recommendedSets?: string;
    recommendedReps?: string;
    description?: string;
    primaryMuscles?: Muscle[];
    secondaryMuscles?: Muscle[];
    instructions?: string[];
    tips?: string[];
};

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
    beginner:     { bg: "var(--color-surface-sunken)", text: "#16a34a" },
    intermediate: { bg: "var(--color-surface-sunken)", text: "#ca8a04" },
    advanced:     { bg: "var(--color-surface-sunken)", text: "#dc2626" },
};

function ExerciseDetailPage() {
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();
    const [exercise, setExercise] = useState<Exercise | null>(null);
    const [isFav, setIsFav] = useState(false);

    useEffect(() => {
        Promise.all([
            fetch('/api/exercises').then(r => r.json()),
            fetch('/api/favorites').then(r => r.json()),
        ]).then(([all, favIds]: [Exercise[], string[]]) => {
            const ex = all.find(e => e.id === id);
            setExercise(ex ?? null);
            setIsFav(favIds.includes(id));
        });
    }, [id]);

    async function toggleFav() {
        await fetch('/api/favorites', {
            method: isFav ? 'DELETE' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ exerciseId: id }),
        });
        setIsFav(f => !f);
    }

    if (!exercise) {
        return (
            <div className="page">
                <Sidebar />
                <main className="page-content">
                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>Laden...</p>
                </main>
            </div>
        );
    }

    const diffColor = DIFFICULTY_COLORS[exercise.difficulty] ?? { bg: "var(--color-surface-sunken)", text: "var(--color-text-muted)" };
    const allPrimary = exercise.primaryMuscles ?? [];
    const allSecondary = exercise.secondaryMuscles ?? [];

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-4xl">

                    {/* Header */}
                    <div className="flex items-start justify-between gap-4 mb-6">
                        <div>
                            <button onClick={() => router.back()}
                                className="text-xs mb-2 flex items-center gap-1"
                                style={{ color: "var(--color-text-muted)" }}>
                                ← Zurück
                            </button>
                            <h1 className="page-title mb-1">{exercise.name}</h1>
                            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                                {exercise.bodyPart} · {exercise.target} · {exercise.equipment}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 mt-6">
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium capitalize"
                                style={{ background: diffColor.bg, color: diffColor.text }}>
                                {exercise.difficulty}
                            </span>
                            <button onClick={toggleFav} className="btn btn-secondary btn-sm">
                                {isFav ? '★ Favorit' : '☆ Favorit'}
                            </button>
                        </div>
                    </div>

                    <div className="flex gap-6 items-start">
                        {/* Linke Spalte — Anleitung */}
                        <div className="flex-1 flex flex-col gap-4">

                            {exercise.description && (
                                <div className="rounded-xl border p-4"
                                    style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                    <p className="text-xs font-semibold uppercase tracking-widest mb-2"
                                        style={{ color: "var(--color-text-muted)" }}>Beschreibung</p>
                                    <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                                        {exercise.description}
                                    </p>
                                </div>
                            )}

                            {exercise.instructions && exercise.instructions.length > 0 && (
                                <div className="rounded-xl border p-4"
                                    style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                    <p className="text-xs font-semibold uppercase tracking-widest mb-3"
                                        style={{ color: "var(--color-text-muted)" }}>Ausführung</p>
                                    <ol className="flex flex-col gap-3">
                                        {exercise.instructions.map((step, i) => (
                                            <li key={i} className="flex gap-3">
                                                <span className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
                                                    style={{ background: "var(--color-brand-muted)", color: "var(--color-brand-text)" }}>
                                                    {i + 1}
                                                </span>
                                                <span className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                                                    {step}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            {exercise.tips && exercise.tips.length > 0 && (
                                <div className="rounded-xl border p-4"
                                    style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                    <p className="text-xs font-semibold uppercase tracking-widest mb-3"
                                        style={{ color: "var(--color-text-muted)" }}>Tipps</p>
                                    <ul className="flex flex-col gap-2">
                                        {exercise.tips.map((tip, i) => (
                                            <li key={i} className="flex gap-2 text-sm leading-relaxed"
                                                style={{ color: "var(--color-text-secondary)" }}>
                                                <span style={{ color: "var(--color-text-muted)" }}>•</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Rechte Spalte — Analyse */}
                        <div className="w-56 shrink-0 sticky top-6 flex flex-col gap-4">

                            {/* Stats */}
                            <div className="rounded-xl border p-4 flex flex-col gap-3"
                                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                <p className="text-xs font-semibold uppercase tracking-widest"
                                    style={{ color: "var(--color-text-muted)" }}>Statistiken</p>

                                {exercise.caloriesPerMinute !== undefined && (
                                    <div>
                                        <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Kalorien</p>
                                        <p className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>
                                            {exercise.caloriesPerMinute} <span className="text-xs font-normal">kcal/min</span>
                                        </p>
                                    </div>
                                )}

                                {exercise.recommendedSets && (
                                    <div>
                                        <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Empfohlene Sets</p>
                                        <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>
                                            {exercise.recommendedSets}
                                        </p>
                                    </div>
                                )}

                                {exercise.recommendedReps && (
                                    <div>
                                        <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Empfohlene Reps</p>
                                        <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>
                                            {exercise.recommendedReps}
                                        </p>
                                    </div>
                                )}

                                {exercise.mechanic && (
                                    <div>
                                        <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Mechanik</p>
                                        <p className="text-sm font-medium capitalize" style={{ color: "var(--color-text-primary)" }}>
                                            {exercise.mechanic}
                                        </p>
                                    </div>
                                )}

                                {exercise.force && (
                                    <div>
                                        <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Kraft</p>
                                        <p className="text-sm font-medium capitalize" style={{ color: "var(--color-text-primary)" }}>
                                            {exercise.force}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Primäre Muskeln */}
                            {allPrimary.length > 0 && (
                                <div className="rounded-xl border p-4"
                                    style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                    <p className="text-xs font-semibold uppercase tracking-widest mb-2"
                                        style={{ color: "var(--color-text-muted)" }}>Primäre Muskeln</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {allPrimary.map(m => (
                                            <span key={m.group} className="text-xs px-2 py-0.5 rounded-full border"
                                                style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border)" }}>
                                                {m.group}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Sekundäre Muskeln */}
                            {allSecondary.length > 0 && (
                                <div className="rounded-xl border p-4"
                                    style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                    <p className="text-xs font-semibold uppercase tracking-widest mb-2"
                                        style={{ color: "var(--color-text-muted)" }}>Sekundäre Muskeln</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {allSecondary.map(m => (
                                            <span key={m.group} className="text-xs px-2 py-0.5 rounded-full border"
                                                style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border)" }}>
                                                {m.group}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function ExerciseDetailPageWrapper() {
    return (
        <Suspense>
            <ExerciseDetailPage />
        </Suspense>
    );
}