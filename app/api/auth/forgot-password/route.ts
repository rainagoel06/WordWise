import { NextResponse } from "next/server";
import { createPasswordResetToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.email) {
      return NextResponse.json({ error: "Please enter your email address." }, { status: 400 });
    }

    const email = String(body.email).trim();
    const result = createPasswordResetToken(email);

    // Return generic success message even if email not found to prevent user enumeration
    if (!result) {
      return NextResponse.json({
        success: true,
        message: "If an account exists with that email, a password reset link has been issued.",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Password reset link generated successfully.",
      resetToken: result.token,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Password reset request failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
