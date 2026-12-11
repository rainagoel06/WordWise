import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import db from "@/lib/db";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" };

  if (id) {
    const session = db
      .prepare("SELECT * FROM writing_sessions WHERE id = ? AND user_id = ?")
      .get(id, user.id);
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404, headers });
    }
    return NextResponse.json({ session }, { headers });
  }

  const sessions = db
    .prepare("SELECT * FROM writing_sessions WHERE user_id = ? ORDER BY updated_at DESC")
    .all(user.id);

  return NextResponse.json({ sessions }, { headers });
}

export async function POST(req: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

    const { id, title, content, mode, tone } = body;
    const now = Date.now();
    const textContent = String(content || "");
    const wordCount = textContent.trim() ? textContent.trim().split(/\s+/).length : 0;
    const charCount = textContent.length;

    let sessionId = id ? String(id) : null;

    if (sessionId) {
      // Check ownership first
      const existing = db
        .prepare("SELECT * FROM writing_sessions WHERE id = ? AND user_id = ?")
        .get(sessionId, user.id);

      if (existing) {
        db.prepare(`
          UPDATE writing_sessions
          SET title = ?, content = ?, mode = ?, tone = ?, word_count = ?, char_count = ?, updated_at = ?
          WHERE id = ? AND user_id = ?
        `).run(
          title ? String(title).trim() : "Untitled Draft",
          textContent,
          mode || "creative",
          tone || "friendly",
          wordCount,
          charCount,
          now,
          sessionId,
          user.id
        );
      } else {
        sessionId = crypto.randomUUID();
        db.prepare(`
          INSERT INTO writing_sessions (id, user_id, title, content, mode, tone, word_count, char_count, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          sessionId,
          user.id,
          title ? String(title).trim() : "Untitled Draft",
          textContent,
          mode || "creative",
          tone || "friendly",
          wordCount,
          charCount,
          now,
          now
        );
      }
    } else {
      sessionId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO writing_sessions (id, user_id, title, content, mode, tone, word_count, char_count, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sessionId,
        user.id,
        title ? String(title).trim() : "Untitled Draft",
        textContent,
        mode || "creative",
        tone || "friendly",
        wordCount,
        charCount,
        now,
        now
      );
    }

    const saved = db
      .prepare("SELECT * FROM writing_sessions WHERE id = ? AND user_id = ?")
      .get(sessionId, user.id);

    return NextResponse.json({ session: saved });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save writing session.";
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

  if (!id) {
    return NextResponse.json({ error: "Session ID required" }, { status: 400 });
  }

  // Strict ownership check: DELETE WHERE id = ? AND user_id = ?
  const res = db
    .prepare("DELETE FROM writing_sessions WHERE id = ? AND user_id = ?")
    .run(id, user.id);

  if (res.changes === 0) {
    return NextResponse.json({ error: "Session not found or access denied." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
