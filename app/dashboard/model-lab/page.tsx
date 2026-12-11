"use client";

import { useState } from "react";
import { Cpu, ArrowRight, Zap, CheckCircle2 } from "lucide-react";

type Row = { model: string; text: string; confidence: number; ms: number };

export default function LabPage() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function runComparison() {
    if (!text.trim()) return;
    setBusy(true);
    setErr("");

    try {
      const out: Row[] = [];
      for (const model of ["ngram", "lstm", "transformer"]) {
        const r = await fetch("/api/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, model, mode: "creative", tone: "friendly", n: 1 }),
        });
        if (!r.ok) throw new Error("Prediction request failed.");
        const d = await r.json();
        const s = d.suggestions[0];
        out.push({ model, text: s?.text ?? "—", confidence: s?.confidence ?? 0, ms: d.ms });
      }
      setRows(out);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-brass/30 bg-surface/60 p-6 sm:p-8 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-3 text-brass text-sm font-semibold mb-2">
          <Cpu className="h-5 w-5" />
          <span>Prediction Architecture Lab</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-warm">
          Model Comparison Laboratory
        </h1>
        <p className="mt-2 text-sm text-warm/70 max-w-2xl leading-relaxed">
          Compare prediction output, response latency, and confidence scores between n-gram, LSTM, and transformer architectures.
        </p>
      </div>

      {/* Input Form */}
      <div className="rounded-xl border border-brass/20 bg-surface/40 p-6 space-y-4 shadow-md">
        <label htmlFor="prompt-text" className="block text-xs font-medium uppercase tracking-wider text-brass">
          Test Phrase Input
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="prompt-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a sentence prompt..."
            className="flex-1 rounded-lg border border-brass/30 bg-obsidian/90 px-4 py-3 text-sm text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
          />
          <button
            onClick={runComparison}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-lg bg-ember px-6 py-3 text-sm font-semibold text-warm hover:bg-ember/80 transition-all shadow-md disabled:opacity-50"
          >
            <span>{busy ? "Evaluating Models..." : "Compare Models"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {err && <p role="alert" className="text-xs text-ember">{err}</p>}
      </div>

      {/* Results Table */}
      {rows.length > 0 && (
        <div className="rounded-xl border border-brass/30 bg-surface/60 overflow-hidden shadow-xl">
          <div className="p-5 border-b border-brass/20 flex items-center justify-between">
            <h2 className="font-serif text-xl font-medium text-warm flex items-center gap-2">
              <Zap className="h-4 w-4 text-brass" />
              <span>Comparative Predictions</span>
            </h2>
            <span className="text-xs text-warm/50">3 Models Evaluated</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-brass/20 bg-obsidian/60 text-brass uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Model Architecture</th>
                  <th className="px-6 py-3.5">Predicted Next Word</th>
                  <th className="px-6 py-3.5">Confidence Score</th>
                  <th className="px-6 py-3.5">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brass/10">
                {rows.map((r) => (
                  <tr key={r.model} className="hover:bg-surface/80 transition-colors">
                    <td className="px-6 py-4 font-serif text-sm font-medium text-warm uppercase tracking-wide">
                      {r.model}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-ember font-mono">
                      {r.text !== "—" ? r.text : "No strong prediction available"}
                    </td>
                    <td className="px-6 py-4 text-warm">
                      {typeof r.confidence === "number" && r.confidence > 0 ? (
                        <span className="rounded bg-brass/20 px-2 py-1 text-brass font-medium">
                          {Math.round(r.confidence * 100)}%
                        </span>
                      ) : (
                        <span className="text-warm/40 italic">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-warm/70">
                      {r.ms} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Educational Explanation */}
      <div className="rounded-2xl border border-brass/20 bg-surface/30 p-6 sm:p-8 space-y-4">
        <h3 className="font-serif text-xl text-warm flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-brass" />
          <span>How Model Architectures Differ</span>
        </h3>
        <div className="grid md:grid-cols-3 gap-6 text-xs text-warm/70 leading-relaxed">
          <div className="rounded-xl border border-brass/10 bg-obsidian/40 p-4 space-y-2">
            <strong className="text-brass font-serif text-sm block">N-Gram Model</strong>
            <p>Counts statistical frequency of word sequences in immediate context window. Extremely fast and lightweight.</p>
          </div>

          <div className="rounded-xl border border-brass/10 bg-obsidian/40 p-4 space-y-2">
            <strong className="text-brass font-serif text-sm block">LSTM Neural Net</strong>
            <p>Recurrent network carrying hidden memory states over long paragraph sequences to track syntactic dependencies.</p>
          </div>

          <div className="rounded-xl border border-brass/10 bg-obsidian/40 p-4 space-y-2">
            <strong className="text-brass font-serif text-sm block">Transformer Model</strong>
            <p>Uses multi-head self-attention mechanisms to weigh all previous words simultaneously for maximum contextual relevance.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
