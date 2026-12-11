"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Feather,
  User,
  History,
  Trash2,
  X,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

type User = {
  name: string;
  email: string;
  image: string | null;
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
};

export default function TopNav() {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load user data and initial saved notifications
  useEffect(() => {
    async function fetchMe() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (e) {
        console.error("TopNav user fetch error:", e);
      }
    }
    fetchMe();

    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("wordwise_notifications");
        if (saved) {
          setNotifications(JSON.parse(saved));
        }
      } catch (e) {
        console.error("Failed to load notifications from localStorage:", e);
      }
    }
  }, []);

  // Listen for real-time wordwise_notification events (e.g. text saved in History)
  useEffect(() => {
    const handleNotificationEvent = (event: Event) => {
      const customEvent = event as CustomEvent<NotificationItem>;
      if (customEvent.detail) {
        const newNotif: NotificationItem = {
          id: customEvent.detail.id || crypto.randomUUID(),
          title: customEvent.detail.title || "Notification",
          message: customEvent.detail.message || "",
          timestamp: customEvent.detail.timestamp || Date.now(),
          read: false,
        };

        setNotifications((prev) => {
          const updated = [newNotif, ...prev.slice(0, 49)];
          if (typeof window !== "undefined") {
            localStorage.setItem("wordwise_notifications", JSON.stringify(updated));
          }
          return updated;
        });

        // Trigger floating Toast alert
        setActiveToast(newNotif);
      }
    };

    window.addEventListener("wordwise_notification", handleNotificationEvent);
    return () => {
      window.removeEventListener("wordwise_notification", handleNotificationEvent);
    };
  }, []);

  // Auto-dismiss floating Toast alert after 4 seconds
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [activeToast]);

  // Click outside listener for notification dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleDropdown = () => {
    const nextState = !showDropdown;
    setShowDropdown(nextState);

    // When opening dropdown, mark all notifications as read
    if (nextState && notifications.some((n) => !n.read)) {
      setNotifications((prev) => {
        const markedRead = prev.map((n) => ({ ...n, read: true }));
        if (typeof window !== "undefined") {
          localStorage.setItem("wordwise_notifications", JSON.stringify(markedRead));
        }
        return markedRead;
      });
    }
  };

  const handleClearAllNotifications = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("wordwise_notifications");
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayName = user?.name || "Raina Goel";

  const formatTimestamp = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-brass/15 bg-obsidian/95 px-6 py-3.5 backdrop-blur-md flex items-center justify-between">
      {/* Brand logo & title */}
      <Link href="/dashboard" className="flex items-center gap-2.5 group">
        <div className="h-8 w-8 rounded-lg bg-brass/15 border border-brass/30 flex items-center justify-center text-brass group-hover:bg-brass group-hover:text-obsidian transition-colors">
          <Feather className="h-4 w-4" />
        </div>
        <span className="font-serif text-xl font-bold tracking-tight text-warm group-hover:text-brass transition-colors">
          Wordwise
        </span>
      </Link>

      {/* Floating Toast Notification Alert */}
      {activeToast && (
        <div className="fixed top-16 right-6 z-50 flex items-center gap-3 rounded-xl border border-brass/40 bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="h-8 w-8 rounded-lg bg-brass/20 border border-brass/40 flex items-center justify-center text-brass shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-brass">{activeToast.title}</p>
            <p className="text-warm/80 max-w-xs truncate">{activeToast.message}</p>
          </div>
          <button
            onClick={() => setActiveToast(null)}
            className="text-warm/40 hover:text-warm p-1 ml-2 transition-colors cursor-pointer"
            title="Dismiss toast"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* User profile & notifications */}
      <div className="flex items-center gap-4 relative" ref={dropdownRef}>
        {/* Bell Notification Button */}
        <button
          onClick={handleToggleDropdown}
          className="p-2 rounded-full text-warm/60 hover:text-warm hover:bg-surface/60 transition-colors relative cursor-pointer"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 ? (
            <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-ember text-warm text-[10px] font-bold flex items-center justify-center shadow-md">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : notifications.length > 0 ? (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brass/80" />
          ) : null}
        </button>

        {/* Notification Dropdown Panel */}
        {showDropdown && (
          <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl border border-brass/30 bg-surface/95 p-4 backdrop-blur-xl shadow-2xl z-50 space-y-3">
            <div className="flex items-center justify-between border-b border-brass/15 pb-2.5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-brass" />
                <span className="font-serif text-sm font-semibold text-warm">Notifications</span>
                {notifications.length > 0 && (
                  <span className="rounded-full bg-brass/15 border border-brass/30 px-2 py-0.5 text-[10px] text-brass font-medium">
                    {notifications.length}
                  </span>
                )}
              </div>

              {notifications.length > 0 && (
                <button
                  onClick={handleClearAllNotifications}
                  className="text-[11px] text-warm/50 hover:text-ember transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {/* Notification List */}
            <div className="max-h-72 overflow-y-auto space-y-2 divide-y divide-brass/10 pr-1">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-warm/50 space-y-2">
                  <Bell className="h-6 w-6 text-warm/30 mx-auto" />
                  <p>No new notifications.</p>
                  <p className="text-[10px] text-warm/40">
                    When text is saved in History, notifications will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="pt-2.5 first:pt-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-brass flex items-center gap-1.5">
                        <History className="h-3 w-3 text-brass" />
                        <span>{n.title}</span>
                      </span>
                      <span className="text-[10px] text-warm/40">{formatTimestamp(n.timestamp)}</span>
                    </div>
                    <p className="text-xs text-warm/80 font-serif leading-relaxed line-clamp-2 italic">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Dropdown Footer Link */}
            <div className="pt-2 border-t border-brass/15 flex items-center justify-between text-xs">
              <Link
                href="/dashboard/history"
                onClick={() => setShowDropdown(false)}
                className="text-brass hover:underline flex items-center gap-1 font-medium text-[11px]"
              >
                <span>View History & Saved Favorites</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}

        {/* User Profile Settings Button */}
        <Link href="/dashboard/settings" className="flex items-center gap-2.5 pl-2 border-l border-brass/15 cursor-pointer">
          <div className="h-8 w-8 rounded-full bg-surface border border-brass/40 flex items-center justify-center text-brass shrink-0 shadow-sm">
            <User className="h-4 w-4 text-brass" />
          </div>
          <span className="text-xs font-semibold text-warm truncate max-w-[120px] sm:max-w-none">
            {displayName}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-warm/50" />
        </Link>
      </div>
    </header>
  );
}
