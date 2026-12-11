import { NextResponse } from "next/server";
import { resetPasswordWithToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.token || !body.newPassword) {
      return NextResponse.json({ error: "Reset token and new password are required." }, { status: 400 });
    }

    const { token, newPassword } = body;

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters long." }, { status: 400 });
    }

    const success = await resetPasswordWithToken(String(token), newPassword);
    if (!success) {
      return NextResponse.json(
        { error: "Invalid or expired password reset token. Please request a new reset link." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Password reset failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
