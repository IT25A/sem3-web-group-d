'use client';

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "../../../components/Sidebar";
import Modal from "../../../components/Modal";
import Checkbox from "../../../components/Checkbox";
import { TrashIcon, EditIcon, FilterIcon } from "@/app/components/icons";

type Exercise = {
    exerciseId: string;
    name: string;
    sets: number;
    reps: number;
    weight: number | null;
    difficulty?: string;
    bodyPart?: string;
    caloriesPerMinute?: number;
    primaryMuscles?: { group: string }[];
    instructions?: string[];
};

type WorkoutExercise = {
    exerciseId: string;
    name: string;
    sets: number;
    reps: number;
    weight: number | null;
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
        setSet(prev => {
            const next = new Set(prev);
            if (next.has(value)) next.delete(value); else next.add(value);
            return next;
        });
    const clear = () => setSet(new Set());
    return [set, toggle, clear] as const;
}

function FilterGroup({ title, options, selected, onToggle }: {
    title: string; options: string[]; selected: Set<string>; onToggle: (v: string) => void;
}) {
    return (
        <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--color-text-muted)" }}>{title}</p>
            <div className="flex flex-col gap-1">
                {options.map(opt => (
                    <Checkbox key={opt} checked={selected.has(opt)} onChangeAction={() => onToggle(opt)} label={opt} />
                ))}
            </div>
        </div>
    );
}

