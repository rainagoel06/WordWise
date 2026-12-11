"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Sparkles, Shuffle } from "lucide-react";

type Suggestion = { text: string; confidence?: number };
const MODES = ["creative", "casual", "professional", "academic", "email", "social"];
const TONES = ["friendly", "formal", "professional", "creative", "concise"];

type DemoPrompt = {
  category: string;
  mode: string;
  tone: string;
  label: string;
  text: string;
};

const DEMO_PROMPTS: DemoPrompt[] = [
  {
    category: "Creative",
    mode: "creative",
    tone: "friendly",
    label: "Fiction Opening",
    text: "The evening sky was turning into a quiet shade of indigo when ",
  },
  {
    category: "Professional",
    mode: "professional",
    tone: "professional",
    label: "Business Proposal",
    text: "We are pleased to announce our strategic initiative to ",
  },
  {
    category: "Academic",
    mode: "academic",
    tone: "formal",
    label: "Research Paper",
    text: "Recent empirical findings on deep generative models demonstrate that ",
  },
];

export default function Editor({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const [text, setText] = useState(initial);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [mode, setMode] = useState("creative");
  const [tone, setTone] = useState("friendly");
  const [stats, setStats] = useState({ shown: 0, accepted: 0, rejected: 0 });

  const [acceptedList, setAcceptedList] = useState<string[]>([]);
  const [dismissedList, setDismissedList] = useState<string[]>([]);

  const ref = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchPredictions = useCallback(
    async (
      targetText: string,
      targetMode: string,
      targetTone: string,
      acceptedAcc: string[],
      dismissedAcc: string[]
    ) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      if (!targetText.trim() || /[.!?]\s*$/.test(targetText.trim())) {
        setSuggestions([]);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const r = await fetch("/api/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: targetText,
            mode: targetMode,
            tone: targetTone,
            model: "groq",
            n: 4,
            accepted: acceptedAcc,
            dismissed: dismissedAcc,
          }),
          signal: controller.signal,
        });

        if (r.ok) {
          const d = await r.json();
          setSuggestions(d.suggestions || []);
          setStats((s) => ({ ...s, shown: s.shown + (d.suggestions?.length || 0) }));
        }
      } catch (e: unknown) {
        if (e instanceof Error && e.name === "AbortError") {
          return;
        }
        console.error("Editor prediction fetch error:", e);
      }
    },
    []
  );

  useEffect(() => {
    if (!text.trim() || /[.!?]\s*$/.test(text.trim())) {
      setSuggestions([]);
      return;
    }

    const delay = text.endsWith(" ") ? 30 : 120;
    const timer = setTimeout(() => {
      fetchPredictions(text, mode, tone, acceptedList, dismissedList);
    }, delay);

    return () => clearTimeout(timer);
  }, [text, mode, tone, acceptedList, dismissedList, fetchPredictions]);

  const topSuggestion = text && !/[.!?]\s*$/.test(text.trim()) ? suggestions[0] : undefined;

  const accept = (w: string) => {
    if (!w) return;
    const newText = text.trimEnd() + " " + w + " ";
    const newAccepted = [...acceptedList, w];

    setAcceptedList(newAccepted);
    setText(newText);
    setSuggestions((prev) => prev.filter((s) => s.text !== w));
    setStats((s) => ({ ...s, accepted: s.accepted + 1 }));
    ref.current?.focus();

    fetchPredictions(newText, mode, tone, newAccepted, dismissedList);
  };

  const dismiss = () => {
    if (!topSuggestion) return;
    const dismissedWord = topSuggestion.text;
    const newDismissed = [...dismissedList, dismissedWord];

    setDismissedList(newDismissed);
    setSuggestions((prev) => prev.filter((s) => s.text !== dismissedWord));
    setStats((s) => ({ ...s, rejected: s.rejected + 1 }));
  };

  const selectDemoPrompt = (prompt: DemoPrompt) => {
    setText(prompt.text);
    setMode(prompt.mode);
    setTone(prompt.tone);
    ref.current?.focus();
    fetchPredictions(prompt.text, prompt.mode, prompt.tone, acceptedList, dismissedList);
  };

  const clear = () => {
    setText("");
    setSuggestions([]);
    ref.current?.focus();
  };

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const rate = stats.accepted + stats.rejected ? Math.round((100 * stats.accepted) / (stats.accepted + stats.rejected)) : 0;
  const font = "font-serif text-xl sm:text-2xl leading-relaxed p-6 whitespace-pre-wrap break-words";

  return (
    <div id="editor-canvas" className="rounded-xl border border-brass/30 bg-surface/80 backdrop-blur shadow-2xl overflow-hidden transition-all duration-300 space-y-0">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brass/20 bg-obsidian/60 px-5 py-3 text-xs tracking-wide">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-warm/80">
            <span className="text-brass font-medium">Mode</span>
            <select
              className="rounded border border-brass/30 bg-obsidian px-2 py-1 text-warm focus:border-brass outline-none cursor-pointer"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-warm/80">
            <span className="text-brass font-medium">Tone</span>
            <select
              className="rounded border border-brass/30 bg-obsidian px-2 py-1 text-warm focus:border-brass outline-none cursor-pointer"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-block rounded bg-brass/10 px-2 py-1 border border-brass/20 text-brass text-[11px]">
            Tab to accept · Esc to dismiss
          </span>
          {text && (
            <button
              onClick={clear}
              className="text-warm/60 hover:text-ember transition-colors underline text-xs"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className={`relative ${compact ? "min-h-[12rem]" : "min-h-[20rem]"} bg-obsidian/90`}>
        <div aria-hidden className={`${font} absolute inset-0 pointer-events-none text-transparent`}>
          {text}
          {topSuggestion && (
            <span key={topSuggestion.text} className="ghost font-medium transition-opacity duration-150" style={{ WebkitTextFillColor: "rgba(235, 205, 120, 0.65)" }}>
              {text.endsWith(" ") ? "" : " "}
              {topSuggestion.text}
            </span>
          )}
        </div>
        <textarea
          ref={ref}
          value={text}
          placeholder="Start typing your story or ideas here…"
          aria-label="Writing canvas"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab" && topSuggestion) {
              e.preventDefault();
              accept(topSuggestion.text);
            }
            if (e.key === "Escape" && topSuggestion) {
              dismiss();
            }
          }}
          className={`${font} relative w-full h-full min-h-[inherit] resize-none bg-transparent text-warm caret-brass outline-none`}
        />
      </div>

      {/* Suggestions and Stats Bar */}
      <div className="border-t border-brass/20 bg-surface/40 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="font-serif text-base text-brass font-medium">Suggested Continuations</span>
          <span className="text-xs text-warm/50">{words} words · {chars} chars</span>
        </div>

        <ul className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <li key={s.text}>
              <button
                onClick={() => accept(s.text)}
                className="group flex items-center gap-2 rounded-lg border border-brass/30 bg-obsidian/50 px-3.5 py-2 hover:border-brass hover:bg-brass/10 hover:shadow-lg transition-all text-sm font-medium text-warm"
              >
                <span>{s.text}</span>
                {typeof s.confidence === "number" && s.confidence > 0 && (
                  <span className="rounded bg-brass/20 px-1.5 py-0.5 text-xs text-brass group-hover:bg-brass group-hover:text-obsidian transition-colors">
                    {Math.round(s.confidence * 100)}%
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {!suggestions.length && (
          <p className="text-warm/50 text-sm italic py-1">
            {text.trim() ? "No strong prediction available" : "Type to see WordWise generate context-aware sentence completions..."}
          </p>
        )}

        <div className="mt-4 pt-3 border-t border-brass/10 flex flex-wrap items-center justify-between text-xs text-warm/60 gap-2">
          <span>Press <kbd className="rounded bg-brass/20 px-1.5 py-0.5 text-brass">Tab</kbd> to insert top completion or click any chip above.</span>
          <div className="flex items-center gap-4 text-warm/70">
            <span>Accepted: <strong className="text-brass">{stats.accepted}</strong></span>
            <span>Dismissed: <strong className="text-warm/50">{stats.rejected}</strong></span>
            {stats.accepted + stats.rejected > 0 && (
              <span>Rate: <strong className="text-ember">{rate}%</strong></span>
            )}
          </div>
        </div>
      </div>

      {/* Demo Prompts Section */}
      <div className="border-t border-brass/20 bg-surface/30 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between mb-3">
          <span className="font-serif text-sm text-brass font-medium flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brass" />
            <span>Try Demo Prompts</span>
          </span>
          <span className="text-xs text-warm/50">Click a prompt to load into canvas</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DEMO_PROMPTS.map((prompt) => (
            <button
              key={prompt.label}
              onClick={() => selectDemoPrompt(prompt)}
              className="group text-left rounded-lg border border-brass/20 bg-obsidian/60 p-3 hover:border-brass hover:bg-brass/10 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-brass group-hover:text-warm transition-colors">
                  {prompt.label}
                </span>
                <span className="text-[10px] text-warm/50 uppercase tracking-wider">{prompt.mode}</span>
              </div>
              <p className="text-xs text-warm/80 font-serif italic truncate">"{prompt.text}"</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
