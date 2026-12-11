import { NextResponse } from "next/server";
import { handleGoogleAuth, createSession, toPublicUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.email || !body.name) {
      return NextResponse.json({ error: "Missing required Google user profile data." }, { status: 400 });
    }

    const { email, name, picture } = body;

    const user = await handleGoogleAuth({
      email: String(email).trim(),
      name: String(name).trim(),
      image: picture ? String(picture) : undefined,
    });

    const { token, expiresAt } = await createSession(user.id);

    const response = NextResponse.json({
      success: true,
      user: toPublicUser(user),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(expiresAt),
      path: "/",
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Google authentication failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
