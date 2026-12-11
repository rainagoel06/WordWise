import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, getUserSettings, updateUserSettings, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = getUserSettings(user.id);
  return NextResponse.json(
    { settings },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
  );
}

export async function PUT(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

    const updated = updateUserSettings(user.id, {
      default_mode: body.default_mode,
      default_tone: body.default_tone,
      auto_suggest: typeof body.auto_suggest === "boolean" ? body.auto_suggest : undefined,
      privacy_mode: typeof body.privacy_mode === "boolean" ? body.privacy_mode : undefined,
    });

    return NextResponse.json({ settings: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
