import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const success = verifyEmailToken(String(body.token));
    if (!success) {
      return NextResponse.json(
        { error: "Invalid or expired verification token." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Email address verified successfully!",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Email verification failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
