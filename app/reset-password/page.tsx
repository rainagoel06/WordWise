"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight } from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError("Missing reset token. Please check your reset link.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Password reset failed.");
      }

      setSuccess(data.message || "Password updated successfully!");
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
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

      {success && (
        <div className="mb-6 rounded-lg bg-brass/20 border border-brass/40 p-4 text-xs text-warm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-brass" />
          <span>{success}</span>
        </div>
      )}

      {!token && !error && (
        <div className="mb-6 rounded-lg bg-ember/15 border border-ember/40 p-3 text-xs text-warm">
          No reset token found in URL parameters. Please check your reset email link.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="newPassword" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
            New Password
          </label>
          <div className="relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
            Confirm New Password
          </label>
          <div className="relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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

        <button
          type="submit"
          disabled={loading || !token}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-ember text-warm text-sm font-semibold hover:bg-ember/80 focus:outline-none focus:ring-2 focus:ring-brass transition-all shadow-lg disabled:opacity-50"
        >
          <span>{loading ? "Updating..." : "Update Password"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 text-center text-xs text-warm/60">
        <Link href="/login" className="text-brass font-medium hover:underline">
          Return to Login
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-obsidian text-warm flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-ember selection:text-warm">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="font-serif text-3xl font-bold tracking-tight text-warm hover:text-brass transition-colors inline-block">
          Word<span className="text-ember">Wise</span>
        </Link>
        <h2 className="mt-4 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-warm">
          Set new password
        </h2>
        <p className="mt-2 text-sm text-warm/70">
          Enter a strong new password for your WordWise account.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <Suspense fallback={<div className="text-center text-xs text-warm/50 p-8">Loading reset password form...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
