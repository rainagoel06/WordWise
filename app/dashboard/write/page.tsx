"use client";

import { useEffect, useRef, useState, Suspense, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Save, CheckCircle2, RefreshCw, Wand2, ArrowLeft, Sparkles, Shuffle } from "lucide-react";
import Link from "next/link";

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

function WriteContent() {
  const searchParams = useSearchParams();
  const paramId = searchParams.get("id");
  const paramPrompt = searchParams.get("prompt");
  const paramMode = searchParams.get("mode");

  const [sessionId, setSessionId] = useState<string | null>(paramId);
  const [title, setTitle] = useState("Untitled Draft");
  const [text, setText] = useState("");
  const [mode, setMode] = useState(paramMode || "creative");
  const [tone, setTone] = useState("friendly");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [stats, setStats] = useState({ accepted: 0, rejected: 0 });
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">("idle");
  const [isPredicting, setIsPredicting] = useState(false);

  // Exclusion lists for session
  const [acceptedList, setAcceptedList] = useState<string[]>([]);
  const [dismissedList, setDismissedList] = useState<string[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastSavedHistoryRef = useRef<string>("");

  // Isolated History Persistence Function — strictly uses committed user text and explicit accepted words.
  // NEVER reads live ghost prediction state or topSuggestion.
  const saveHistoryEntry = useCallback(
    async (
      committedPromptText: string,
      acceptedSuggestionText: string = "",
      actionType: string = "accepted",
      confidenceScore: number = 0.8
    ) => {
      const cleanPrompt = (committedPromptText || "").trim();
      let cleanSuggestion = (acceptedSuggestionText || "").trim();

      if (!cleanPrompt && !cleanSuggestion) return;

      // RULE 1: If committed prompt ends with sentence punctuation (. ! ?),
      // the sentence is finished. Discard any suggestion text to prevent appending live predictions!
      if (/[.!?]\s*$/.test(cleanPrompt)) {
        cleanSuggestion = "";
      }

      // RULE 2: If suggestion contains '.', truncate right at the '.'
      if (cleanSuggestion) {
        const dotIdx = cleanSuggestion.indexOf(".");
        if (dotIdx !== -1) {
          cleanSuggestion = cleanSuggestion.substring(0, dotIdx + 1);
        }
      }

      const sentenceKey = `${cleanPrompt}___${cleanSuggestion}___${actionType}`;
      if (lastSavedHistoryRef.current === sentenceKey) {
        console.log("[History Save] Skipped duplicate persistence:", sentenceKey);
        return;
      }
      lastSavedHistoryRef.current = sentenceKey;

      console.log("[History Save] Persisting committed snapshot to History DB:", {
        prompt_text: cleanPrompt,
        selected_suggestion: cleanSuggestion,
        action: actionType,
        confidence: confidenceScore,
      });

      try {
        const res = await fetch("/api/user/history", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
          body: JSON.stringify({
            prompt_text: cleanPrompt,
            selected_suggestion: cleanSuggestion,
            action: actionType,
            confidence: confidenceScore,
            session_id: sessionId,
          }),
        });

        if (res.ok && typeof window !== "undefined") {
          const fullSavedText = (cleanPrompt + (cleanSuggestion ? " " + cleanSuggestion : "")).trim();
          window.dispatchEvent(
            new CustomEvent("wordwise_notification", {
              detail: {
                id: crypto.randomUUID(),
                title: "Text Saved to History",
                message: `Saved: "${fullSavedText.length > 55 ? fullSavedText.slice(0, 55) + "..." : fullSavedText}"`,
                timestamp: Date.now(),
              },
            })
          );
        }
      } catch (e) {
        console.error("[History Save] Error persisting history entry:", e);
      }
    },
    [sessionId]
  );

  // Load user settings defaults & existing draft if `paramId` exists
  useEffect(() => {
    async function initStudio() {
      try {
        const settingsRes = await fetch("/api/user/settings");
        if (settingsRes.ok) {
          const sData = await settingsRes.json();
          if (sData.settings) {
            if (!paramMode) setMode(sData.settings.default_mode || "creative");
            setTone(sData.settings.default_tone || "friendly");
          }
        }

        if (paramId) {
          const sessionRes = await fetch(`/api/user/writing-sessions?id=${encodeURIComponent(paramId)}`);
          if (sessionRes.ok) {
            const data = await sessionRes.json();
            if (data.session) {
              setSessionId(data.session.id);
              setTitle(data.session.title || "Untitled Draft");
              setText(data.session.content || "");
              if (data.session.mode) setMode(data.session.mode);
              if (data.session.tone) setTone(data.session.tone);
            }
          }
        } else if (paramPrompt) {
          setText(paramPrompt);
        }
      } catch (e) {
        console.error("Failed to initialize studio session:", e);
      }
    }

    initStudio();
  }, [paramId, paramPrompt, paramMode]);

  // Fetch prediction suggestions with AbortController protection
  const fetchPredictions = useCallback(
    async (
      targetText: string,
      targetMode: string,
      targetTone: string,
      acceptedAcc: string[],
      dismissedAcc: string[]
    ) => {
      // Cancel previous pending prediction request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      if (!targetText.trim() || /[.!?]\s*$/.test(targetText.trim())) {
        setSuggestions([]);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsPredicting(true);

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
          // Ensure current text has not completed sentence with '.' while request was in-flight
          if (textareaRef.current && /[.!?]\s*$/.test(textareaRef.current.value.trim())) {
            setSuggestions([]);
          } else {
            setSuggestions(d.suggestions || []);
          }
        }
      } catch (e: unknown) {
        if (e instanceof Error && e.name === "AbortError") {
          // Request cancelled due to newer user action — ignore silently
          return;
        }
        console.error("Prediction fetch error:", e);
      } finally {
        if (abortControllerRef.current === controller) {
          setIsPredicting(false);
        }
      }
    },
    []
  );

  // Auto-predict debounce effect on text, mode, tone change
  useEffect(() => {
    if (!text.trim() || /[.!?]\s*$/.test(text.trim())) {
      setSuggestions([]);
      return;
    }

    const delay = text.endsWith(" ") ? 30 : 120;
    const timer = setTimeout(() => {
      fetchPredictions(text, mode, tone, acceptedList, dismissedList);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [text, mode, tone, acceptedList, dismissedList, fetchPredictions]);

  // Real-time Text Change Handler with Sentence Completion Detection
  const handleTextChange = (newVal: string) => {
    setText(newVal);

    const trimmedVal = newVal.trim();
    if (/[.!?]\s*$/.test(trimmedVal)) {
      // 1. Immediately abort any in-flight prediction fetch
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // 2. Immediately clear live prediction suggestions & ghost text
      setSuggestions([]);
      setIsPredicting(false);

      // 3. Immediately persist History snapshot using committed user text ONLY
      saveHistoryEntry(trimmedVal, "", "sentence_completed", 1.0);
    }
  };

  // Save session function
  const saveSession = async () => {
    if (!text.trim()) return;
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/user/writing-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: sessionId,
          title,
          content: text,
          mode,
          tone,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.session && data.session.id) {
          setSessionId(data.session.id);
        }
        setSaveStatus("saved");
      }
    } catch (err) {
      console.error("Save session error:", err);
      setSaveStatus("idle");
    }
  };

  // Auto-save debounce effect
  useEffect(() => {
    if (!text.trim()) return;
    const saveTimer = setTimeout(() => {
      saveSession();
    }, 1200);

    return () => clearTimeout(saveTimer);
  }, [text, title, mode, tone, sessionId]);

  const topSuggestion = text && !/[.!?]\s*$/.test(text.trim()) ? suggestions[0] : undefined;

  const handleAccept = async (word: string, confidence?: number) => {
    if (!word) return;

    // 1. Compute updated committed text
    const updatedText = text.trimEnd() + " " + word + " ";
    const newAccepted = [...acceptedList, word];

    setAcceptedList(newAccepted);
    setText(updatedText);

    // 2. Check if accepted word or resulting text completes a sentence (. ! ?)
    const endsSentence = /[.!?]\s*$/.test(word.trim()) || /[.!?]\s*$/.test(updatedText.trim());

    if (endsSentence) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setSuggestions([]);
      setIsPredicting(false);

      // Save History ONLY when the sentence is finalized with punctuation (. ! ?)
      const finalizedSentence = updatedText.trim();
      saveHistoryEntry(finalizedSentence, "", "sentence_completed", 1.0);
    } else {
      // Intermediate accepted words are kept as session state — DO NOT create a history row!
      setSuggestions((prev) => prev.filter((s) => s.text !== word));
      fetchPredictions(updatedText, mode, tone, newAccepted, dismissedList);
    }

    setStats((s) => ({ ...s, accepted: s.accepted + 1 }));
    textareaRef.current?.focus();
  };

  const handleDismiss = async () => {
    if (!topSuggestion) return;
    const dismissedWord = topSuggestion.text;
    const newDismissed = [...dismissedList, dismissedWord];

    setDismissedList(newDismissed);
    setSuggestions((prev) => prev.filter((s) => s.text !== dismissedWord));
    setStats((s) => ({ ...s, rejected: s.rejected + 1 }));
  };

  const handleRegenerate = () => {
    fetchPredictions(text, mode, tone, acceptedList, dismissedList);
  };

  const handleSelectDemoPrompt = (prompt: DemoPrompt) => {
    setText(prompt.text);
    setMode(prompt.mode);
    setTone(prompt.tone);
    textareaRef.current?.focus();
    fetchPredictions(prompt.text, prompt.mode, prompt.tone, acceptedList, dismissedList);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const fontStyle = "font-serif text-2xl sm:text-3xl leading-relaxed p-6 sm:p-8 whitespace-pre-wrap break-words";

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brass/20 pb-4">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg border border-brass/20 bg-surface/40 text-warm/70 hover:text-warm hover:border-brass transition-all"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title..."
            className="bg-transparent font-serif text-2xl font-semibold text-warm focus:outline-none focus:border-b border-brass/40 py-1 transition-all w-full"
          />
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-warm/60">
            {saveStatus === "saving" && (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-brass" />
                <span>Saving draft...</span>
              </>
            )}
            {saveStatus === "saved" && (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-brass" />
                <span>Saved securely</span>
              </>
            )}
            {saveStatus === "idle" && (
              <>
                <Save className="h-3.5 w-3.5 text-warm/40" />
                <span>Auto-save ready</span>
              </>
            )}
          </div>

          <button
            onClick={saveSession}
            className="flex items-center gap-1.5 rounded-lg border border-brass/40 bg-brass/10 px-3.5 py-1.5 font-semibold text-brass hover:bg-brass hover:text-obsidian transition-all"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Now</span>
          </button>
        </div>
      </div>

      {/* Editor Controls Bar */}
      <div className="rounded-xl border border-brass/30 bg-surface/80 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-warm/80">
            <span className="text-brass font-medium">Writing Mode</span>
            <select
              value={mode}
              onChange={(e) => {
                const m = e.target.value;
                setMode(m);
                if (typeof window !== "undefined") localStorage.setItem("wordwise_mode", m);
                fetch("/api/user/settings", {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ default_mode: m, default_tone: tone }),
                }).catch(console.error);
              }}
              className="rounded-lg border border-brass/30 bg-obsidian px-3 py-1.5 text-warm focus:border-brass outline-none cursor-pointer"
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
              value={tone}
              onChange={(e) => {
                const t = e.target.value;
                setTone(t);
                if (typeof window !== "undefined") localStorage.setItem("wordwise_tone", t);
                fetch("/api/user/settings", {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ default_mode: mode, default_tone: t }),
                }).catch(console.error);
              }}
              className="rounded-lg border border-brass/30 bg-obsidian px-3 py-1.5 text-warm focus:border-brass outline-none cursor-pointer"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <button
            onClick={handleRegenerate}
            disabled={isPredicting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brass/20 bg-obsidian/60 text-warm/80 hover:text-warm hover:border-brass transition-all"
            title="Regenerate predictive completions"
          >
            <Wand2 className={`h-3.5 w-3.5 text-brass ${isPredicting ? "animate-spin" : ""}`} />
            <span>Regenerate</span>
          </button>
        </div>

        <div className="flex items-center gap-4 text-warm/60">
          <span>{wordCount} words</span>
          <span>{text.length} chars</span>
          <span className="rounded bg-brass/10 border border-brass/20 px-2 py-1 text-brass text-[11px]">
            Tab accepts · Esc dismisses
          </span>
        </div>
      </div>

      {/* Main Interactive Writing Area */}
      <div className="relative rounded-2xl border border-brass/30 bg-surface/50 backdrop-blur-md min-h-[26rem] shadow-2xl overflow-hidden">
        {/* Ghost Text Overlay */}
        <div aria-hidden className={`${fontStyle} absolute inset-0 pointer-events-none text-transparent`}>
          {text}
          {topSuggestion && (
            <span key={topSuggestion.text} className="ghost font-medium transition-opacity duration-150" style={{ WebkitTextFillColor: "rgba(235, 205, 120, 0.65)" }}>
              {text.endsWith(" ") ? "" : " "}
              {topSuggestion.text}
            </span>
          )}
        </div>

        <textarea
          ref={textareaRef}
          value={text}
          placeholder="Start writing freely. WordWise will suggest your next words..."
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab" && topSuggestion) {
              e.preventDefault();
              handleAccept(topSuggestion.text, topSuggestion.confidence);
            }
            if (e.key === "Escape" && topSuggestion) {
              handleDismiss();
            }
          }}
          className={`${fontStyle} relative w-full h-full min-h-[inherit] resize-none bg-transparent text-warm caret-brass outline-none`}
        />
      </div>

      {/* Live Suggestions Chips */}
      <div className="rounded-xl border border-brass/20 bg-surface/40 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-serif text-base text-brass font-medium flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-brass" />
            <span>Suggested Continuations</span>
          </span>
          <span className="text-xs text-warm/50">Accepted: {stats.accepted} · Dismissed: {stats.rejected}</span>
        </div>

        <ul className="flex flex-wrap gap-2.5">
          {suggestions.map((s) => (
            <li key={s.text}>
              <button
                onClick={() => handleAccept(s.text, s.confidence)}
                className="group flex items-center gap-2 rounded-xl border border-brass/30 bg-obsidian/70 px-4 py-2 hover:border-brass hover:bg-brass/10 hover:shadow-lg transition-all text-sm font-medium text-warm"
              >
                <span>{s.text}</span>
                {typeof s.confidence === "number" && s.confidence > 0 && (
                  <span className="rounded-md bg-brass/20 px-1.5 py-0.5 text-xs text-brass group-hover:bg-brass group-hover:text-obsidian transition-colors">
                    {Math.round(s.confidence * 100)}%
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {!suggestions.length && (
          <p className="text-warm/50 text-xs italic">
            {text.trim() ? "No strong prediction available" : "Type a sentence to see context-aware prediction suggestions..."}
          </p>
        )}
      </div>

      {/* Demo Prompts Section at the Bottom */}
      <div className="rounded-xl border border-brass/20 bg-surface/40 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-serif text-base text-brass font-medium flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brass" />
            <span>Try Demo Prompts</span>
          </span>
          <span className="text-xs text-warm/50">Click any prompt to insert into editor</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DEMO_PROMPTS.map((prompt) => (
            <button
              key={prompt.label}
              onClick={() => handleSelectDemoPrompt(prompt)}
              className="group text-left rounded-xl border border-brass/20 bg-obsidian/60 p-3.5 hover:border-brass hover:bg-brass/10 hover:shadow-lg transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-brass group-hover:text-warm transition-colors">
                  {prompt.label}
                </span>
                <span className="rounded bg-brass/10 border border-brass/20 px-2 py-0.5 text-[10px] text-warm/70 uppercase tracking-wider">
                  {prompt.mode}
                </span>
              </div>
              <p className="text-xs text-warm/80 font-serif italic truncate group-hover:text-warm">
                "{prompt.text}"
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function WritePage() {
  return (
    <Suspense fallback={<div className="p-8 text-warm/50 text-xs italic">Loading Writing Studio...</div>}>
      <WriteContent />
    </Suspense>
  );
}
