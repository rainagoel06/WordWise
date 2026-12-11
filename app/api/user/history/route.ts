import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import db from "@/lib/db";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { truncateHistoryText } from "@/lib/predict";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rawHistory = db
    .prepare("SELECT * FROM sentence_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 100")
    .all(user.id) as Array<{
      id: string;
      user_id: string;
      session_id: string | null;
      prompt_text: string;
      selected_suggestion: string;
      action: string;
      confidence: number;
      created_at: number;
    }>;

  const history = rawHistory.map((item) => {
    const cleaned = truncateHistoryText(item.prompt_text, item.selected_suggestion);
    return {
      ...item,
      prompt_text: cleaned.prompt_text,
      selected_suggestion: cleaned.selected_suggestion,
    };
  });

  return NextResponse.json(
    { history },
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
    if (!body || typeof body.prompt_text !== "string" || !body.prompt_text.trim()) {
      return NextResponse.json({ error: "Invalid sentence history payload." }, { status: 400 });
    }

    const { prompt_text, selected_suggestion = "", action, confidence, session_id } = body;
    const cleaned = truncateHistoryText(String(prompt_text), String(selected_suggestion || ""));
    const id = crypto.randomUUID();
    const now = Date.now();

    db.prepare(`
      INSERT INTO sentence_history (id, user_id, session_id, prompt_text, selected_suggestion, action, confidence, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      user.id,
      session_id || null,
      cleaned.prompt_text,
      cleaned.selected_suggestion,
      action || "accepted",
      Number(confidence) || 0,
      now
    );

    const inserted = db
      .prepare("SELECT * FROM sentence_history WHERE id = ? AND user_id = ?")
      .get(id, user.id);

    return NextResponse.json({ item: inserted });
  } catch (err: unknown) {

    const message = err instanceof Error ? err.message : "Failed to record sentence history.";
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
    db.prepare("DELETE FROM sentence_history WHERE user_id = ?").run(user.id);
    return NextResponse.json({ success: true, message: "All history cleared." });
  }

  if (!id) {
    return NextResponse.json({ error: "History ID or 'all' required." }, { status: 400 });
  }

  const res = db
    .prepare("DELETE FROM sentence_history WHERE id = ? AND user_id = ?")
    .run(id, user.id);

  if (res.changes === 0) {
    return NextResponse.json({ error: "History item not found or access denied." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
