'use client';

import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Modal from "../../components/Modal";
import Checkbox from "../../components/Checkbox";
import { TrashIcon, FilterIcon, StarIcon, StarFilledIcon } from "../../components/icons";
import { useRouter } from "next/navigation";

type WorkoutExercise = {
    exerciseId: string;
    name: string;
    sets: number;
    reps: number;
    weight: number | null;
};

type Workout = {
    id: number;
    name: string;
    createdAt: string;
    exerciseCount: number;
};

type ExerciseOption = {
    id: string;
    name: string;
    bodyPart: string;
    difficulty: string;
    category: string;
    equipment: string;
};

const SESSION_KEY = 'replog_active_session';

const BODY_PARTS = ["Back", "Cardio", "Chest", "Lower Arms", "Lower Legs", "Neck", "Shoulders", "Upper Arms", "Upper Legs", "Waist"];
const DIFFICULTIES = ["beginner", "intermediate", "advanced"];
const CATEGORIES = ["cardio", "flexibility", "plyometric", "strength"];
const EQUIPMENT = ["Assisted", "Band", "Barbell", "Body Weight", "Cable", "Dumbbell", "Medicine Ball", "Rope", "Suspension Trainer"];

function useToggleSet() {
    const [set, setSet] = useState<Set<string>>(new Set());
    const toggle = (value: string) =>
        setSet((prev) => {
            const next = new Set(prev);
            if (next.has(value)) next.delete(value);
            else next.add(value);
            return next;
        });
    const clear = () => setSet(new Set());
    return [set, toggle, clear] as const;
}

function FilterGroup({ title, options, selected, onToggle }: {
    title: string;
    options: string[];
    selected: Set<string>;
    onToggle: (value: string) => void;
}) {
    return (
        <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>{title}</p>
            <div className="flex flex-col gap-1">
                {options.map((opt) => (
                    <Checkbox key={opt} checked={selected.has(opt)} onChangeAction={() => onToggle(opt)} label={opt} />
                ))}
            </div>
        </div>
    );
}

