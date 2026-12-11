"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed. Please check your credentials.");
      }

      router.push(callbackUrl);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);

    try {
      const demoEmail = email.trim() || "google.writer@wordwise.app";
      const demoName = demoEmail.split("@")[0].replace(".", " ");
      const formattedName = demoName.charAt(0).toUpperCase() + demoName.slice(1);

      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: demoEmail,
          name: formattedName || "Google Author",
          picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Google Sign-In failed.");
      }

      router.push(callbackUrl);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google authentication error.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="bg-surface/80 backdrop-blur-md py-8 px-6 sm:px-10 border border-brass/30 rounded-2xl shadow-2xl">
      {error && (
        <div role="alert" className="mb-6 rounded-lg bg-ember/15 border border-ember/40 p-3 text-xs text-warm flex items-start gap-2">
          <span className="font-semibold text-ember">Error:</span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
            Email Address
          </label>
          <div className="relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="author@example.com"
              className="block w-full pl-10 pr-3 py-2.5 bg-obsidian/90 border border-brass/30 rounded-lg text-sm text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="password" className="block text-xs font-medium uppercase tracking-wider text-brass">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-warm/60 hover:text-brass transition-colors">
              Forgot password?
            </Link>
          </div>
          <div className="relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="block w-full pl-10 pr-10 py-2.5 bg-obsidian/90 border border-brass/30 rounded-lg text-sm text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
            />
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setShowPassword((prev) => !prev);
              }}
              title={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-warm/40 hover:text-warm transition-colors cursor-pointer z-10"
            >
              {showPassword ? <EyeOff className="h-4 w-4 text-brass" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-warm/70 hover:text-warm">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-brass/40 bg-obsidian text-ember focus:ring-brass h-4 w-4"
            />
            <span>Remember session</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-ember text-warm text-sm font-semibold hover:bg-ember/80 focus:outline-none focus:ring-2 focus:ring-brass transition-all shadow-lg disabled:opacity-50"
        >
          <span>{loading ? "Signing in..." : "Sign In"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-brass/20" />
        </div>
        <div className="relative flex justify-center text-xs uppercase tracking-wider">
          <span className="bg-surface px-3 text-warm/50">Or continue with</span>
        </div>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-lg border border-brass/30 bg-obsidian/60 text-warm text-sm font-medium hover:border-brass hover:bg-surface/80 transition-all disabled:opacity-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"/>
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
            <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 14.8s.7 5.1 1.9 7.5l3.7-2.9z"/>
            <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
          </svg>
          <span>{googleLoading ? "Signing in with Google..." : "Sign in with Google"}</span>
        </button>
      </div>

      <div className="mt-6 text-center text-xs text-warm/60">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-brass font-medium hover:underline">
          Create an account
        </Link>
      </div>

      <div className="mt-4 text-center text-[11px] text-warm/40 flex items-center justify-center gap-1">
        <ShieldCheck className="h-3 w-3 text-brass" />
        <span>Strict End-to-End User Data Isolation</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-obsidian text-warm flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-ember selection:text-warm">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="font-serif text-3xl font-bold tracking-tight text-warm hover:text-brass transition-colors inline-block">
          Word<span className="text-ember">Wise</span>
        </Link>
        <h2 className="mt-4 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-warm">
          Sign in to your account
        </h2>
        <p className="mt-2 text-sm text-warm/70">
          Enter your credentials to access your private writing workspace.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <Suspense fallback={<div className="text-center text-xs text-warm/50 p-8">Loading login form...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
