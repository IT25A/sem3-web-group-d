import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

function getUserId(req: NextRequest): number | null {
    const raw = req.cookies.get("session")?.value;
    const id = raw ? parseInt(raw, 10) : NaN;
    return isNaN(id) ? null : id;
}

export function GET(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const workouts = db
        .prepare(`
            SELECT w.*, COUNT(we.id) as exerciseCount
            FROM workouts w
            LEFT JOIN workout_exercises we ON we.workoutId = w.id
            WHERE w.userId = ?
            GROUP BY w.id
            ORDER BY w.createdAt DESC
        `)
        .all(userId);

    return NextResponse.json(workouts);
}

export async function POST(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { name, exercises } = await req.json();

    const workout = db
        .prepare("INSERT INTO workouts (userId, name) VALUES (?, ?)")
        .run(userId, name);

    const insertEx = db.prepare(
        "INSERT INTO workout_exercises (workoutId, exerciseId, sets, reps, weight) VALUES (?, ?, ?, ?, ?)"
    );
    for (const ex of exercises ?? []) {
        insertEx.run(workout.lastInsertRowid, ex.exerciseId, ex.sets, ex.reps, ex.weight ?? null);
    }

    return NextResponse.json({ id: workout.lastInsertRowid }, { status: 201 });
}