'use client';

import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Modal from "../../components/Modal";
import Checkbox from "../../components/Checkbox";
import { TrashIcon, FilterIcon, EditIcon } from "../../components/icons";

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
};

type ExerciseOption = {
    id: string;
    name: string;
    bodyPart: string;
    difficulty: string;
    category: string;
    equipment: string;
};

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
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">{title}</p>
            <div className="flex flex-col gap-1">
                {options.map((opt) => (
                    <Checkbox key={opt} checked={selected.has(opt)} onChangeAction={() => onToggle(opt)} label={opt} />
                ))}
            </div>
        </div>
    );
}

export default function WorkoutsPage() {
    const [workouts, setWorkouts] = useState<Workout[]>([]);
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
        if (equipment.size > 0 && !equipment.has(e.equipment)) return false;
        return true;
    });

    function addExercise(ex: ExerciseOption) {
        if (exercises.find(e => e.exerciseId === ex.id)) return;
        setExercises(prev => [...prev, { exerciseId: ex.id, name: ex.name, sets: 3, reps: 10, weight: null }]);
        setExerciseSearch("");
    }

    function removeExercise(exerciseId: string) {
        setExercises(prev => prev.filter(e => e.exerciseId !== exerciseId));
    }

    function updateExercise(exerciseId: string, field: 'sets' | 'reps' | 'weight', value: number) {
        setExercises(prev => prev.map(e => e.exerciseId === exerciseId ? { ...e, [field]: value } : e));
    }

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

    async function deleteWorkout(id: number) {
        await fetch(`/api/workouts/${id}`, { method: 'DELETE' });
        setWorkouts(prev => prev.filter(w => w.id !== id));
    }

    async function openEdit(w: Workout) {
        setEditingId(w.id);
        setWorkoutName(w.name);
        setModalOpen(true);
        const rows = await fetch(`/api/workouts/${w.id}`).then(r => r.json()) as { exerciseId: string; sets: number; reps: number; weight: number | null }[];
        setExercises(rows.map(row => {
            const ex = allExercises.find(e => e.id === row.exerciseId);
            return { exerciseId: row.exerciseId, name: ex?.name ?? row.exerciseId, sets: row.sets, reps: row.reps, weight: row.weight };
        }));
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
                        <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                            No workouts yet — create one to get started.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {workouts.map(w => (
                                <div key={w.id} className="goal-card rounded-xl border p-4 flex items-center justify-between">
                                    <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                                        {w.name}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => openEdit(w)} className="btn btn-icon btn-sm" aria-label="Edit workout">
                                            <EditIcon className="icon" />
                                        </button>
                                        <button onClick={() => deleteWorkout(w.id)} className="btn btn-icon btn-sm btn-destructive" aria-label="Delete workout">
                                            <TrashIcon className="icon" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            <Modal isOpen={modalOpen} onCloseAction={() => { setModalOpen(false); setEditingId(null); setWorkoutName(""); setExercises([]); }} title={editingId ? "Edit Workout" : "New Workout"}>
                <div className="flex flex-col gap-4 w-[700px] max-h-[80vh]">
                    <input
                        className="input"
                        placeholder="Workout name, e.g. Push Day"
                        value={workoutName}
                        onChange={e => setWorkoutName(e.target.value)}
                    />

                    <div className="flex gap-4 min-h-0 flex-1">

                        <div className="flex flex-col gap-2 flex-1 min-h-0">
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
                                    ★
                                </button>
                            </div>

                            {filterExpanded && (
                                <div className="border rounded-lg p-3" style={{ borderColor: "var(--color-border)" }}>
                                    {hasFilters && (
                                        <button onClick={() => { clearBodyParts(); clearDifficulties(); clearCategories(); clearEquipment(); setShowFavOnly(false); }}
                                            className="btn btn-ghost-indigo text-sm mb-3">
                                            Clear all
                                        </button>
                                    )}
                                    <div className="grid grid-cols-4 gap-4">
                                        <FilterGroup title="Body Part" options={BODY_PARTS} selected={bodyParts} onToggle={toggleBodyPart} />
                                        <FilterGroup title="Difficulty" options={DIFFICULTIES} selected={difficulties} onToggle={toggleDifficulty} />
                                        <FilterGroup title="Category" options={CATEGORIES} selected={categories} onToggle={toggleCategory} />
                                        <FilterGroup title="Equipment" options={EQUIPMENT} selected={equipment} onToggle={toggleEquipment} />
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col divide-y rounded-xl border overflow-y-auto" style={{ borderColor: "var(--color-border)" }}>
                                {filteredExercises.length === 0 ? (
                                    <p className="px-4 py-6 text-sm text-center" style={{ color: "var(--color-text-faint)" }}>No exercises found.</p>
                                ) : (
                                    filteredExercises.map(e => (
                                        <button key={e.id} onClick={() => addExercise(e)}
                                            className="flex items-center justify-between px-4 py-2.5 text-sm text-left hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>{e.name}</span>
                                            <span className="text-xs ml-2 shrink-0" style={{ color: "var(--color-text-muted)" }}>{e.bodyPart} · {e.difficulty}</span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 w-52 min-h-0">
                            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
                                Added ({exercises.length})
                            </p>
                            <div className="flex flex-col gap-2 overflow-y-auto flex-1">
                                {exercises.length === 0 ? (
                                    <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>Click exercises to add them.</p>
                                ) : (
                                    exercises.map(ex => (
                                        <div key={ex.exerciseId} className="flex flex-col gap-1 border rounded-lg p-2.5" style={{ borderColor: "var(--color-border)" }}>
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="text-xs font-medium truncate" style={{ color: "var(--color-text-primary)" }}>{ex.name}</span>
                                                <button onClick={() => removeExercise(ex.exerciseId)} className="btn btn-icon btn-destructive shrink-0" style={{ width: "1.25rem", height: "1.25rem", padding: "0.1rem" }}>
                                                    <TrashIcon className="icon" />
                                                </button>
                                            </div>
                                            <div className="flex gap-2">
                                                <div className="flex flex-col gap-0.5 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-faint)" }}>Sets</span>
                                                    <input type="number" className="input text-xs" value={ex.sets}
                                                        onChange={e => updateExercise(ex.exerciseId, 'sets', +e.target.value)} />
                                                </div>
                                                <div className="flex flex-col gap-0.5 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-faint)" }}>Reps</span>
                                                    <input type="number" className="input text-xs" value={ex.reps}
                                                        onChange={e => updateExercise(ex.exerciseId, 'reps', +e.target.value)} />
                                                </div>
                                                <div className="flex flex-col gap-0.5 flex-1">
                                                    <span className="text-xs" style={{ color: "var(--color-text-faint)" }}>kg</span>
                                                    <input type="number" className="input text-xs" value={ex.weight ?? ""}
                                                        onChange={e => updateExercise(ex.exerciseId, 'weight', +e.target.value)} />
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-1">
                        <button className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
                        <button className="btn btn-primary btn-sm" onClick={saveWorkout} disabled={!workoutName.trim()}>
                            {editingId ? "Save changes" : "Save Workout"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}