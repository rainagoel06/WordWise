"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setResetToken("");

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to process request.");
      }

      setMessage(data.message || "A password reset token has been issued.");
      if (data.resetToken) {
        setResetToken(data.resetToken);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-obsidian text-warm flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-ember selection:text-warm">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="font-serif text-3xl font-bold tracking-tight text-warm hover:text-brass transition-colors inline-block">
          Word<span className="text-ember">Wise</span>
        </Link>
        <h2 className="mt-4 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-warm">
          Reset your password
        </h2>
        <p className="mt-2 text-sm text-warm/70">
          Enter your registered email and we&apos;ll issue a secure reset link.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-surface/80 backdrop-blur-md py-8 px-6 sm:px-10 border border-brass/30 rounded-2xl shadow-2xl">
          {error && (
            <div role="alert" className="mb-6 rounded-lg bg-ember/15 border border-ember/40 p-3 text-xs text-warm flex items-start gap-2">
              <span className="font-semibold text-ember">Error:</span>
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="mb-6 rounded-lg bg-brass/20 border border-brass/40 p-4 text-xs text-warm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-brass">
                <CheckCircle2 className="h-4 w-4" />
                <span>{message}</span>
              </div>
              {resetToken && (
                <div className="pt-2 border-t border-brass/20">
                  <p className="text-[11px] text-warm/80">Reset Token Link:</p>
                  <Link
                    href={`/reset-password?token=${resetToken}`}
                    className="mt-1 block text-ember font-mono text-[11px] underline break-all hover:text-brass"
                  >
                    /reset-password?token={resetToken}
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-ember text-warm text-sm font-semibold hover:bg-ember/80 focus:outline-none focus:ring-2 focus:ring-brass transition-all shadow-lg disabled:opacity-50"
            >
              <span>{loading ? "Sending..." : "Send Reset Link"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-warm/60">
            <Link href="/login" className="inline-flex items-center gap-1 text-brass font-medium hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
