import { NextResponse } from "next/server";
import { createUser, createSession, createVerificationToken, toPublicUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" };

  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400, headers });
    }

    const { email, password, confirmPassword, name } = body;

    const cleanName = String(name || "").trim();
    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json({ error: "Please enter your full name (at least 2 characters)." }, { status: 400, headers });
    }

    const cleanEmail = String(email || "").trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400, headers });
    }

    const passStr = String(password || "");
    if (!passStr || passStr.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters long." }, { status: 400, headers });
    }

    const confirmPassStr = String(confirmPassword || "");
    if (passStr !== confirmPassStr) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400, headers });
    }

    const user = await createUser({
      email: cleanEmail,
      password: passStr,
      name: cleanName,
    });

    const { token, expiresAt } = await createSession(user.id);
    const verificationToken = createVerificationToken(user.id, user.email);

    const response = NextResponse.json(
      {
        success: true,
        user: toPublicUser(user),
        verificationToken,
      },
      { headers }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(expiresAt),
      path: "/",
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred during signup.";
    return NextResponse.json({ error: message }, { status: 400, headers });
  }
}
