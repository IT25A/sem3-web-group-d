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
    const logs = db.prepare(
        "SELECT * FROM workout_logs WHERE userId = ? ORDER BY completedAt DESC"
    ).all(userId);
    return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { workoutId, workoutName, exercises } = await req.json();
    db.prepare(
        "INSERT INTO workout_logs (userId, workoutId, workoutName, exercises) VALUES (?, ?, ?, ?)"
    ).run(userId, workoutId ?? null, workoutName, JSON.stringify(exercises));
    return NextResponse.json({ ok: true }, { status: 201 });
}