function WorkoutDetailPage() {
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();

    const [name, setName] = useState("");
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [allExercises, setAllExercises] = useState<ExerciseOption[]>([]);

    const [editOpen, setEditOpen] = useState(false);
    const [editName, setEditName] = useState("");
    const [editExercises, setEditExercises] = useState<WorkoutExercise[]>([]);
    const [exerciseSearch, setExerciseSearch] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(false);
    const [showFavOnly, setShowFavOnly] = useState(false);
    const [favorites, setFavorites] = useState<Set<string>>(new Set());
    const [bodyParts, toggleBodyPart, clearBodyParts] = useToggleSet();
    const [difficulties, toggleDifficulty, clearDifficulties] = useToggleSet();
    const [categories, toggleCategory, clearCategories] = useToggleSet();
    const [equipment, toggleEquipment, clearEquipment] = useToggleSet();

    const hasFilters = showFavOnly || bodyParts.size + difficulties.size + categories.size + equipment.size > 0;
    const totalCalPerMin = exercises.reduce((sum, ex) => sum + (ex.caloriesPerMinute ?? 0), 0);
    const allMuscles = [...new Set(exercises.flatMap(ex => ex.primaryMuscles?.map(m => m.group) ?? []))];
    const allBodyParts = [...new Set(exercises.map(ex => ex.bodyPart).filter(Boolean) as string[])];

    const filteredExercises = allExercises.filter(e => {
        if (showFavOnly && !favorites.has(e.id)) return false;
        if (exerciseSearch && !e.name.toLowerCase().includes(exerciseSearch.toLowerCase())) return false;
        if (bodyParts.size > 0 && !bodyParts.has(e.bodyPart)) return false;
        if (difficulties.size > 0 && !difficulties.has(e.difficulty)) return false;
        if (categories.size > 0 && !categories.has(e.category)) return false;
        if (equipment.size > 0 && !equipment.has(e.equipment)) return false;
        return true;
    });

    /** Klappt die Detailansicht einer Übung auf oder zu. */
    function toggleExpand(exId: string) {
        setExpanded(prev => {
            const next = new Set(prev);
            if (next.has(exId)) next.delete(exId); else next.add(exId);
            return next;
        });
    }

    /** Lädt die Übungen des Workouts neu (z.B. nach dem Speichern). */
    function loadDetail() {
        Promise.all([
            fetch(`/api/workouts/${id}`).then(r => r.json()),
            fetch('/api/exercises').then(r => r.json()),
        ]).then(([rows, all]: [Exercise[], ExerciseOption[]]) => {
            setAllExercises(all);
            setExercises(rows.map(row => {
                const info = all.find(e => e.id === row.exerciseId);
                return {
                    ...row,
                    name: info?.name ?? row.exerciseId,
                    difficulty: info?.difficulty,
                    bodyPart: info?.bodyPart,
                    caloriesPerMinute: (info as unknown as { caloriesPerMinute?: number })?.caloriesPerMinute,
                    primaryMuscles: (info as unknown as { primaryMuscles?: { group: string }[] })?.primaryMuscles,
                    instructions: (info as unknown as { instructions?: string[] })?.instructions,
                };
            }));
        });
    }

    useEffect(() => {
        fetch('/api/workouts')
            .then(r => r.json())
            .then((ws: { id: number; name: string }[]) => {
                const w = ws.find(w => w.id === parseInt(id));
                if (w) setName(w.name);
            });
        fetch('/api/favorites')
            .then(r => r.json())
            .then((ids: string[]) => setFavorites(new Set(ids)));
        Promise.all([
            fetch(`/api/workouts/${id}`).then(r => r.json()),
            fetch('/api/exercises').then(r => r.json()),
        ]).then(([rows, all]: [Exercise[], ExerciseOption[]]) => {
            setAllExercises(all);
            setExercises(rows.map(row => {
                const info = all.find(e => e.id === row.exerciseId);
                return {
                    ...row,
                    name: info?.name ?? row.exerciseId,
                    difficulty: info?.difficulty,
                    bodyPart: info?.bodyPart,
                    caloriesPerMinute: (info as unknown as { caloriesPerMinute?: number })?.caloriesPerMinute,
                    primaryMuscles: (info as unknown as { primaryMuscles?: { group: string }[] })?.primaryMuscles,
                    instructions: (info as unknown as { instructions?: string[] })?.instructions,
                };
            }));
        });
    }, [id]);

    /** Öffnet das Edit-Modal und befüllt es mit den aktuellen Workout-Daten. */
    function openEdit() {
        setEditName(name);
        setEditExercises(exercises.map(ex => ({
            exerciseId: ex.exerciseId,
            name: ex.name,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
        })));
        setEditOpen(true);
    }

    /** Schließt das Edit-Modal und setzt die Suchfelder zurück. */
    function closeEdit() {
        setEditOpen(false);
        setExerciseSearch("");
        setFilterExpanded(false);
    }

    /** Fügt eine Übung zur Edit-Liste hinzu. Doppelte werden ignoriert. */
    function addExercise(ex: ExerciseOption) {
        if (editExercises.find(e => e.exerciseId === ex.id)) return;
        setEditExercises(prev => [...prev, { exerciseId: ex.id, name: ex.name, sets: 3, reps: 10, weight: null }]);
        setExerciseSearch("");
    }

    /** Entfernt eine Übung aus der Edit-Liste. */
    function removeExercise(exerciseId: string) {
        setEditExercises(prev => prev.filter(e => e.exerciseId !== exerciseId));
    }

    /** Aktualisiert Sets, Reps oder Gewicht einer Übung in der Edit-Liste. */
    function updateExercise(exerciseId: string, field: 'sets' | 'reps' | 'weight', value: number) {
        setEditExercises(prev => prev.map(e => e.exerciseId === exerciseId ? { ...e, [field]: value } : e));
    }

    /** Speichert die Änderungen am Workout via API und aktualisiert die Detailansicht. */
    async function saveEdit() {
        if (!editName.trim()) return;
        await fetch(`/api/workouts/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: editName, exercises: editExercises }),
        });
        setName(editName);
        closeEdit();
        loadDetail();
    }

    /** Löscht das aktuelle Workout und navigiert zurück zur Workout-Übersicht. */
    async function deleteWorkout() {
        await fetch(`/api/workouts/${id}`, { method: 'DELETE' });
        router.push('/pages/workouts');
    }

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">
                    <button onClick={() => router.push('/pages/workouts')}
                            className="btn btn-secondary btn-sm mb-2">
                        ← Back
                    </button>
                    <div className="flex items-start justify-between my-4">
                        <h1 className="page-title">{name}</h1>
                        <div className="flex gap-2">
                            <button onClick={() => router.push(`/pages/log?workoutId=${id}`)}
                                className="btn btn-primary btn-sm">
                                Start
                            </button>
                            <button onClick={openEdit} className="btn btn-icon btn-sm" aria-label="Edit workout">
                                <EditIcon className="icon" />
                            </button>
                            <button onClick={deleteWorkout} className="btn btn-icon btn-sm btn-destructive" aria-label="Delete workout">
                                <TrashIcon className="icon" />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse lg:flex-row gap-6 items-start">
                        <div className="flex flex-col gap-2 flex-1 w-full">
                        {exercises.length === 0 ? (
                            <p className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                                No exercises in this workout.
                            </p>
                        ) : exercises.map(ex => (
                            <div key={ex.exerciseId} className="goal-card rounded-xl border overflow-hidden">
                                <button onClick={() => toggleExpand(ex.exerciseId)}
                                    className="w-full flex items-center justify-between p-4 text-left transition-colors"
                                    onMouseEnter={e => (e.currentTarget.style.background = "var(--color-surface-sunken)")}
                                    onMouseLeave={e => (e.currentTarget.style.background = "")}>
                                    <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                                        {ex.name}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs px-2 py-0.5 rounded-full border" style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border)" }}>
                                            {ex.sets} sets · {ex.reps} reps{ex.weight ? ` · ${ex.weight} kg` : ""}
                                        </span>
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
                                            className="w-4 h-4 transition-transform duration-200"
                                            style={{ color: "var(--color-text-faint)", transform: expanded.has(ex.exerciseId) ? "rotate(180deg)" : "rotate(0deg)" }}>
                                            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                </button>

                                {expanded.has(ex.exerciseId) && (
                                    <div className="px-4 pb-4 flex flex-col gap-3 border-t" style={{ borderColor: "var(--color-border)" }}>
                                        <div className="flex flex-wrap gap-4 gap-y-3 pt-3">
                                            {ex.bodyPart && (
                                                <div>
                                                    <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Body Part</p>
                                                    <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>{ex.bodyPart}</p>
                                                </div>
                                            )}
                                            {ex.difficulty && (
                                                <div>
                                                    <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Difficulty</p>
                                                    <p className="text-sm capitalize" style={{ color: "var(--color-text-primary)" }}>{ex.difficulty}</p>
                                                </div>
                                            )}
                                            {ex.caloriesPerMinute && (
                                                <div>
                                                    <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Cal/min</p>
                                                    <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>{ex.caloriesPerMinute}</p>
                                                </div>
                                            )}
                                            {ex.primaryMuscles && ex.primaryMuscles.length > 0 && (
                                                <div>
                                                    <p className="text-xs" style={{ color: "var(--color-text-faint)" }}>Primary Muscles</p>
                                                    <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>
                                                        {ex.primaryMuscles.map(m => m.group).join(", ")}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                        {ex.instructions && ex.instructions.length > 0 && (
                                            <div>
                                                <p className="text-xs mb-1" style={{ color: "var(--color-text-faint)" }}>Instructions</p>
                                                <ol className="flex flex-col gap-1 list-decimal list-inside">
                                                    {ex.instructions.map((step, i) => (
                                                        <li key={i} className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{step}</li>
                                                    ))}
                                                </ol>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                        </div>

                        {(totalCalPerMin > 0 || allMuscles.length > 0 || allBodyParts.length > 0) && (
                            <div className="flex flex-col gap-5 w-full lg:w-64 shrink-0 p-4 rounded-xl border lg:sticky lg:top-6"
                                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                {totalCalPerMin > 0 && (
                                    <div>
                                        <p className="text-xs mb-1" style={{ color: "var(--color-text-faint)" }}>Kcal/min</p>
                                        <p className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>{totalCalPerMin}</p>
                                    </div>
                                )}
                                {allBodyParts.length > 0 && (
                                    <div>
                                        <p className="text-xs mb-2" style={{ color: "var(--color-text-faint)" }}>Körperteile</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {allBodyParts.map(b => (
                                                <span key={b} className="text-xs px-2 py-0.5 rounded-full border"
                                                    style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border)" }}>
                                                    {b}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {allMuscles.length > 0 && (
                                    <div>
                                        <p className="text-xs mb-2" style={{ color: "var(--color-text-faint)" }}>Trainierte Muskeln</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {allMuscles.map(m => (
                                                <span key={m} className="text-xs px-2 py-0.5 rounded-full border"
                                                    style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border)" }}>
                                                    {m}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <Modal isOpen={editOpen} onCloseAction={closeEdit} title="Edit Workout">
                <div className="flex flex-col gap-5 w-full sm:w-[760px]">
                    <input
                        className="input"
                        placeholder="Workout name"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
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
                                    className={`btn btn-md ${filterExpanded || hasFilters ? "btn-primary" : "btn-secondary"}`}>
                                    <FilterIcon className="icon" />
                                </button>
                                <button
                                    onClick={() => setShowFavOnly(prev => !prev)}
                                    aria-label="Show favourites only"
                                    className={`btn btn-md ${showFavOnly ? "btn-primary" : "btn-secondary"}`}>
                                    ★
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
                                ) : filteredExercises.map(e => (
                                    <button key={e.id} onClick={() => addExercise(e)}
                                        className="flex items-center justify-between px-4 py-2.5 text-sm text-left transition-colors shrink-0"
                                        onMouseEnter={ev => (ev.currentTarget.style.background = "var(--color-surface-sunken)")}
                                        onMouseLeave={ev => (ev.currentTarget.style.background = "")}>
                                        <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>{e.name}</span>
                                        <span className="text-xs ml-2 shrink-0" style={{ color: "var(--color-text-muted)" }}>{e.bodyPart} · {e.difficulty}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="hidden sm:block w-px shrink-0" style={{ background: "var(--color-border)" }} />
                        <div className="flex flex-col gap-3 sm:w-56 min-h-0" style={{ minHeight: "30vh" }}>
                            <p className="text-xs font-semibold uppercase tracking-widest shrink-0" style={{ color: "var(--color-text-muted)" }}>
                                Added ({editExercises.length})
                            </p>
                            <div className="flex flex-col gap-2 overflow-y-auto flex-1 pr-0.5">
                                {editExercises.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-2 rounded-xl border border-dashed py-8"
                                        style={{ borderColor: "var(--color-border)" }}>
                                        <p className="text-xs text-center" style={{ color: "var(--color-text-faint)" }}>Click exercises<br />to add them.</p>
                                    </div>
                                ) : editExercises.map(ex => (
                                    <div key={ex.exerciseId} className="rounded-xl border p-3 flex flex-col gap-2.5"
                                        style={{ borderColor: "var(--color-border)", background: "var(--color-surface-raised)" }}>
                                        <div className="flex items-start justify-between gap-1">
                                            <span className="text-xs font-semibold leading-snug" style={{ color: "var(--color-text-primary)" }}>{ex.name}</span>
                                            <button onClick={() => removeExercise(ex.exerciseId)}
                                                className="btn btn-icon btn-sm btn-destructive shrink-0" aria-label="Remove exercise">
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
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-1 shrink-0 border-t" style={{ borderColor: "var(--color-border)" }}>
                        <button className="btn btn-secondary btn-sm mt-3" onClick={closeEdit}>Cancel</button>
                        <button className="btn btn-primary btn-sm mt-3" onClick={saveEdit} disabled={!editName.trim()}>
                            Save changes
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default function WorkoutDetailPageWrapper() {
    return (
        <Suspense>
            <WorkoutDetailPage />
        </Suspense>
    );
}