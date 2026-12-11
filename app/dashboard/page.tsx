"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import {
  FileText,
  Clock,
  Sparkles,
  Star,
  ArrowRight,
  MoreVertical,
  Lightbulb,
  Sliders,
  Feather,
  CheckCircle2,
} from "lucide-react";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

type Draft = {
  id: string;
  title: string;
  content: string;
  mode: string;
  tone: string;
  word_count: number;
  updated_at: number;
};

const MODES = ["creative", "casual", "professional", "academic", "email", "social"];
const TONES = ["friendly", "formal", "professional", "creative", "concise", "warm"];

export default function DashboardOverviewPage() {
  const router = useRouter();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [mode, setMode] = useState("creative");
  const [tone, setTone] = useState("warm");
  const [loading, setLoading] = useState(true);
  const [saveToast, setSaveToast] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const [userRes, draftsRes, settingsRes, historyRes] = await Promise.all([
        fetch("/api/user/profile", { headers: { "Cache-Control": "no-store, no-cache" } }),
        fetch("/api/user/writing-sessions", { headers: { "Cache-Control": "no-store, no-cache" } }),
        fetch("/api/user/settings", { headers: { "Cache-Control": "no-store, no-cache" } }),
        fetch("/api/user/history", { headers: { "Cache-Control": "no-store, no-cache" } }),
      ]);

      if (userRes.ok) {
        const userData = await userRes.json();
        setUser(userData.user);
      }

      if (draftsRes.ok) {
        const draftsData = await draftsRes.json();
        setDrafts(draftsData.sessions || []);
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.settings) {
          const m = settingsData.settings.default_mode || "creative";
          const t = settingsData.settings.default_tone || "warm";
          setMode(m);
          setTone(t);
          if (typeof window !== "undefined") {
            localStorage.setItem("wordwise_mode", m);
            localStorage.setItem("wordwise_tone", t);
          }
        }
      }

      if (historyRes.ok) {
        const historyData = await historyRes.json();
        const items = historyData.history || [];
        setHistoryCount(items.length);
      }
    } catch (e) {
      console.error("Failed to load real-time user dashboard data:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();

    // Real-time automatic polling every 3 seconds
    const interval = setInterval(() => {
      loadDashboardData();
    }, 3000);

    const handleRealtimeSync = () => loadDashboardData();
    window.addEventListener("focus", handleRealtimeSync);
    window.addEventListener("wordwise_notification", handleRealtimeSync);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleRealtimeSync);
      window.removeEventListener("wordwise_notification", handleRealtimeSync);
    };
  }, [loadDashboardData]);

  // Real-time Mode Change Handler
  const handleModeChange = async (newMode: string) => {
    setMode(newMode);
    if (typeof window !== "undefined") {
      localStorage.setItem("wordwise_mode", newMode);
    }

    try {
      await fetch("/api/user/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ default_mode: newMode, default_tone: tone }),
      });
      triggerToast();
    } catch (err) {
      console.error("Failed to update mode setting:", err);
    }
  };

  // Real-time Tone Change Handler
  const handleToneChange = async (newTone: string) => {
    setTone(newTone);
    if (typeof window !== "undefined") {
      localStorage.setItem("wordwise_tone", newTone);
    }

    try {
      await fetch("/api/user/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ default_mode: mode, default_tone: newTone }),
      });
      triggerToast();
    } catch (err) {
      console.error("Failed to update tone setting:", err);
    }
  };

  const triggerToast = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const userFirstName = user?.name ? user.name.split(" ")[0] : "Raina";

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "GOOD MORNING";
    if (hour < 18) return "GOOD AFTERNOON";
    return "GOOD EVENING";
  };

  return (
    <div className="w-full space-y-8">
      {/* Real-time Settings Toast Notification */}
      {saveToast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-brass/20 border border-brass/40 px-4 py-2.5 text-xs text-brass flex items-center gap-2 shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 text-brass" />
          <span>Preference updated in real-time</span>
        </div>
      )}

      {/* 1. Header Greeting Section (Full Width) */}
      <div className="relative rounded-2xl p-6 sm:p-8 overflow-hidden flex flex-col justify-end min-h-[160px] w-full shadow-xl">
        {/* Subtle Ambient Vignette */}
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/90 to-transparent z-10 pointer-events-none" />
        
        {/* Header Cozy Background Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cozy_writing_desk.jpg"
          alt="Cozy Desk"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-30 z-0 pointer-events-none"
        />

        <div className="relative z-20 space-y-1.5">
          <span className="text-[11px] font-semibold text-brass tracking-widest uppercase block">
            {getGreeting()},
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-warm flex items-center gap-3">
            <span>{userFirstName}</span>
            <span className="text-brass/70 font-sans font-light tracking-widest text-2xl sm:text-3xl">~</span>
          </h1>
          <p className="text-sm text-warm/70 max-w-xl leading-relaxed pt-1">
            Your ideas matter. Let&apos;s turn them into something great.
          </p>
        </div>
      </div>

      {/* 2. Metrics Summary Bar (Real-Time Dynamic Stats Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
        <div className="rounded-xl border border-brass/20 bg-surface/40 p-4 shadow-md space-y-2">
          <div className="h-7 w-7 rounded-lg bg-brass/10 border border-brass/20 text-brass flex items-center justify-center">
            <FileText className="h-4 w-4" />
          </div>
          <div className="font-serif text-2xl font-bold text-warm">
            {loading ? "..." : drafts.length}
          </div>
          <div className="text-[11px] text-warm/50 font-sans">Total Documents</div>
        </div>

        <div className="rounded-xl border border-brass/20 bg-surface/40 p-4 shadow-md space-y-2">
          <div className="h-7 w-7 rounded-lg bg-brass/10 border border-brass/20 text-brass flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="font-serif text-2xl font-bold text-brass">
            {loading ? "..." : historyCount}
          </div>
          <div className="text-[11px] text-warm/50 font-sans">Suggestions Accepted</div>
        </div>

        <div className="rounded-xl border border-brass/20 bg-surface/40 p-4 shadow-md space-y-2">
          <div className="h-7 w-7 rounded-lg bg-brass/10 border border-brass/20 text-brass flex items-center justify-center">
            <Clock className="h-4 w-4" />
          </div>
          <div className="font-serif text-2xl font-bold text-warm">
            {loading ? "..." : drafts.length}
          </div>
          <div className="text-[11px] text-warm/50 font-sans">Writing Sessions</div>
        </div>

        <div className="rounded-xl border border-brass/20 bg-surface/40 p-4 shadow-md space-y-2">
          <div className="h-7 w-7 rounded-lg bg-brass/10 border border-brass/20 text-brass flex items-center justify-center">
            <Star className="h-4 w-4" />
          </div>
          <div className="font-serif text-base font-semibold text-warm">Keep going</div>
          <div className="text-[11px] text-warm/50 font-sans">Great ideas take time.</div>
        </div>
      </div>

      {/* 3. Bottom Grid: Recent Documents (Left) + Controls & Inspiration (Right) */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Recent Documents Section */}
        <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-brass/20 bg-surface/40 p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-brass/15 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-brass" />
              <h3 className="font-serif text-lg font-medium text-warm">Recent Documents</h3>
            </div>
            <Link href="/dashboard/history" className="text-xs text-brass hover:underline flex items-center gap-1 font-medium">
              <span>View all</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {drafts.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-warm/50">No documents created yet.</p>
              <Link
                href="/dashboard/write"
                className="inline-flex items-center gap-1.5 rounded-lg border border-brass/40 bg-brass/10 px-3.5 py-1.5 text-xs font-semibold text-brass hover:bg-brass hover:text-obsidian transition-all"
              >
                <Feather className="h-3.5 w-3.5" />
                <span>Start Writing</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-brass/10">
              {drafts.slice(0, 4).map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => router.push(`/dashboard/write?id=${doc.id}`)}
                  className="py-3 px-2 flex items-center justify-between hover:bg-surface/60 rounded-xl transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-obsidian border border-brass/20 flex items-center justify-center text-brass shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-warm truncate group-hover:text-brass transition-colors">
                        {doc.title || "Untitled Draft"}
                      </h4>
                      <span className="text-[10px] text-warm/50 block font-sans">
                        Last edited {typeof doc.updated_at === "number" ? new Date(doc.updated_at).toLocaleDateString() : "recently"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="rounded-full bg-obsidian border border-brass/20 px-2.5 py-0.5 text-[10px] text-warm/70 capitalize">
                      {doc.mode || "Creative"}
                    </span>
                    <button className="text-warm/40 hover:text-warm p-1">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Controls & Inspiration Panel (Positioned alongside Recent Documents) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-5">
          {/* Widget 1: Writing Mode */}
          <div className="rounded-xl border border-brass/20 bg-surface/50 p-4 space-y-2 shadow-lg">
            <label className="flex items-center gap-2 text-xs font-semibold text-warm/80">
              <Sliders className="h-3.5 w-3.5 text-brass" />
              <span>Writing Mode</span>
            </label>
            <select
              value={mode}
              onChange={(e) => handleModeChange(e.target.value)}
              className="w-full rounded-lg border border-brass/30 bg-obsidian px-3 py-2 text-xs text-warm capitalize focus:border-brass outline-none cursor-pointer transition-colors"
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Widget 2: Tone */}
          <div className="rounded-xl border border-brass/20 bg-surface/50 p-4 space-y-2 shadow-lg">
            <label className="flex items-center gap-2 text-xs font-semibold text-warm/80">
              <Feather className="h-3.5 w-3.5 text-brass" />
              <span>Tone</span>
            </label>
            <select
              value={tone}
              onChange={(e) => handleToneChange(e.target.value)}
              className="w-full rounded-lg border border-brass/30 bg-obsidian px-3 py-2 text-xs text-warm capitalize focus:border-brass outline-none cursor-pointer transition-colors"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Widget 3: A Little Inspiration Card */}
          <div className="rounded-xl border border-brass/20 bg-surface/40 p-5 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 text-brass text-xs font-semibold uppercase tracking-wider">
              <Lightbulb className="h-4 w-4 text-brass" />
              <span>A little inspiration</span>
            </div>
            <p className="font-serif italic text-warm/80 text-xs leading-relaxed">
              &quot;Good writing isn&apos;t about having the right words, but about finding the right ones at the right time.&quot;
            </p>
            <div className="h-0.5 w-8 bg-brass/40" />
          </div>
        </div>
      </div>
    </div>
  );
}
