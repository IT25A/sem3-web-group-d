import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import db from "@/lib/db";
import { User } from "@/types/user";

export function GET() {
    const users = db.prepare("SELECT * FROM users").all() as User[];
    return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
    const body = await req.json();
    const { name, email, password, age, weight, height } = body;

    if (!name || !email || !password) {
        return NextResponse.json(
            { error: "name, email, and password are required" },
            { status: 400 }
        );
    }

    const passwordHash = await hash(password, 10);

    try {
        const result = db
            .prepare(
                `INSERT INTO users (name, email, passwordHash, age, weight, height)
                 VALUES (?, ?, ?, ?, ?, ?)`
            )
            .run(name, email, passwordHash, age ?? null, weight ?? null, height ?? null);

        const user = db
            .prepare("SELECT id, name, email, age, weight, height, createdAt FROM users WHERE id = ?")
            .get(result.lastInsertRowid) as Omit<User, "passwordHash">;

        return NextResponse.json(user, { status: 201 });
    } catch (err: unknown) {
        if (
            err instanceof Error &&
            err.message.includes("UNIQUE constraint failed")
        ) {
            return NextResponse.json({ error: "Email already exists" }, { status: 409 });
        }
        throw err;
    }
}