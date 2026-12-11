"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function verify() {
      if (!token) {
        setError("Verification token missing.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setSuccess(true);
        } else {
          setError(data.error || "Email verification failed.");
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      } finally {
        setLoading(false);
      }
    }

    verify();
  }, [token]);

  return (
    <div className="bg-surface/80 backdrop-blur-md py-8 px-6 sm:px-10 border border-brass/30 rounded-2xl shadow-2xl text-center">
      {loading && (
        <div className="py-8 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 text-ember animate-spin" />
          <p className="text-sm text-warm/70">Verifying your email token...</p>
        </div>
      )}

      {!loading && success && (
        <div className="py-6 space-y-4">
          <div className="h-12 w-12 rounded-full bg-brass/20 text-brass flex items-center justify-center mx-auto border border-brass/40">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="font-serif text-xl text-warm">Email Verified Successfully</h3>
          <p className="text-xs text-warm/70">
            Your email address has been confirmed. You now have full verified access to WordWise.
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="inline-block px-6 py-2.5 rounded-lg bg-ember text-warm text-sm font-semibold hover:bg-ember/80 transition-all shadow-md"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="py-6 space-y-4">
          <div className="h-12 w-12 rounded-full bg-ember/20 text-ember flex items-center justify-center mx-auto border border-ember/40">
            <XCircle className="h-6 w-6" />
          </div>
          <h3 className="font-serif text-xl text-warm">Verification Failed</h3>
          <p className="text-xs text-ember">{error}</p>
          <div className="pt-4">
            <Link
              href="/login"
              className="inline-block px-6 py-2.5 rounded-lg border border-brass/30 bg-obsidian text-warm text-sm font-medium hover:border-brass transition-all"
            >
              Return to Login
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="min-h-screen bg-obsidian text-warm flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-ember selection:text-warm">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="font-serif text-3xl font-bold tracking-tight text-warm hover:text-brass transition-colors inline-block">
          Word<span className="text-ember">Wise</span>
        </Link>
        <h2 className="mt-4 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-warm">
          Email Verification
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <Suspense fallback={<div className="text-center text-xs text-warm/50 p-8">Verifying token...</div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </main>
  );
}
