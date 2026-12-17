'use client';

import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import { TargetIcon, DumbbellIcon, HistoryIcon } from "./components/icons";
import Link from "next/link";

interface Goal {
  id: number;
  title: string;
  category: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  status: string;
}

interface WorkoutLog {
  id: number;
  workoutId: number | null;
  workoutName: string;
  exercises: string;
  completedAt: string;
}

interface ParsedExercise {
  name?: string;
  sets?: number;
  reps?: number;
  weight?: number;
}

const cat_label: Record<string, string> = {
  strength: "Strength",
  cardio:   "Cardio",
  body:     "Body",
  habit:    "Habit",
};

const cat_color: Record<string, string> = {
  strength: "#d47c7c",
  cardio:   "#6ee7b7",
  body:     "#fcd34d",
  habit:    "#7dd3fc",
};

const motvation = [
  "Every rep counts. Keep pushing.",
  "Consistency beats perfection.",
  "Show up. That's the hardest part.",
  "Progress, not perfection.",
  "One workout closer to your goal.",
  "Small wins compound.",
  "Earn it.",
];

/** Returns a time-based greeting with the user's name. */
function getGreeting(name: string): string {
  const h = new Date().getHours();
  const time = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${time}, ${name}`;
}

/** Returns a random motivational quote. */
function getMotivation(): string {
  return motvation[Math.floor(Math.random() * motvation.length)];
}

/** Formats an ISO date string to a short "DD Mon" display format. */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

/** Parses a JSON string of exercises from a workout log entry. Returns an empty array on failure. */
function parseExercises(json: string): ParsedExercise[] {
  try { const a = JSON.parse(json); return Array.isArray(a) ? a : []; }
  catch { return []; }
}

/** Renders a circular SVG progress ring with a percentage label in the center. */
function GoalRing({
  pct, color, size = 80, strokeWidth = 7,
}: { pct: number; color: string; size?: number; strokeWidth?: number }) {
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const cx = size / 2;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
        style={{ transform: "rotate(-90deg)" }}>
        <circle fill="none" stroke="var(--color-border)" strokeWidth={strokeWidth}
          cx={cx} cy={cx} r={r} />
        <circle fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round" cx={cx} cy={cx} r={r}
          strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1)" }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span style={{ color: pct === 0 ? "var(--color-text-faint)" : color, fontSize: 14, fontWeight: 700, lineHeight: 1 }}>
          {pct}%
        </span>
      </div>
    </div>
  );
}

/** Animated placeholder bar used while data is loading. */
function SkeletonRect({ w, h }: { w?: string; h?: number }) {
  return (
    <div className="rounded-full animate-pulse"
      style={{ width: w ?? "100%", height: h ?? 12, background: "var(--color-border)" }} />
  );
}

/** Dashboard page — shows greeting, weekly stats, active goal rings, and recent workouts. */
export default function Home() {
  const [goals, setGoals]       = useState<Goal[]>([]);
  const [logs, setLogs]         = useState<WorkoutLog[]>([]);
  const [loading, setLoading]   = useState(true);
  const [greeting, setGreeting] = useState("…");
  const [motivation, setMotivation] = useState("");
  const [now, setNow]           = useState(0);

  useEffect(() => {
    const ts = Date.now();
    Promise.all([
      fetch("/api/users/me").then(r => r.ok ? r.json() : null),
      fetch("/api/goals").then(r => r.ok ? r.json() : []),
      fetch("/api/workout-logs").then(r => r.ok ? r.json() : []),
    ]).then(([user, goalsData, logsData]) => {
      if (user?.name) setGreeting(getGreeting(user.name));
      setMotivation(getMotivation());
      setNow(ts);
      setGoals(Array.isArray(goalsData) ? goalsData : []);
      setLogs(Array.isArray(logsData) ? logsData : []);
    }).finally(() => setLoading(false));
  }, []);

  const sevenDaysAgo     = now - 7 * 24 * 60 * 60 * 1000;
  const workoutsThisWeek = logs.filter(l => new Date(l.completedAt).getTime() >= sevenDaysAgo).length;
  const totalLogs        = logs.length;
  const exercisesLogged  = logs.reduce((sum, l) => sum + parseExercises(l.exercises).length, 0);

  const activeGoals = goals.filter(g => g.status !== "completed");
  const topGoals    = activeGoals.slice(0, 4);
  const recentLogs  = logs.slice(0, 5);

  const statCards = [
    { label: "Workouts\nthis week", value: workoutsThisWeek, sub: "last 7 days",   Icon: HistoryIcon  },
    { label: "Exercises\nlogged",   value: exercisesLogged,  sub: "sets recorded", Icon: TargetIcon   },
    { label: "Total\nsessions",     value: totalLogs,        sub: "all time",      Icon: DumbbellIcon },
  ];

  return (
    <div className="page">
      <Sidebar />
      <main className="page-content" style={{ gap: 20 }}>

        <div>
          <h1 className="page-title mb-0">{greeting}</h1>
          <p className="page-subtitle mb-0">{motivation}</p>
        </div>

        <div className="w-full grid grid-cols-3 gap-3">
          {statCards.map(({ label, value, sub, Icon }) => (
            <div key={label}
              className="rounded-2xl border px-5 py-4 flex items-center gap-4"
              style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "var(--color-brand-muted)", color: "var(--color-brand-text)" }}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs whitespace-pre-line leading-tight"
                  style={{ color: "var(--color-text-muted)" }}>
                  {label}
                </p>
                <p className="text-3xl font-black tabular-nums leading-none mt-1"
                  style={{ color: "var(--color-text-primary)" }}>
                  {loading ? "—" : value}
                </p>
                <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>
                  {sub}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="w-full flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest"
              style={{ color: "var(--color-text-secondary)" }}>
              Active Goals
            </h2>
            <Link href="/pages/goals" className="text-xs font-semibold"
              style={{ color: "var(--color-brand-text)" }}>
              View all →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {loading
              ? [...Array(4)].map((_, i) => (
                  <div key={i} className="rounded-2xl border p-5 flex flex-col items-center gap-3"
                    style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}>
                    <div className="w-20 h-20 rounded-full animate-pulse"
                      style={{ background: "var(--color-border)" }} />
                    <SkeletonRect w="80%" h={10} />
                    <SkeletonRect w="60%" h={9} />
                  </div>
                ))
              : topGoals.length === 0
                ? (
                  <div className="col-span-4 rounded-2xl border px-5 py-10 text-center"
                    style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}>
                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>No active goals yet.</p>
                    <Link href="/pages/goals" className="text-xs font-semibold mt-2 inline-block"
                      style={{ color: "var(--color-brand-text)" }}>
                      Add a goal →
                    </Link>
                  </div>
                )
                : topGoals.map(goal => {
                    const pct = goal.targetValue > 0
                      ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100))
                      : 0;
                    const color = cat_color[goal.category] ?? "var(--color-brand-text)";
                    return (
                      <Link key={goal.id} href="/pages/goals"
                        className="rounded-2xl border px-4 py-5 flex flex-col items-center gap-3 transition-colors"
                        style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--color-brand-border)")}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--color-border)")}>
                        <GoalRing pct={pct} color={color} size={80} strokeWidth={7} />
                        <div className="flex flex-col items-center gap-1 w-full text-center">
                          <span className="text-xs font-semibold leading-snug"
                            style={{ color: "var(--color-text-primary)" }}>
                            {goal.title}
                          </span>
                          <span className="text-xs tabular-nums"
                            style={{ color: "var(--color-text-muted)" }}>
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </span>
                          <span className={`goal-badge-${goal.category} text-xs font-semibold px-2 py-0.5 rounded-full border mt-0.5`}>
                            {cat_label[goal.category] ?? goal.category}
                          </span>
                        </div>
                      </Link>
                    );
                  })
            }
          </div>
        </div>

        <div className="w-full">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-widest"
              style={{ color: "var(--color-text-secondary)" }}>
              Recent Workouts
            </h2>
            <Link href="/pages/history" className="text-xs font-semibold"
              style={{ color: "var(--color-brand-text)" }}>
              View all →
            </Link>
          </div>

          <div className="rounded-2xl border overflow-hidden"
            style={{ background: "var(--color-surface-raised)", borderColor: "var(--color-border)" }}>
            {loading
              ? [...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4"
                    style={{ borderBottom: "1px solid var(--color-border-subtle)" }}>
                    <div className="w-10 h-10 rounded-xl animate-pulse shrink-0"
                      style={{ background: "var(--color-border)" }} />
                    <div className="flex-1 flex flex-col gap-2">
                      <SkeletonRect w="40%" h={12} />
                      <SkeletonRect w="25%" h={10} />
                    </div>
                    <SkeletonRect w="52px" h={10} />
                  </div>
                ))
              : recentLogs.length === 0
                ? (
                  <div className="px-5 py-12 text-center">
                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                      No workouts recorded yet.
                    </p>
                  </div>
                )
                : recentLogs.map((log, idx) => {
                    const exercises = parseExercises(log.exercises);
                    const totalSets = exercises.reduce((s, e) => s + (e.sets ?? 0), 0);
                    return (
                      <Link key={log.id} href={log.workoutId ? `/pages/workouts/${log.workoutId}` : "/pages/workouts"}
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                        style={{ borderBottom: idx < recentLogs.length - 1 ? "1px solid var(--color-border-subtle)" : "none" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--color-surface-sunken)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "")}>
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ background: "var(--color-brand-muted)", color: "var(--color-brand-text)" }}>
                          <DumbbellIcon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                          <span className="text-sm font-semibold truncate"
                            style={{ color: "var(--color-text-primary)" }}>
                            {log.workoutName}
                          </span>
                          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                            {exercises.length} exercise{exercises.length !== 1 ? "s" : ""}
                            {totalSets > 0 && <> · {totalSets} sets</>}
                          </span>
                        </div>
                        <span className="text-xs tabular-nums shrink-0"
                          style={{ color: "var(--color-text-faint)" }}>
                          {formatDate(log.completedAt)}
                        </span>
                      </Link>
                    );
                  })
            }
          </div>
        </div>
      </main>
    </div>
  );
}