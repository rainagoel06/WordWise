"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  Edit3,
  Clock,
  Settings,
  Menu,
  X,
  Feather,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { name: "Home", href: "/dashboard", icon: Home },
    { name: "Writing Studio", href: "/dashboard/write", icon: Edit3 },
    { name: "History", href: "/dashboard/history", icon: Clock },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden flex items-center justify-between border-b border-brass/20 bg-obsidian/95 px-4 py-3.5 sticky top-0 z-40 backdrop-blur-md">
        <Link href="/dashboard" className="flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-warm">
          <Feather className="h-4 w-4 text-brass" />
          <span>Wordwise</span>
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-lg border border-brass/30 bg-surface/50 text-warm hover:text-brass transition-colors"
          aria-label="Toggle navigation sidebar"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Main Persistent Left Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 bg-obsidian border-r border-brass/20 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Top Header & Navigation */}
        <div className="p-6">
          <Link
            href="/dashboard"
            onClick={() => setIsOpen(false)}
            className="group flex items-center gap-2.5 mb-8"
          >
            <div className="h-7 w-7 rounded-lg bg-brass/15 border border-brass/30 flex items-center justify-center text-brass group-hover:bg-brass group-hover:text-obsidian transition-colors">
              <Feather className="h-3.5 w-3.5" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight text-warm group-hover:text-brass transition-colors">
              Wordwise
            </span>
          </Link>

          {/* Navigation Items */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? "bg-surface/90 text-warm border border-brass/30 shadow-md font-semibold"
                      : "text-warm/60 hover:text-warm hover:bg-surface/50"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-brass" : "text-warm/40"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Tagline */}
        <div className="p-6 border-t border-brass/10">
          <div className="h-0.5 w-6 bg-brass/50 mb-3" />
          <p className="font-serif italic text-warm/70 text-xs leading-relaxed">
            Better ideas.<br />
            <span className="text-brass font-serif italic">Naturally.</span>
          </p>
        </div>
      </aside>
    </>
  );
}
