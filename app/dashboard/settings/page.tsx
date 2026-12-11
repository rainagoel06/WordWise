"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Sliders,
  ShieldCheck,
  CheckCircle2,
  Save,
  LogOut,
  Mail,
  Calendar,
  AlertTriangle,
  Sparkles,
  BadgeCheck,
} from "lucide-react";

type PublicUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  email_verified: boolean;
  provider: string;
  created_at: number;
};

type SettingsData = {
  default_mode: string;
  default_tone: string;
  auto_suggest: boolean;
  privacy_mode: boolean;
};

export default function SettingsPage() {
  const router = useRouter();

  const [user, setUser] = useState<PublicUser | null>(null);
  const [name, setName] = useState("");

  const [settings, setSettings] = useState<SettingsData>({
    default_mode: "creative",
    default_tone: "friendly",
    auto_suggest: true,
    privacy_mode: true,
  });

  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [settingsMsg, setSettingsMsg] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [userRes, settingsRes] = await Promise.all([
          fetch("/api/user/profile"),
          fetch("/api/user/settings"),
        ]);

        if (userRes.ok) {
          const userData = await userRes.json();
          setUser(userData.user);
          setName(userData.user.name);
        }

        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setSettings(settingsData.settings);
        }
      } catch (e) {
        console.error("Failed to load settings:", e);
      }
    }
    loadData();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile.");

      setUser(data.user);
      setProfileMsg("Profile updated successfully.");
    } catch (err: unknown) {
      setProfileErr(err instanceof Error ? err.message : "Profile update error.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg("");

    try {
      const res = await fetch("/api/user/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        setSettingsMsg("Writing preferences saved successfully.");
      }
    } catch (err) {
      console.error("Settings save error:", err);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
      }
      window.location.href = "/";
    } catch (err) {
      console.error("Logout error:", err);
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-2xl border border-brass/30 bg-surface/60 p-6 sm:p-8 backdrop-blur-md shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-brass/5 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 text-brass text-xs uppercase tracking-widest font-semibold mb-2">
          <Sliders className="h-4 w-4 text-brass" />
          <span>Account & Control Center</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-warm">
          Settings & Profile
        </h1>
        <p className="mt-1.5 text-sm text-warm/70 max-w-2xl leading-relaxed">
          Manage your personal profile, customize studio preferences, and manage active sessions.
        </p>
      </div>

      {/* SECTION 1: PERSONAL PROFILE */}
      <div className="rounded-2xl border border-brass/20 bg-surface/40 p-6 sm:p-8 space-y-6 shadow-lg">
        {/* User Hero Identity Summary */}
        <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-xl border border-brass/20 bg-gradient-to-r from-surface/80 via-surface/60 to-obsidian">
          <div className="relative h-20 w-20 rounded-full ring-2 ring-brass/60 ring-offset-2 ring-offset-obsidian overflow-hidden bg-surface flex items-center justify-center text-brass shrink-0 shadow-2xl">
            <User className="h-10 w-10 text-brass" />
          </div>

          <div className="space-y-1 text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="font-serif text-2xl font-semibold text-warm truncate">{name || "Writer"}</h2>
              {user?.email_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brass/15 border border-brass/30 px-2.5 py-0.5 text-[11px] font-medium text-brass">
                  <BadgeCheck className="h-3.5 w-3.5 text-brass" />
                  <span>Verified Account</span>
                </span>
              )}
            </div>
            <p className="text-xs text-warm/70 font-mono truncate">{user?.email || "No email"}</p>
            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] text-warm/50">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-brass" />
                <span>WordWise Author</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-brass" />
                <span>Joined {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "Recently"}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <h3 className="font-serif text-xl font-medium text-warm flex items-center gap-2 border-b border-brass/15 pb-3">
            <User className="h-5 w-5 text-brass" />
            <span>Personal Profile Details</span>
          </h3>

          {profileMsg && (
            <div className="rounded-xl bg-brass/20 border border-brass/40 p-3.5 text-xs text-brass flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          {profileErr && (
            <div role="alert" className="rounded-xl bg-ember/15 border border-ember/40 p-3.5 text-xs text-ember">
              {profileErr}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-wider text-brass font-medium flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name..."
                className="w-full rounded-xl bg-obsidian border border-brass/30 px-4 py-2.5 text-sm text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-wider text-brass font-medium flex items-center gap-1">
                <Mail className="h-3 w-3" />
                <span>Email Address</span>
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full rounded-xl bg-obsidian/50 border border-brass/20 px-4 py-2.5 text-sm text-warm/50 cursor-not-allowed font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ember text-warm text-xs font-semibold hover:bg-ember/80 transition-all shadow-md cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Update Profile</span>
            </button>
          </div>
        </form>

        {/* Account Metadata */}
        <div className="pt-4 border-t border-brass/15">
          <h4 className="font-serif text-base font-medium text-warm flex items-center gap-2 mb-3">
            <ShieldCheck className="h-4 w-4 text-brass" />
            <span>Account Information</span>
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl border border-brass/15 bg-obsidian/50 p-3.5">
              <span className="text-warm/50 text-[10px] uppercase block font-semibold">User ID</span>
              <code className="text-brass font-mono font-medium truncate block mt-1">{user?.id || "—"}</code>
            </div>

            <div className="rounded-xl border border-brass/15 bg-obsidian/50 p-3.5">
              <span className="text-warm/50 text-[10px] uppercase block font-semibold">Auth Provider</span>
              <span className="text-warm font-semibold capitalize block mt-1">{user?.provider || "Email"}</span>
            </div>

            <div className="rounded-xl border border-brass/15 bg-obsidian/50 p-3.5">
              <span className="text-warm/50 text-[10px] uppercase block font-semibold flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>Member Since</span>
              </span>
              <span className="text-warm block mt-1 font-medium">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
              </span>
            </div>

            <div className="rounded-xl border border-brass/15 bg-obsidian/50 p-3.5">
              <span className="text-warm/50 text-[10px] uppercase block font-semibold">Verification</span>
              <span className="text-brass font-semibold block mt-1">
                {user?.email_verified ? "Verified ✓" : "Pending"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: WRITING PREFERENCES */}
      <div className="rounded-2xl border border-brass/20 bg-surface/40 p-6 sm:p-8 space-y-6 shadow-lg">
        <h2 className="font-serif text-2xl font-medium text-warm flex items-center gap-2 border-b border-brass/15 pb-4">
          <Sliders className="h-5 w-5 text-brass" />
          <span>Studio Writing Preferences</span>
        </h2>

        {settingsMsg && (
          <div className="rounded-xl bg-brass/20 border border-brass/40 p-3.5 text-xs text-brass flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{settingsMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-brass font-medium mb-1">
                Default Writing Mode
              </label>
              <select
                value={settings.default_mode}
                onChange={(e) => setSettings({ ...settings, default_mode: e.target.value })}
                className="w-full rounded-xl bg-obsidian border border-brass/30 px-3.5 py-2.5 text-sm text-warm focus:outline-none focus:border-brass transition-colors cursor-pointer"
              >
                <option value="creative">Creative</option>
                <option value="casual">Casual</option>
                <option value="professional">Professional</option>
                <option value="academic">Academic</option>
                <option value="email">Email</option>
                <option value="social">Social</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-brass font-medium mb-1">
                Default Tone
              </label>
              <select
                value={settings.default_tone}
                onChange={(e) => setSettings({ ...settings, default_tone: e.target.value })}
                className="w-full rounded-xl bg-obsidian border border-brass/30 px-3.5 py-2.5 text-sm text-warm focus:outline-none focus:border-brass transition-colors cursor-pointer"
              >
                <option value="friendly">Friendly</option>
                <option value="formal">Formal</option>
                <option value="professional">Professional</option>
                <option value="creative">Creative</option>
                <option value="concise">Concise</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between p-4 rounded-xl border border-brass/20 bg-obsidian/60 cursor-pointer hover:border-brass/40 transition-all">
              <div>
                <span className="text-sm font-medium text-warm block">Auto-Suggest Predictions</span>
                <span className="text-xs text-warm/60">Generate context-aware word completions automatically as you type.</span>
              </div>
              <input
                type="checkbox"
                checked={settings.auto_suggest}
                onChange={(e) => setSettings({ ...settings, auto_suggest: e.target.checked })}
                className="rounded border-brass/40 bg-obsidian text-ember focus:ring-brass h-4 w-4 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-xl border border-brass/20 bg-obsidian/60 cursor-pointer hover:border-brass/40 transition-all">
              <div>
                <span className="text-sm font-medium text-warm block">Strict Privacy Mode</span>
                <span className="text-xs text-warm/60">Enforce zero client-side raw data leaks and server-isolated storage.</span>
              </div>
              <input
                type="checkbox"
                checked={settings.privacy_mode}
                onChange={(e) => setSettings({ ...settings, privacy_mode: e.target.checked })}
                className="rounded border-brass/40 bg-obsidian text-ember focus:ring-brass h-4 w-4 cursor-pointer"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ember text-warm text-xs font-semibold hover:bg-ember/80 transition-all shadow-md cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Preferences</span>
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: ACCOUNT SESSION & LOGOUT */}
      <div className="rounded-2xl border border-ember/30 bg-surface/50 p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-ember/20 border border-ember/40 text-ember flex items-center justify-center shrink-0">
            <LogOut className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-medium text-warm">Account Session</h2>
            <p className="text-xs text-warm/60 mt-0.5">
              Sign out of your active session and clear all client-side cached data.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-brass/20 bg-obsidian/60 p-4 text-xs text-warm/70 space-y-2">
          <p className="flex items-center gap-2 text-brass font-semibold">
            <AlertTriangle className="h-4 w-4 text-ember" />
            <span>Session Termination Guarantee</span>
          </p>
          <p className="leading-relaxed">
            Clicking logout will invalidate your HTTP-only session cookie on the server, clear all local state storage, and redirect you to the login page.
          </p>
        </div>

        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-ember text-warm text-sm font-semibold hover:bg-ember/80 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>{isLoggingOut ? "Logging out..." : "Log Out of WordWise"}</span>
        </button>
      </div>
    </div>
  );
}
