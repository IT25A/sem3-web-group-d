'use client';

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "../../../components/Sidebar";
import { StarIcon, StarFilledIcon } from "@/app/components/icons";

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

const DIFFICULTY_COLORS: Record<string, string> = {
    beginner: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    intermediate: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    advanced: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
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
                    <p className="exercise-detail-stat-label">Laden...</p>
                </main>
            </div>
        );
    }

    const allPrimary = exercise.primaryMuscles ?? [];
    const allSecondary = exercise.secondaryMuscles ?? [];

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-4xl">
                    <button onClick={() => router.back()} className="btn btn-sm btn-secondary">
                        ← Back
                    </button>
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                        <div>
                            <h1 className="page-title mt-4">{exercise.name}</h1>
                            <p className="exercise-detail-meta">
                                {exercise.bodyPart} · {exercise.target} · {exercise.equipment}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 mt-6">
                            <span className={`exercises-difficulty-badge ${DIFFICULTY_COLORS[exercise.difficulty] ?? ""}`}>
                                {exercise.difficulty}
                            </span>
                            <button
                                onClick={toggleFav}
                                aria-label={isFav ? "Remove from favorites" : "Save to favorites"}
                                className="btn btn-icon btn-sm"
                            >
                                {isFav ? <StarFilledIcon className="icon" /> : <StarIcon className="icon" />}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 items-start md:flex-row">
                        <div className="flex-1 flex flex-col gap-4">

                            {exercise.description && (
                                <div className="exercise-detail-card">
                                    <p className="exercise-detail-card-title">Description</p>
                                    <p className="exercise-detail-text">{exercise.description}</p>
                                </div>
                            )}

                            {exercise.instructions && exercise.instructions.length > 0 && (
                                <div className="exercise-detail-card">
                                    <p className="exercise-detail-card-title-mb3">Instructions</p>
                                    <ol className="flex flex-col gap-3">
                                        {exercise.instructions.map((step, i) => (
                                            <li key={i} className="flex gap-3">
                                                <span className="exercise-detail-step-number">{i + 1}</span>
                                                <span className="exercise-detail-text">{step}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            {exercise.tips && exercise.tips.length > 0 && (
                                <div className="exercise-detail-card">
                                    <p className="exercise-detail-card-title-mb3">Tips</p>
                                    <ul className="flex flex-col gap-2">
                                        {exercise.tips.map((tip, i) => (
                                            <li key={i} className="exercise-detail-tip">
                                                <span className="exercise-detail-tip-bullet">•</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        <div className="w-full shrink-0 flex flex-col gap-4 md:w-56 md:sticky md:top-6">

                            <div className="exercise-detail-stat-card">
                                <p className="exercise-detail-card-title">Stats</p>

                                {exercise.caloriesPerMinute !== undefined && (
                                    <div>
                                        <p className="exercise-detail-stat-label">Calories</p>
                                        <p className="exercise-detail-stat-value-lg">
                                            {exercise.caloriesPerMinute} <span className="text-sm font-normal">kcal/min</span>
                                        </p>
                                    </div>
                                )}

                                {exercise.recommendedSets && (
                                    <div>
                                        <p className="exercise-detail-stat-label">Recommended Sets</p>
                                        <p className="exercise-detail-stat-value">{exercise.recommendedSets}</p>
                                    </div>
                                )}

                                {exercise.recommendedReps && (
                                    <div>
                                        <p className="exercise-detail-stat-label">Recommended Reps</p>
                                        <p className="exercise-detail-stat-value">{exercise.recommendedReps}</p>
                                    </div>
                                )}

                                {exercise.mechanic && (
                                    <div>
                                        <p className="exercise-detail-stat-label">Mechanic</p>
                                        <p className="exercise-detail-stat-value-capitalize">{exercise.mechanic}</p>
                                    </div>
                                )}

                                {exercise.force && (
                                    <div>
                                        <p className="exercise-detail-stat-label">Force</p>
                                        <p className="exercise-detail-stat-value-capitalize">{exercise.force}</p>
                                    </div>
                                )}
                            </div>

                            {allPrimary.length > 0 && (
                                <div className="exercise-detail-card">
                                    <p className="exercise-detail-card-title">Primary Muscles</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {allPrimary.map(m => (
                                            <span key={m.group} className="exercise-detail-muscle-tag">{m.group}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {allSecondary.length > 0 && (
                                <div className="exercise-detail-card">
                                    <p className="exercise-detail-card-title">Secondary Muscles</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {allSecondary.map(m => (
                                            <span key={m.group} className="exercise-detail-muscle-tag">{m.group}</span>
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