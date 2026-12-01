import { NextResponse } from "next/server";

const COOKIE = "session";
const COOKIE_OPTS = {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
};

export function POST() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, "1", COOKIE_OPTS);
    return res;
}

export function DELETE() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, "", { ...COOKIE_OPTS, maxAge: 0 });
    return res;
}