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

    const rows = db
        .prepare("SELECT exerciseId FROM favorite_exercises WHERE userId = ?")
        .all(userId) as { exerciseId: string }[];

    return NextResponse.json(rows.map((r) => r.exerciseId));
}

export async function POST(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { exerciseId } = await req.json();
    db.prepare("INSERT OR IGNORE INTO favorite_exercises (userId, exerciseId) VALUES (?, ?)").run(userId, exerciseId);

    return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { exerciseId } = await req.json();
    db.prepare("DELETE FROM favorite_exercises WHERE userId = ? AND exerciseId = ?").run(userId, exerciseId);

    return NextResponse.json({ ok: true });
}

