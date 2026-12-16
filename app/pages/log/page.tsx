'use client';

import { useEffect, useState, Suspense } from "react";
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

function LogPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const workoutId = searchParams.get('workoutId');

    const [workoutName, setWorkoutName] = useState("Workout");
    const [exercises, setExercises] = useState<LogExercise[]>([]);
    const [seconds, setSeconds] = useState(0);
    const [loading, setLoading] = useState(true);

    // Beim Laden: gespeicherte Session wiederherstellen oder neu laden
    useEffect(() => {
        const saved = localStorage.getItem(SESSION_KEY);
        if (saved) {
            const session: SavedSession = JSON.parse(saved);
            // Wenn workoutId in URL passt oder keine URL-param → Session fortsetzen
            if (!workoutId || session.workoutId === workoutId) {
                setWorkoutName(session.workoutName);
                setExercises(session.exercises);
                setSeconds(session.seconds);
                setLoading(false);
                return;
            }
        }

        if (!workoutId) { setLoading(false); return; }

        fetch('/api/workouts')
            .then(r => r.json())
            .then((workouts: { id: number; name: string }[]) => {
                const w = workouts.find(w => w.id === parseInt(workoutId));
                if (w) setWorkoutName(w.name);
            });

        Promise.all([
            fetch(`/api/workouts/${workoutId}`).then(r => r.json()),
            fetch('/api/exercises').then(r => r.json()),
        ]).then(([rows, allExercises]: [{ exerciseId: string; sets: number; reps: number; weight: number | null }[], { id: string; name: string; caloriesPerMinute?: number }[]]) => {
            const exs = rows.map(row => ({
                exerciseId: row.exerciseId,
                name: allExercises.find(e => e.id === row.exerciseId)?.name ?? row.exerciseId,
                sets: Array.from({ length: row.sets }, () => ({ done: false })),
                reps: row.reps,
                weight: row.weight,
                caloriesPerMinute: allExercises.find(e => e.id === row.exerciseId)?.caloriesPerMinute,
            }));
            setExercises(exs);
            setLoading(false);
        });
    }, [workoutId]);

    // Timer
    useEffect(() => {
        if (loading || exercises.length === 0) return;
        const interval = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(interval);
    }, [loading, exercises.length]);

    // Session in localStorage persistieren
    useEffect(() => {
        if (loading || exercises.length === 0 || !workoutId) return;
        const session: SavedSession = { workoutId, workoutName, exercises, seconds };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }, [exercises, seconds, workoutId, workoutName, loading]);

    function toggleSet(exerciseId: string, setIndex: number) {
        setExercises(prev => prev.map(ex =>
            ex.exerciseId === exerciseId
                ? { ...ex, sets: ex.sets.map((s, i) => i === setIndex ? { done: !s.done } : s) }
                : ex
        ));
    }

    async function finishWorkout() {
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

    // Aktive Session ohne URL-param (zurück zur Log-Seite navigiert)
    const savedSession = typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEY) : null;
    const hasActiveSession = !workoutId && savedSession;

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">
                    {!workoutId && !hasActiveSession ? (
                        <>
                            <h1 className="page-title">Log</h1>
                            <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                                No workout started. Go to Workouts and click Start.
                            </p>
                        </>
                    ) : (
                    <>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h1 className="page-title mb-0">{workoutName}</h1>
                            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                                {doneSets} / {totalSets} sets done
                            </p>
                        </div>
                        <span className="text-3xl font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {formatTime(seconds)}
                        </span>
                    </div>

                    <div className="flex gap-6 items-start">
                        {/* Übungsliste — links */}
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

                        <div className="flex flex-col gap-4 w-56 shrink-0 sticky top-6">
                            <div className="rounded-xl border p-4 flex flex-col items-center gap-3"
                                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                <p className="text-xs self-start" style={{ color: "var(--color-text-muted)" }}>Fortschritt</p>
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
                                <p className="text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>~Kalorien</p>
                                <p className="text-2xl font-semibold" style={{ color: "var(--color-text-primary)" }}>{estimatedCal}</p>
                                <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>kcal verbraucht</p>
                                <p className="text-xs mt-2" style={{ color: "var(--color-text-faint)" }}>{totalCalPerMin} kcal/min</p>
                            </div>
                        </div>
                    </div>
                    </>
                    )}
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