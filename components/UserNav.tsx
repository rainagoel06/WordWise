"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { LogOut, User } from "lucide-react";

type PublicUser = {
  id: string;
  email: string;
  name: string;
  image: string | null;
};

export default function UserNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, [pathname]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
      }
      setUser(null);
      window.location.href = "/";
    } catch {
      setIsLoggingOut(false);
    }
  };

  const navLinks = [
    { name: "Overview", href: "/dashboard" },
    { name: "Write", href: "/dashboard/write" },
    { name: "Model Lab", href: "/dashboard/model-lab" },
    { name: "History", href: "/dashboard/history" },
    { name: "Insights", href: "/dashboard/insights" },
    { name: "Settings", href: "/dashboard/settings" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-brass/20 bg-obsidian/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5 gap-2">
        {/* Brand Logo */}
        <Link href="/" className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-warm hover:text-brass transition-colors shrink-0">
          Word<span className="text-ember">Wise</span>
        </Link>

        {/* Dashboard Nav Tabs */}
        <nav className="flex items-center gap-1 sm:gap-2 bg-surface/50 border border-brass/20 rounded-lg p-1 overflow-x-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-brass/20 text-brass border border-brass/40 shadow-sm font-semibold"
                    : "text-warm/70 hover:text-warm hover:bg-surface/80"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-3 shrink-0">
          {!loading && user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-surface/60 border border-brass/20 rounded-full px-3 py-1 text-xs">
                <div className="h-5 w-5 rounded-full bg-surface border border-brass/30 text-brass flex items-center justify-center">
                  <User className="h-3 w-3 text-brass" />
                </div>
                <span className="font-medium text-warm max-w-[100px] truncate">{user.name}</span>
              </div>

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                title="Log out"
                className="flex items-center gap-1.5 rounded-lg border border-brass/30 bg-surface/40 px-3 py-1.5 text-xs font-medium text-warm/80 hover:border-ember hover:bg-ember/10 hover:text-ember transition-all disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isLoggingOut ? "..." : "Log out"}</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-ember px-3.5 py-1.5 text-xs font-semibold text-warm shadow-md hover:bg-ember/80 transition-all"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
