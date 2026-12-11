"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, CheckCircle2 } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!agreeTerms) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create account.");
      }

      setSuccessMsg("Account created successfully! Redirecting to workspace...");
      if (data.verificationToken) {
        setVerificationToken(data.verificationToken);
      }

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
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
          Create your writer account
        </h2>
        <p className="mt-2 text-sm text-warm/70">
          Start predicting next sentences with strict local data privacy.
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

          {successMsg && (
            <div className="mb-6 rounded-lg bg-brass/20 border border-brass/40 p-4 text-xs text-warm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-brass">
                <CheckCircle2 className="h-4 w-4" />
                <span>{successMsg}</span>
              </div>
              {verificationToken && (
                <div className="pt-2 border-t border-brass/20">
                  <p className="text-[11px] text-warm/80">Simulated Email Verification Token:</p>
                  <Link
                    href={`/verify-email?token=${verificationToken}`}
                    className="mt-1 block text-ember font-mono text-[11px] underline break-all hover:text-brass"
                  >
                    /verify-email?token={verificationToken}
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
                Full Name
              </label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="block w-full pl-10 pr-3 py-2.5 bg-obsidian/90 border border-brass/30 rounded-lg text-sm text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
                />
              </div>
            </div>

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
              <label htmlFor="password" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
                Password
              </label>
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

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-medium uppercase tracking-wider text-brass mb-1">
                Confirm Password
              </label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-warm/40">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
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
                    setShowConfirmPassword((prev) => !prev);
                  }}
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-warm/40 hover:text-warm transition-colors cursor-pointer z-10"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4 text-brass" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-warm/70 hover:text-warm">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-brass/40 bg-obsidian text-ember focus:ring-brass h-4 w-4"
                />
                <span>I agree to the Terms of Service & Privacy Policy</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-ember text-warm text-sm font-semibold hover:bg-ember/80 focus:outline-none focus:ring-2 focus:ring-brass transition-all shadow-lg disabled:opacity-50 mt-2"
            >
              <span>{loading ? "Creating Account..." : "Create Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-warm/60">
            Already have an account?{" "}
            <Link href="/login" className="text-brass font-medium hover:underline">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
