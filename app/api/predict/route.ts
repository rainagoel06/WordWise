import { NextResponse } from "next/server";
import { predictServer, type Model } from "@/lib/predict";

const MODELS = ["ngram", "lstm", "transformer", "groq"];

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b.text !== "string" || b.text.length > 100000) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  if (!b.text.trim() || /[.!?]\s*$/.test(b.text.trim())) {
    return NextResponse.json({ suggestions: [], ms: 0 });
  }

  const model = (MODELS.includes(b.model) ? b.model : "groq") as Model;
  const n = Math.min(Math.max(Number(b.n) || 4, 1), 6);
  const accepted = Array.isArray(b.accepted) ? b.accepted : [];
  const dismissed = Array.isArray(b.dismissed) ? b.dismissed : [];

  const t0 = performance.now();
  const suggestions = await predictServer({
    text: b.text,
    mode: String(b.mode ?? "casual"),
    tone: String(b.tone ?? "friendly"),
    model,
    n,
    accepted,
    dismissed,
  });

  return NextResponse.json({
    suggestions,
    ms: Math.round((performance.now() - t0) * 100) / 100,
  });
}
