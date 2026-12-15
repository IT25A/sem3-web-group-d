import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

function getUserId(req: NextRequest): number | null {
    const raw = req.cookies.get("session")?.value;
    const id = raw ? parseInt(raw, 10) : NaN;
    return isNaN(id) ? null : id;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const rows = db.prepare(`
        SELECT we.exerciseId, we.sets, we.reps, we.weight
        FROM workout_exercises we
        JOIN workouts w ON w.id = we.workoutId
        WHERE we.workoutId = ? AND w.userId = ?
    `).all(id, userId);
    return NextResponse.json(rows);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { name, exercises } = await req.json();

    db.prepare("UPDATE workouts SET name = ? WHERE id = ? AND userId = ?").run(name, id, userId);
    db.prepare("DELETE FROM workout_exercises WHERE workoutId = ?").run(id);

    const insertEx = db.prepare(
        "INSERT INTO workout_exercises (workoutId, exerciseId, sets, reps, weight) VALUES (?, ?, ?, ?, ?)"
    );
    for (const ex of exercises ?? []) {
        insertEx.run(id, ex.exerciseId, ex.sets, ex.reps, ex.weight ?? null);
    }

    const updated = db.prepare("SELECT * FROM workouts WHERE id = ?").get(id);
    return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    db.prepare("DELETE FROM workouts WHERE id = ? AND userId = ?").run(id, userId);
    return NextResponse.json({ ok: true });
}