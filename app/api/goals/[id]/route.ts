import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

const ALLOWED_FIELDS = ["title", "category", "targetValue", "currentValue", "unit", "deadline", "status", "completedAt"];

function getUserId(req: NextRequest): number | null {
    const raw = req.cookies.get("session")?.value;
    const id = raw ? parseInt(raw, 10) : NaN;
    return isNaN(id) ? null : id;
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const result = db
        .prepare("DELETE FROM goals WHERE id = ? AND userId = ?")
        .run(id, userId);

    if (result.changes === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const fields = Object.entries(body).filter(([k]) => ALLOWED_FIELDS.includes(k));

    if (fields.length === 0) {
        return NextResponse.json({ error: "No valid fields" }, { status: 400 });
    }

    const setClauses = fields.map(([k]) => `${k} = ?`).join(", ");
    const values = fields.map(([, v]) => v);

    db.prepare(`UPDATE goals SET ${setClauses} WHERE id = ? AND userId = ?`).run(
        ...values,
        id,
        userId
    );

    const goal = db
        .prepare("SELECT * FROM goals WHERE id = ? AND userId = ?")
        .get(id, userId);
    if (!goal) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(goal);
}