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

    const goals = db
        .prepare("SELECT * FROM goals WHERE userId = ? ORDER BY createdAt DESC")
        .all(userId);
    return NextResponse.json(goals);
}

export async function POST(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { title, category, targetValue, currentValue, unit, deadline } = await req.json();
    if (!title || !category || targetValue == null || !unit) {
        return NextResponse.json(
            { error: "title, category, targetValue, and unit are required" },
            { status: 400 }
        );
    }

    const result = db
        .prepare(
            `INSERT INTO goals (userId, title, category, targetValue, currentValue, unit, deadline)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(userId, title, category, targetValue, currentValue ?? 0, unit, deadline ?? null);

    const goal = db.prepare("SELECT * FROM goals WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json(goal, { status: 201 });
}