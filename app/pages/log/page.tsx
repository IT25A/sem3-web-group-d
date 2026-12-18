'use client';

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";

type SetState = { done: boolean };

type LogExercise = {
    exerciseId: string;
    name: string;
    sets: SetState[];
    reps: number;
    weight: number | null;
    caloriesPerMinute?: number;
};

type SavedSession = {
    workoutId: string;
    workoutName: string;
    exercises: LogExercise[];
    seconds: number;
};

const SESSION_KEY = 'replog_active_session';

function formatTime(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
}

function loadSession(workoutId: string | null): { workoutName: string; exercises: LogExercise[]; seconds: number } | null {
    try {
        const saved = localStorage.getItem(SESSION_KEY);
        if (!saved) return null;
        const session: SavedSession = JSON.parse(saved);
        if (!workoutId || session.workoutId === workoutId) return session;
    } catch { /* ignore */ }
    return null;
}

type WorkoutState = {
    workoutName: string;
    exercises: LogExercise[];
    seconds: number;
    loading: boolean;
};

function LogPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const workoutId = searchParams.get('workoutId');

    const [state, setState] = useState<WorkoutState>({
        workoutName: "Workout",
        exercises: [],
        seconds: 0,
        loading: false,
    });
    const { workoutName, exercises, seconds, loading } = state;
    const finished = useRef(false);
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const restored = loadSession(workoutId);
        if (restored) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setState({ workoutName: restored.workoutName, exercises: restored.exercises, seconds: restored.seconds, loading: false });
            return;
        }

        if (!workoutId) return;

        fetch('/api/workouts')
            .then(r => r.json())
            .then((workouts: { id: number; name: string }[]) => {
                const w = workouts.find(w => w.id === parseInt(workoutId));
                if (w) setState(s => ({ ...s, workoutName: w.name }));
            });

        Promise.all([
            fetch(`/api/workouts/${workoutId}`).then(r => r.json()),
            fetch('/api/exercises').then(r => r.json()),
        ]).then(([rows, allExercises]: [{ exerciseId: string; sets: number; reps: number; weight: number | null }[], { id: string; name: string; caloriesPerMinute?: number }[]]) => {
            setState(s => ({
                ...s,
                exercises: rows.map(row => ({
                    exerciseId: row.exerciseId,
                    name: allExercises.find(e => e.id === row.exerciseId)?.name ?? row.exerciseId,
                    sets: Array.from({ length: row.sets }, () => ({ done: false })),
                    reps: row.reps,
                    weight: row.weight,
                    caloriesPerMinute: allExercises.find(e => e.id === row.exerciseId)?.caloriesPerMinute,
                })),
                loading: false,
            }));
        });
    }, [workoutId]);

    useEffect(() => {
        if (loading || exercises.length === 0) return;
        const interval = setInterval(() => {
            if (finished.current) { clearInterval(interval); return; }
            setState(s => ({ ...s, seconds: s.seconds + 1 }));
        }, 1000);
        return () => clearInterval(interval);
    }, [loading, exercises.length]);

    useEffect(() => {
        if (finished.current || loading || exercises.length === 0 || !workoutId) return;
        const session: SavedSession = { workoutId, workoutName, exercises, seconds };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }, [exercises, seconds, workoutId, workoutName, loading]);

    /** Schaltet einen einzelnen Set einer Übung zwischen erledigt und offen um. */
    function toggleSet(exerciseId: string, setIndex: number) {
        setState(s => ({
            ...s,
            exercises: s.exercises.map(ex =>
                ex.exerciseId === exerciseId
                    ? { ...ex, sets: ex.sets.map((set, i) => i === setIndex ? { done: !set.done } : set) }
                    : ex
            ),
        }));
    }

    /** Speichert das abgeschlossene Workout als Log-Eintrag, löscht die Session und navigiert zurück. */
    async function finishWorkout() {
        finished.current = true;
        await fetch('/api/workout-logs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                workoutId: workoutId ? parseInt(workoutId) : null,
                workoutName,
                exercises: exercises.map(ex => ({
                    name: ex.name,
                    sets: ex.sets.length,
                    reps: ex.reps,
                    weight: ex.weight,
                })),
            }),
        });
        localStorage.removeItem(SESSION_KEY);
        router.push('/pages/workouts');
    }

    const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
    const doneSets = exercises.reduce((sum, ex) => sum + ex.sets.filter(s => s.done).length, 0);
    const progressPercent = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
    const totalCalPerMin = exercises.reduce((sum, ex) => sum + (ex.caloriesPerMinute ?? 0), 0);
    const estimatedCal = Math.round(totalCalPerMin * (seconds / 60));

    if (loading) {
        return (
            <div className="page">
                <Sidebar />
                <main className="page-content">
                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>Loading…</p>
                </main>
            </div>
        );
    }

    if (!workoutId && exercises.length === 0) {
        return (
            <div className="page">
                <Sidebar />
                <main className="page-content">
                    <h1 className="page-title">Active Workout</h1>
                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                        No workout running. Go to Workouts and click Start.
                    </p>
                </main>
            </div>
        );
    }

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">
                    <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
                        <div>
                            <button onClick={() => router.push('/pages/workouts')}
                                className="btn btn-secondary btn-sm mb-2">
                                ← Workouts
                            </button>
                            <h1 className="page-title mb-0">{workoutName}</h1>
                            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                                {doneSets} / {totalSets} sets done
                            </p>
                        </div>
                        <span className="text-3xl font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {formatTime(seconds)}
                        </span>
                    </div>

                    <div className="flex flex-col-reverse lg:flex-row gap-6 items-start">
                        <div className="flex flex-col gap-4 flex-1">
                            {exercises.map(ex => (
                                <div key={ex.exerciseId} className={`goal-card rounded-xl border p-4 ${ex.sets.every(s => s.done) ? "opacity-60" : ""}`}>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>{ex.name}</span>
                                        <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                                            {ex.reps} reps {ex.weight ? `· ${ex.weight} kg` : ""}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                        {ex.sets.map((set, i) => (
                                            <button key={i} onClick={() => toggleSet(ex.exerciseId, i)}
                                                className={`btn btn-sm ${set.done ? "btn-primary" : "btn-secondary"}`}>
                                                Set {i + 1}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            <button onClick={finishWorkout} className="btn btn-primary mt-4">
                                Finish Workout
                            </button>
                        </div>

                        <div className="flex flex-row lg:flex-col gap-4 w-full lg:w-56 shrink-0 lg:sticky lg:top-6">
                            <div className="rounded-xl border p-4 flex flex-col items-center gap-3"
                                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                <p className="text-xs self-start" style={{ color: "var(--color-text-muted)" }}>Progress</p>
                                <div className="relative flex items-center justify-center">
                                    <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90">
                                        <circle cx="40" cy="40" r="32" fill="none" strokeWidth="8"
                                            stroke="var(--color-border)" />
                                        <circle cx="40" cy="40" r="32" fill="none" strokeWidth="8"
                                            stroke="var(--color-brand)"
                                            strokeLinecap="round"
                                            strokeDasharray={`${2 * Math.PI * 32}`}
                                            strokeDashoffset={`${2 * Math.PI * 32 * (1 - progressPercent / 100)}`}
                                            style={{ transition: "stroke-dashoffset 0.4s ease" }} />
                                    </svg>
                                    <p className="absolute text-base font-bold" style={{ color: "var(--color-text-primary)" }}>
                                        {progressPercent}%
                                    </p>
                                </div>
                                <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>
                                    {doneSets} / {totalSets} Sets
                                </p>
                            </div>

                            <div className="rounded-xl border p-4"
                                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                <p className="text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>~Calories</p>
                                <p className="text-2xl font-semibold" style={{ color: "var(--color-text-primary)" }}>{estimatedCal}</p>
                                <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>kcal burned</p>
                                <p className="text-xs mt-2" style={{ color: "var(--color-text-faint)" }}>{totalCalPerMin} kcal/min</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function LogWorkoutPage() {
    return (
        <Suspense>
            <LogPage />
        </Suspense>
    );
}