export default function WorkoutsPage() {
    const router = useRouter();
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [activeWorkoutId] = useState<string | null>(() => {
        try {
            const saved = localStorage.getItem(SESSION_KEY);
            if (saved) {
                const session = JSON.parse(saved);
                return session.workoutId ?? null;
            }
        } catch { /* ignore */ }
        return null;
    });
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [filterExpanded, setFilterExpanded] = useState(false);
    const [showFavOnly, setShowFavOnly] = useState(false);
    const [favorites, setFavorites] = useState<Set<string>>(new Set());
    const [workoutName, setWorkoutName] = useState("");
    const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
    const [exerciseSearch, setExerciseSearch] = useState("");
    const [allExercises, setAllExercises] = useState<ExerciseOption[]>([]);
    const [bodyParts, toggleBodyPart, clearBodyParts] = useToggleSet();
    const [difficulties, toggleDifficulty, clearDifficulties] = useToggleSet();
    const [categories, toggleCategory, clearCategories] = useToggleSet();
    const [equipment, toggleEquipment, clearEquipment] = useToggleSet();

    const hasFilters = showFavOnly || bodyParts.size + difficulties.size + categories.size + equipment.size > 0;

    useEffect(() => {
        fetch('/api/workouts')
            .then(r => r.json())
            .then(data => Array.isArray(data) && setWorkouts(data));
        fetch('/api/exercises')
            .then(r => r.json())
            .then(setAllExercises);
        fetch('/api/favorites')
            .then(r => r.json())
            .then((ids: string[]) => setFavorites(new Set(ids)));
    }, []);

    const filteredExercises = allExercises.filter(e => {
        if (showFavOnly && !favorites.has(e.id)) return false;
        if (exerciseSearch && !e.name.toLowerCase().includes(exerciseSearch.toLowerCase())) return false;
        if (bodyParts.size > 0 && !bodyParts.has(e.bodyPart)) return false;
        if (difficulties.size > 0 && !difficulties.has(e.difficulty)) return false;
        if (categories.size > 0 && !categories.has(e.category)) return false;
        return !(equipment.size > 0 && !equipment.has(e.equipment));
    });

    /** Fügt eine Übung zur Workout-Liste hinzu. Doppelte werden ignoriert. */
    function addExercise(ex: ExerciseOption) {
        if (exercises.find(e => e.exerciseId === ex.id)) return;
        setExercises(prev => [...prev, { exerciseId: ex.id, name: ex.name, sets: 3, reps: 10, weight: null }]);
        setExerciseSearch("");
    }

    /** Entfernt eine Übung aus der aktuellen Workout-Erstellungsliste. */
    function removeExercise(exerciseId: string) {
        setExercises(prev => prev.filter(e => e.exerciseId !== exerciseId));
    }

    /** Aktualisiert Sets, Reps oder Gewicht einer Übung in der Liste. */
    function updateExercise(exerciseId: string, field: 'sets' | 'reps' | 'weight', value: number) {
        setExercises(prev => prev.map(e => e.exerciseId === exerciseId ? { ...e, [field]: value } : e));
    }

    /** Speichert ein neues oder bearbeitetes Workout via API und aktualisiert die Liste. */
    async function saveWorkout() {
        if (!workoutName.trim()) return;
        if (editingId) {
            await fetch(`/api/workouts/${editingId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: workoutName, exercises }),
            });
        } else {
            await fetch('/api/workouts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: workoutName, exercises }),
            });
        }
        setModalOpen(false);
        setEditingId(null);
        setWorkoutName("");
        setExercises([]);
        setFilterExpanded(false);
        fetch('/api/workouts').then(r => r.json()).then(setWorkouts);
    }

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">
                    <div className="flex items-start justify-between gap-4 mb-6">
                        <div>
                            <h1 className="page-title mb-0">Workouts</h1>
                            <p className="page-subtitle mb-0">Your saved workout plans.</p>
                        </div>
                        <button className="btn btn-primary shrink-0" onClick={() => setModalOpen(true)}>
                            New Workout
                        </button>
                    </div>

                    {workouts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 gap-3"
                            style={{ borderColor: "var(--color-border)" }}>
                            <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>No workouts yet.</p>
                            <button className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
                                Create your first workout
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {workouts.map(w => {
                                const isActive = activeWorkoutId === String(w.id);
                                return (
                                    <div key={w.id}
                                        className="group rounded-2xl border flex flex-col cursor-pointer transition-all"
                                        style={{ background: "var(--color-surface-raised)", borderColor: isActive ? "var(--color-brand-border)" : "var(--color-border)" }}
                                        onClick={() => router.push(`/pages/workouts/${w.id}`)}
                                        onMouseEnter={e => {
                                            e.currentTarget.style.borderColor = "var(--color-brand-border)";
                                            e.currentTarget.style.boxShadow = "0 4px 20px rgb(0 0 0 / 0.08)";
                                        }}
                                        onMouseLeave={e => {
                                            e.currentTarget.style.borderColor = isActive ? "var(--color-brand-border)" : "var(--color-border)";
                                            e.currentTarget.style.boxShadow = "";
                                        }}>

                                        <div className="flex flex-col gap-2 p-5 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-base font-semibold leading-snug" style={{ color: "var(--color-text-primary)" }}>
                                                    {w.name}
                                                </span>
                                                {isActive && (
                                                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                                                        style={{ background: "var(--color-brand-muted)", color: "var(--color-brand-text)" }}>
                                                        Active
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                                                {w.exerciseCount} exercise{w.exerciseCount !== 1 ? "s" : ""}
                                            </span>
                                            <span className="text-xs mt-auto pt-2" style={{ color: "var(--color-text-faint)" }}>
                                                {new Date(w.createdAt).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric" })}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-1 px-4 py-3 border-t"
                                            style={{ borderColor: "var(--color-border)" }}>
                                            {isActive ? (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); router.push(`/pages/log?workoutId=${w.id}`); }}
                                                    className="btn btn-primary btn-sm flex-1">
                                                    Open
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); router.push(`/pages/log?workoutId=${w.id}`); }}
                                                    className="btn btn-secondary btn-sm flex-1">
                                                    Start
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            <Modal isOpen={modalOpen} onCloseAction={() => { setModalOpen(false); setEditingId(null); setWorkoutName(""); setExercises([]); }} title={editingId ? "Edit Workout" : "New Workout"}>
                <div className="flex flex-col gap-5 w-full sm:w-190">

                    <input
                        className="input"
                        placeholder="Workout name, e.g. Push Day"
                        value={workoutName}
                        onChange={e => setWorkoutName(e.target.value)}
                    />

                    <div className="flex flex-col sm:flex-row gap-5 min-h-0" style={{ height: undefined }}>
                        <div className="flex flex-col gap-2 flex-1 min-h-0" style={{ minHeight: "40vh" }}>
                            <div className="flex items-center gap-2">
                                <input
                                    className="input flex-1"
                                    placeholder="Search exercises..."
                                    value={exerciseSearch}
                                    onChange={e => setExerciseSearch(e.target.value)}
                                />
                                <button
                                    onClick={() => setFilterExpanded(prev => !prev)}
                                    aria-label="Toggle filters"
                                    className={`btn btn-md ${filterExpanded || hasFilters ? "btn-primary" : "btn-secondary"}`}
                                >
                                    <FilterIcon className="icon" />
                                </button>
                                <button
                                    onClick={() => setShowFavOnly(prev => !prev)}
                                    aria-label="Show favourites only"
                                    className={`btn btn-md ${showFavOnly ? "btn-primary" : "btn-secondary"}`}
                                >
                                    {showFavOnly ? <StarFilledIcon className="icon" /> : <StarIcon className="icon" />}
                                </button>
                            </div>

                            {filterExpanded && (
                                <div className="border rounded-xl p-3 shrink-0" style={{ borderColor: "var(--color-border)", background: "var(--color-surface-sunken)" }}>
                                    {hasFilters && (
                                        <button onClick={() => { clearBodyParts(); clearDifficulties(); clearCategories(); clearEquipment(); setShowFavOnly(false); }}
                                            className="btn btn-ghost-indigo text-xs mb-3">
                                            Clear all
                                        </button>
                                    )}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <FilterGroup title="Body Part" options={BODY_PARTS} selected={bodyParts} onToggle={toggleBodyPart} />
                                        <FilterGroup title="Difficulty" options={DIFFICULTIES} selected={difficulties} onToggle={toggleDifficulty} />
                                        <FilterGroup title="Category" options={CATEGORIES} selected={categories} onToggle={toggleCategory} />
                                        <FilterGroup title="Equipment" options={EQUIPMENT} selected={equipment} onToggle={toggleEquipment} />
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col divide-y rounded-xl border overflow-y-auto flex-1" style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                {filteredExercises.length === 0 ? (
                                    <p className="px-4 py-8 text-sm text-center" style={{ color: "var(--color-text-faint)" }}>No exercises found.</p>
                                ) : (
                                    filteredExercises.map(e => (
                                        <button key={e.id} onClick={() => addExercise(e)}
                                            className="flex items-center justify-between hover:scale-95 active:scale-90 px-4 py-2.5 text-sm text-left transition shrink-0"
                                            onMouseEnter={ev => (ev.currentTarget.style.background = "var(--color-surface-sunken)")}
                                            onMouseLeave={ev => (ev.currentTarget.style.background = "")}>
                                            <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>{e.name}</span>
                                            <span className="text-xs ml-2 shrink-0" style={{ color: "var(--color-text-muted)" }}>{e.bodyPart} · {e.difficulty}</span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="hidden sm:block w-px shrink-0" style={{ background: "var(--color-border)" }} />
                        <div className="flex flex-col gap-3 sm:w-56 min-h-0" style={{ minHeight: "30vh" }}>
                            <p className="text-xs font-semibold uppercase tracking-widest shrink-0" style={{ color: "var(--color-text-muted)" }}>
                                Added ({exercises.length})
                            </p>
                            <div className="flex flex-col gap-2 overflow-y-auto flex-1 pr-0.5">
                                {exercises.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-2 rounded-xl border border-dashed py-8"
                                        style={{ borderColor: "var(--color-border)" }}>
                                        <p className="text-xs text-center" style={{ color: "var(--color-text-faint)" }}>Click exercises<br />to add them.</p>
                                    </div>
                                ) : (
                                    exercises.map(ex => (
                                        <div key={ex.exerciseId} className="rounded-xl border p-3 flex flex-col gap-2.5" style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                            <div className="flex items-start justify-between gap-1">
                                                <span className="text-xs font-semibold leading-snug" style={{ color: "var(--color-text-primary)" }}>{ex.name}</span>
                                                <button onClick={() => removeExercise(ex.exerciseId)}
                                                    className="btn btn-icon btn-sm btn-destructive shrink-0"
                                                    aria-label="Remove exercise">
                                                    <TrashIcon className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                            <div className="flex gap-1.5">
                                                <div className="flex flex-col gap-1 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Sets</span>
                                                    <input type="number" min={1} className="input text-xs px-2 py-1" value={ex.sets}
                                                        onChange={e => updateExercise(ex.exerciseId, 'sets', +e.target.value)} />
                                                </div>
                                                <div className="flex flex-col gap-1 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Reps</span>
                                                    <input type="number" min={1} className="input text-xs px-2 py-1" value={ex.reps}
                                                        onChange={e => updateExercise(ex.exerciseId, 'reps', +e.target.value)} />
                                                </div>
                                                <div className="flex flex-col gap-1 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>kg</span>
                                                    <input type="number" min={0} step={0.5} className="input text-xs px-2 py-1" value={ex.weight ?? ""}
                                                        placeholder="—"
                                                        onChange={e => updateExercise(ex.exerciseId, 'weight', +e.target.value)} />
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-1 shrink-0 border-t" style={{ borderColor: "var(--color-border)" }}>
                        <button className="btn btn-secondary btn-sm mt-3" onClick={() => { setModalOpen(false); setEditingId(null); setWorkoutName(""); setExercises([]); }}>Cancel</button>
                        <button className="btn btn-primary btn-sm mt-3" onClick={saveWorkout} disabled={!workoutName.trim()}>
                            {editingId ? "Save changes" : "Save Workout"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}