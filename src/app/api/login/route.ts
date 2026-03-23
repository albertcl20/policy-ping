import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "policy-ping-auth";

export async function POST(request: NextRequest) {
  const { password } = await request.json();
  const expected = process.env.APP_PASSWORD?.trim();

  if (!expected) {
    return NextResponse.json({ ok: true });
  }

  if (typeof password !== "string" || password.trim() !== expected) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, expected, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
