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
    category: string;
    status: string;
    completedAt: string | null;
};

export default function HistoryPage() {
    const [logs, setLogs] = useState<WorkoutLog[]>([]);
    const [goals, setGoals] = useState<Goal[]>([]);
    const [current, setCurrent] = useState<Date | null>(null);

    useEffect(() => {
        const d = new Date();
        setCurrent(new Date(d.getFullYear(), d.getMonth(), 1));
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
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const logsByDate: Record<string, WorkoutLog[]> = {};
    logs.forEach(log => {
        const key = log.completedAt.slice(0, 10);
        if (!logsByDate[key]) logsByDate[key] = [];
        logsByDate[key].push(log);
    });

    const goalsByDate: Record<string, Goal[]> = {};
    goals.forEach(goal => {
        const key = goal.completedAt!.slice(0, 10);
        if (!goalsByDate[key]) goalsByDate[key] = [];
        goalsByDate[key].push(goal);
    });

    const cells: (number | null)[] = [
        ...Array(firstDay).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);

    const monthName = current.toLocaleDateString("de-DE", { month: "long", year: "numeric" });

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-3xl">
                    <h1 className="page-title">History</h1>

                    {/* Navigation */}
                    <div className="flex items-center justify-between mb-4">
                        <button className="btn btn-secondary btn-sm"
                            onClick={() => setCurrent(new Date(year, month - 1, 1))}>
                            ← Vorheriger
                        </button>
                        <span className="text-sm font-semibold capitalize" style={{ color: "var(--color-text-primary)" }}>
                            {monthName}
                        </span>
                        <button className="btn btn-secondary btn-sm"
                            onClick={() => setCurrent(new Date(year, month + 1, 1))}>
                            Nächster →
                        </button>
                    </div>

                    {/* Legende */}
                    <div className="flex gap-4 mb-4">
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "var(--color-brand)" }} />
                            <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Workout</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#16a34a" }} />
                            <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Goal erreicht</span>
                        </div>
                    </div>

                    {/* Wochentag-Header */}
                    <div className="grid grid-cols-7 mb-1">
                        {["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"].map(d => (
                            <div key={d} className="text-xs text-center py-1 font-medium"
                                style={{ color: "var(--color-text-faint)" }}>{d}</div>
                        ))}
                    </div>

                    {/* Kalender-Grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {cells.map((day, i) => {
                            if (!day) return <div key={i} />;
                            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const dayLogs = logsByDate[key] ?? [];
                            const dayGoals = goalsByDate[key] ?? [];
                            const isToday = new Date().toISOString().slice(0, 10) === key;
                            return (
                                <div key={i} className="rounded-lg border p-1.5 flex flex-col gap-1"
                                    style={{
                                        minHeight: "4.5rem",
                                        borderColor: isToday ? "var(--color-brand-border)" : "var(--color-border)",
                                        background: isToday ? "var(--color-brand-muted)" : "var(--color-surface-raised)",
                                    }}>
                                    <span className="text-xs font-medium" style={{ color: isToday ? "var(--color-brand-text)" : "var(--color-text-muted)" }}>
                                        {day}
                                    </span>
                                    {dayLogs.map(log => (
                                        <span key={log.id} className="text-xs px-1.5 py-0.5 rounded leading-tight"
                                            style={{ background: "var(--color-brand-muted)", color: "var(--color-brand-text)", wordBreak: "break-word" }}>
                                            {log.workoutName}
                                        </span>
                                    ))}
                                    {dayGoals.map(goal => (
                                        <span key={goal.id} className="text-xs px-1.5 py-0.5 rounded leading-tight"
                                            style={{ background: "color-mix(in srgb, #16a34a 15%, transparent)", color: "#16a34a", wordBreak: "break-word" }}>
                                            {goal.title}
                                        </span>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </main>
        </div>
    );
}