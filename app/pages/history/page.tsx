'use client';
import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";

type WorkoutLog = {
    id: number;
    workoutName: string;
    completedAt: string;
};

type Goal = {
    id: number;
    title: string;
    completedAt: string | null;
    status: string;
};

type Entry =
    | { kind: 'workout'; id: number; name: string; completedAt: string }
    | { kind: 'goal';    id: number; name: string; completedAt: string };

export default function HistoryPage() {
    const [logs, setLogs] = useState<WorkoutLog[]>([]);
    const [goals, setGoals] = useState<Goal[]>([]);
    const [current, setCurrent] = useState<Date | null>(null);

    useEffect(() => {
        const d = new Date();
        setCurrent(new Date(d.getFullYear(), d.getMonth(), 1));
    }, []);

    useEffect(() => {
        Promise.all([
            fetch('/api/workout-logs').then(r => r.json()),
            fetch('/api/goals').then(r => r.json()),
        ]).then(([logsData, goalsData]: [WorkoutLog[], Goal[]]) => {
            setLogs(logsData);
            setGoals(goalsData.filter(g => g.status === 'completed' && g.completedAt));
        });
    }, []);

    if (!current) return null;

    const year = current.getFullYear();
    const month = current.getMonth();

    const inMonth = (iso: string) => {
        const d = new Date(iso);
        return d.getFullYear() === year && d.getMonth() === month;
    };

    const entries: Entry[] = [
        ...logs.filter(l => inMonth(l.completedAt)).map(l => ({
            kind: 'workout' as const,
            id: l.id,
            name: l.workoutName,
            completedAt: l.completedAt,
        })),
        ...goals.filter(g => inMonth(g.completedAt!)).map(g => ({
            kind: 'goal' as const,
            id: g.id,
            name: g.title,
            completedAt: g.completedAt!,
        })),
    ].sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    const monthName = current.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-2xl">
                    <h1 className="page-title">History</h1>

                    <div className="flex items-center justify-between mb-6">
                        <button className="btn btn-secondary btn-sm"
                            onClick={() => setCurrent(new Date(year, month - 1, 1))}>
                            ←
                        </button>
                        <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {monthName}
                        </span>
                        <button className="btn btn-secondary btn-sm"
                            onClick={() => setCurrent(new Date(year, month + 1, 1))}>
                            →
                        </button>
                    </div>

                    {entries.length === 0 ? (
                        <div className="flex items-center justify-center rounded-2xl border border-dashed py-16"
                            style={{ borderColor: "var(--color-border)" }}>
                            <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>Nothing logged this month.</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {entries.map(entry => (
                                <div key={`${entry.kind}-${entry.id}`}
                                    className="rounded-2xl border px-5 py-4 flex items-center justify-between gap-4"
                                    style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}>
                                    <span className="text-sm font-medium truncate" style={{ color: "var(--color-text-primary)" }}>
                                            {entry.name}
                                        </span>
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                                              style={entry.kind === 'workout'
                                                  ? { background: "var(--color-brand-muted)", color: "var(--color-brand-text)" }
                                                  : { background: "color-mix(in srgb, #16a34a 15%, transparent)", color: "#16a34a" }}>
                                            {entry.kind === 'workout' ? 'Workout' : 'Goal'}
                                        </span>
                                        <span className="text-xs shrink-0" style={{ color: "var(--color-text-muted)" }}>
                                        {new Date(entry.completedAt).toLocaleDateString("en-US", { day: "numeric", month: "short" })}
                                    </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}