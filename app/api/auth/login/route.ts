import { NextRequest, NextResponse } from "next/server";
import { compare } from "bcryptjs";
import db from "@/lib/db";
import { User } from "@/types/user";

export async function POST(req: NextRequest) {
    const { email, password } = await req.json();

    if (!email || !password) {
        return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = db
        .prepare("SELECT * FROM users WHERE email = ?")
        .get(email) as User | undefined;

    if (!user) {
        return NextResponse.json({ error: "No account found with that email" }, { status: 401 });
    }

    const valid = await compare(password, user.passwordHash);
    if (!valid) {
        return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set("session", String(user.id), {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
    });
    return res;
}