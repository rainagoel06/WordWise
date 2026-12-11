import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, changeUserPassword, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.currentPassword || !body.newPassword) {
      return NextResponse.json({ error: "Current password and new password are required." }, { status: 400 });
    }

    const { currentPassword, newPassword } = body;
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json({ error: "New password must be at least 6 characters long." }, { status: 400 });
    }

    await changeUserPassword(user.id, String(currentPassword), String(newPassword));

    return NextResponse.json({ success: true, message: "Password updated successfully." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to change password.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
