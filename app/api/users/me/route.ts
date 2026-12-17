import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { User } from "@/types/user";

function getUserId(req: NextRequest): number | null {
    const raw = req.cookies.get("session")?.value;
    const id = raw ? parseInt(raw, 10) : NaN;
    return isNaN(id) ? null : id;
}

export function GET(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = db
        .prepare("SELECT id, name, email, age, weight, height, avatarUrl, createdAt FROM users WHERE id = ?")
        .get(userId) as Omit<User, "passwordHash"> | undefined;

    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json(user);
}

export async function PATCH(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const allowed = ["name", "email", "age", "weight", "height", "avatarUrl"] as const;

    const updates: Record<string, unknown> = {};
    for (const key of allowed) {
        if (key in body) updates[key] = body[key];
    }

    if (Object.keys(updates).length === 0) {
        return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const setClause = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
    const values = [...Object.values(updates), userId];

    db.prepare(`UPDATE users SET ${setClause} WHERE id = ?`).run(...values);

    const user = db
        .prepare("SELECT id, name, email, age, weight, height, avatarUrl, createdAt FROM users WHERE id = ?")
        .get(userId) as Omit<User, "passwordHash">;

    return NextResponse.json(user);
}

export function DELETE(req: NextRequest) {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    db.prepare("DELETE FROM users WHERE id = ?").run(userId);

    const res = NextResponse.json({ ok: true });
    res.cookies.set("session", "", { httpOnly: true, path: "/", maxAge: 0 });
    return res;
}