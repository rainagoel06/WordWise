import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import db from "@/lib/db";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const favorites = db
    .prepare("SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id);

  return NextResponse.json(
    { favorites },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
  );
}

export async function POST(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.sentence || !String(body.sentence).trim()) {
      return NextResponse.json({ error: "Sentence text is required." }, { status: 400 });
    }

    const { sentence, mode, tone, note } = body;
    const cleanSentence = String(sentence).trim();

    // Check if sentence already in favorites to prevent duplicate entries
    const existing = db
      .prepare("SELECT * FROM favorites WHERE user_id = ? AND sentence = ?")
      .get(user.id, cleanSentence);

    if (existing) {
      return NextResponse.json({ favorite: existing, message: "Already in favorites." });
    }

    const id = crypto.randomUUID();
    const now = Date.now();

    db.prepare(`
      INSERT INTO favorites (id, user_id, sentence, mode, tone, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.id, cleanSentence, mode || "creative", tone || "friendly", note || null, now);

    const inserted = db
      .prepare("SELECT * FROM favorites WHERE id = ? AND user_id = ?")
      .get(id, user.id);

    return NextResponse.json({ favorite: inserted, success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to add favorite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id === "all") {
    db.prepare("DELETE FROM favorites WHERE user_id = ?").run(user.id);
    return NextResponse.json({ success: true, message: "All favorites cleared." });
  }

  if (!id) {
    return NextResponse.json({ error: "Favorite ID required." }, { status: 400 });
  }

  const res = db
    .prepare("DELETE FROM favorites WHERE id = ? AND user_id = ?")
    .run(id, user.id);

  if (res.changes === 0) {
    return NextResponse.json({ error: "Favorite item not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
