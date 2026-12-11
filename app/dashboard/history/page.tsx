"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, Trash2, Clock, Search, ArrowRight, BookOpen, Filter, Star, Copy, Check, ChevronDown } from "lucide-react";
import { truncateHistoryText } from "@/lib/predict";

type PredictionHistoryItem = {
  id: string;
  prompt_text: string;
  selected_suggestion: string;
  action: string;
  confidence: number;
  created_at: number;
};

type FavoriteItem = {
  id: string;
  sentence: string;
  mode: string;
  tone: string;
  note?: string;
  created_at: number;
};


export default function HistoryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"predictions" | "favorites">("predictions");
  const [predictions, setPredictions] = useState<PredictionHistoryItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAllFavorites, setShowAllFavorites] = useState(false);
  const [showAllPredictions, setShowAllPredictions] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [predictionsRes, favoritesRes] = await Promise.all([
        fetch("/api/user/history"),
        fetch("/api/user/favorites"),
      ]);

      if (predictionsRes.ok) {
        const pData = await predictionsRes.json();
        setPredictions(pData.history || []);
      }

      if (favoritesRes.ok) {
        const fData = await favoritesRes.json();
        setFavorites(fData.favorites || []);
      }
    } catch (e) {
      console.error("Failed to load history & favorites data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddFavoriteSentence = async (sentence: string, mode?: string, tone?: string) => {
    if (!sentence || !sentence.trim()) return;
    try {
      const res = await fetch("/api/user/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence: sentence.trim(), mode, tone }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.favorite) {
          setFavorites((prev) => [data.favorite, ...prev.filter((f) => f.id !== data.favorite.id)]);
        }
      }
    } catch (err) {
      console.error("Failed to add favorite sentence:", err);
    }
  };

  const handleDeleteFavorite = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/user/favorites?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setFavorites((prev) => prev.filter((f) => f.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete favorite:", err);
    }
  };

  const handleCopyText = (text: string, id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDeletePrediction = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/user/history?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setPredictions((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete prediction item:", err);
    }
  };

  const handleClearAllPredictions = async () => {
    if (!confirm("Are you sure you want to clear all prediction logs?")) return;

    try {
      const res = await fetch("/api/user/history?id=all", { method: "DELETE" });
      if (res.ok) {
        setPredictions([]);
      }
    } catch (err) {
      console.error("Failed to clear predictions:", err);
    }
  };

  const filteredPredictions = predictions.filter(
    (p) =>
      p.prompt_text.toLowerCase().includes(search.toLowerCase()) ||
      p.selected_suggestion.toLowerCase().includes(search.toLowerCase())
  );

  const filteredFavorites = favorites.filter(
    (f) =>
      f.sentence.toLowerCase().includes(search.toLowerCase()) ||
      f.mode.toLowerCase().includes(search.toLowerCase())
  );

  const isFavorited = (sentenceText: string) => {
    return favorites.some((f) => f.sentence.toLowerCase().trim() === sentenceText.toLowerCase().trim());
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-brass/30 bg-surface/60 p-6 sm:p-8 backdrop-blur-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-brass text-xs uppercase tracking-widest font-semibold mb-2">
            <History className="h-4 w-4" />
            <span>Private Activity & Archives</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-warm">
            Prediction History & Saved Favorites
          </h1>
          <p className="mt-1 text-sm text-warm/70">
            Review prediction completions or save your favorite sentences for future use.
          </p>
        </div>

        <Link
          href="/dashboard/write"
          className="flex items-center gap-2 rounded-xl bg-ember px-5 py-3 text-xs font-semibold text-warm shadow-lg hover:bg-ember/80 transition-all shrink-0"
        >
          <BookOpen className="h-4 w-4" />
          <span>New Studio Session</span>
        </Link>
      </div>

      {/* Tabs & Search Bar */}
      <div className="rounded-xl border border-brass/20 bg-surface/40 p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab("predictions")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === "predictions"
                ? "bg-brass/20 text-brass border border-brass/40 font-semibold"
                : "text-warm/60 hover:text-warm hover:bg-surface/60"
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Prediction Completions ({predictions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("favorites")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === "favorites"
                ? "bg-brass/20 text-brass border border-brass/40 font-semibold"
                : "text-warm/60 hover:text-warm hover:bg-surface/60"
            }`}
          >
            <Star className="h-3.5 w-3.5 text-brass" />
            <span>Favorite Sentences ({favorites.length})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-warm/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-obsidian/80 border border-brass/30 text-xs text-warm placeholder-warm/30 focus:outline-none focus:border-brass transition-colors"
          />
        </div>
      </div>

      {/* Tab 1: Prediction Completions (Primary Default Tab) */}
      {activeTab === "predictions" && (
        <div className="rounded-2xl border border-brass/20 bg-surface/40 overflow-hidden shadow-xl">
          <div className="p-4 border-b border-brass/20 flex items-center justify-between">
            <span className="text-xs text-warm/60 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-brass" />
              <span>Accepted & Completed Sentence Predictions</span>
            </span>
            {predictions.length > 0 && (
              <button
                onClick={handleClearAllPredictions}
                className="text-xs text-ember hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Logs</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-warm/50 italic">
              Loading prediction completions...
            </div>
          ) : filteredPredictions.length === 0 ? (
            <div className="p-12 text-center text-xs text-warm/50 space-y-2">
              <History className="h-8 w-8 text-warm/30 mx-auto" />
              <p>No prediction history logs recorded yet.</p>
            </div>
          ) : (
            <div>
              {/* Top 6 Predictions List */}
              <div className="divide-y divide-brass/10">
                {filteredPredictions.slice(0, 6).map((item) => {
                  const cleaned = truncateHistoryText(item.prompt_text, item.selected_suggestion);
                  const fullSentence = (cleaned.prompt_text.trimEnd() + (cleaned.selected_suggestion ? " " + cleaned.selected_suggestion.trim() : "")).trim();
                  const fav = isFavorited(fullSentence);

                  return (
                    <div
                      key={item.id}
                      className="p-5 hover:bg-surface/70 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 text-xs text-warm/50">
                          <Clock className="h-3 w-3" />
                          <span>{new Date(item.created_at).toLocaleString()}</span>
                          <span className="rounded bg-brass/10 px-1.5 py-0.5 text-brass text-[10px] uppercase font-medium">
                            {item.action}
                          </span>
                        </div>

                        <p className="font-serif text-base text-warm leading-relaxed">
                          &quot;{fullSentence}&quot;
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {item.confidence > 0 && (
                          <span className="rounded bg-brass/20 border border-brass/30 px-2 py-1 text-xs text-brass font-medium">
                            {Math.round(item.confidence * 100)}%
                          </span>
                        )}

                        <button
                          onClick={() => handleAddFavoriteSentence(fullSentence)}
                          title={fav ? "Saved to Favorites" : "Add to Favorites"}
                          className={`p-2 rounded-lg border transition-all ${
                            fav
                              ? "border-brass bg-brass/20 text-brass"
                              : "border-brass/20 bg-obsidian/60 text-warm/50 hover:text-brass hover:border-brass"
                          }`}
                        >
                          <Star className={`h-4 w-4 ${fav ? "fill-brass text-brass" : ""}`} />
                        </button>

                        <button
                          onClick={() =>
                            router.push(`/dashboard/write?prompt=${encodeURIComponent(fullSentence + " ")}`)
                          }
                          className="px-3 py-1.5 rounded-lg border border-brass/30 text-xs font-medium text-brass hover:bg-brass hover:text-obsidian transition-all"
                        >
                          Open Studio
                        </button>

                        <button
                          onClick={(e) => handleDeletePrediction(item.id, e)}
                          title="Delete item"
                          className="text-warm/30 hover:text-ember transition-colors p-1.5"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Dropdown View All Section for Remaining Predictions */}
              {filteredPredictions.length > 6 && (
                <div className="p-4 border-t border-brass/15 bg-obsidian/40 flex flex-col items-center">
                  <button
                    onClick={() => setShowAllPredictions((prev) => !prev)}
                    className="flex items-center gap-2 rounded-xl border border-brass/40 bg-surface/80 px-5 py-2.5 text-xs font-semibold text-brass hover:bg-brass hover:text-obsidian transition-all shadow-md cursor-pointer"
                  >
                    <span>
                      {showAllPredictions
                        ? "Collapse to Top 6"
                        : `View All History Logs (${filteredPredictions.length - 6} more)`}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        showAllPredictions ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showAllPredictions && (
                    <div className="w-full divide-y divide-brass/10 pt-4">
                      {filteredPredictions.slice(6).map((item) => {
                        const cleaned = truncateHistoryText(item.prompt_text, item.selected_suggestion);
                        const fullSentence = (cleaned.prompt_text.trimEnd() + (cleaned.selected_suggestion ? " " + cleaned.selected_suggestion.trim() : "")).trim();
                        const fav = isFavorited(fullSentence);

                        return (
                          <div
                            key={item.id}
                            className="p-5 hover:bg-surface/70 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-2 text-xs text-warm/50">
                                <Clock className="h-3 w-3" />
                                <span>{new Date(item.created_at).toLocaleString()}</span>
                                <span className="rounded bg-brass/10 px-1.5 py-0.5 text-brass text-[10px] uppercase font-medium">
                                  {item.action}
                                </span>
                              </div>

                              <p className="font-serif text-base text-warm leading-relaxed">
                                &quot;{fullSentence}&quot;
                              </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {item.confidence > 0 && (
                                <span className="rounded bg-brass/20 border border-brass/30 px-2 py-1 text-xs text-brass font-medium">
                                  {Math.round(item.confidence * 100)}%
                                </span>
                              )}

                              <button
                                onClick={() => handleAddFavoriteSentence(fullSentence)}
                                title={fav ? "Saved to Favorites" : "Add to Favorites"}
                                className={`p-2 rounded-lg border transition-all ${
                                  fav
                                    ? "border-brass bg-brass/20 text-brass"
                                    : "border-brass/20 bg-obsidian/60 text-warm/50 hover:text-brass hover:border-brass"
                                }`}
                              >
                                <Star className={`h-4 w-4 ${fav ? "fill-brass text-brass" : ""}`} />
                              </button>

                              <button
                                onClick={() =>
                                  router.push(`/dashboard/write?prompt=${encodeURIComponent(fullSentence + " ")}`)
                                }
                                className="px-3 py-1.5 rounded-lg border border-brass/30 text-xs font-medium text-brass hover:bg-brass hover:text-obsidian transition-all"
                              >
                                Open Studio
                              </button>

                              <button
                                onClick={(e) => handleDeletePrediction(item.id, e)}
                                title="Delete item"
                                className="text-warm/30 hover:text-ember transition-colors p-1.5"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Favorites */}
      {activeTab === "favorites" && (
        <div className="space-y-4">
          {loading ? (
            <div className="p-8 text-center text-xs text-warm/50 italic">
              Loading favorite sentences...
            </div>
          ) : filteredFavorites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brass/20 p-12 text-center text-xs text-warm/50 space-y-2">
              <Star className="h-8 w-8 text-brass/40 mx-auto mb-2" />
              <p className="text-sm font-medium text-warm">No favorite sentences saved yet.</p>
              <p className="text-xs text-warm/60">
                You can save any sentence or prediction completion as a favorite for future reference.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top 6 Favorites Grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFavorites.slice(0, 6).map((fav) => (
                  <div
                    key={fav.id}
                    className="group relative rounded-2xl border border-brass/30 bg-surface/50 p-6 hover:border-brass hover:bg-surface/80 transition-all flex flex-col justify-between shadow-xl"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="rounded bg-brass/10 border border-brass/30 px-2 py-0.5 text-[10px] text-brass uppercase font-semibold flex items-center gap-1">
                          <Star className="h-3 w-3 fill-brass" />
                          <span>Favorite</span>
                        </span>
                        <button
                          onClick={(e) => handleDeleteFavorite(fav.id, e)}
                          title="Remove from favorites"
                          className="text-warm/30 hover:text-ember transition-colors p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="font-serif text-lg text-warm leading-relaxed mb-4 italic">
                        &quot;{fav.sentence}&quot;
                      </p>
                    </div>

                    <div className="pt-3 border-t border-brass/10 flex items-center justify-between text-xs gap-2">
                      <button
                        onClick={(e) => handleCopyText(fav.sentence, fav.id, e)}
                        className="flex items-center gap-1.5 text-xs text-warm/70 hover:text-brass transition-colors"
                      >
                        {copiedId === fav.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-brass" />
                            <span className="text-brass font-medium">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() =>
                          router.push(`/dashboard/write?prompt=${encodeURIComponent(fav.sentence + " ")}`)
                        }
                        className="flex items-center gap-1 text-xs font-semibold text-brass hover:underline"
                      >
                        <span>Write in Studio</span>
                        <ArrowRight className="h-3.5 w-3.5 text-ember" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dropdown View All Section for Remaining Favorites */}
              {filteredFavorites.length > 6 && (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-center">
                    <button
                      onClick={() => setShowAllFavorites((prev) => !prev)}
                      className="flex items-center gap-2 rounded-xl border border-brass/40 bg-surface/80 px-5 py-2.5 text-xs font-semibold text-brass hover:bg-brass hover:text-obsidian transition-all shadow-md cursor-pointer"
                    >
                      <span>
                        {showAllFavorites
                          ? "Collapse to Top 6"
                          : `View All Favorites (${filteredFavorites.length - 6} more)`}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          showAllFavorites ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {showAllFavorites && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                      {filteredFavorites.slice(6).map((fav) => (
                        <div
                          key={fav.id}
                          className="group relative rounded-2xl border border-brass/30 bg-surface/50 p-6 hover:border-brass hover:bg-surface/80 transition-all flex flex-col justify-between shadow-xl"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <span className="rounded bg-brass/10 border border-brass/30 px-2 py-0.5 text-[10px] text-brass uppercase font-semibold flex items-center gap-1">
                                <Star className="h-3 w-3 fill-brass" />
                                <span>Favorite</span>
                              </span>
                              <button
                                onClick={(e) => handleDeleteFavorite(fav.id, e)}
                                title="Remove from favorites"
                                className="text-warm/30 hover:text-ember transition-colors p-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <p className="font-serif text-lg text-warm leading-relaxed mb-4 italic">
                              &quot;{fav.sentence}&quot;
                            </p>
                          </div>

                          <div className="pt-3 border-t border-brass/10 flex items-center justify-between text-xs gap-2">
                            <button
                              onClick={(e) => handleCopyText(fav.sentence, fav.id, e)}
                              className="flex items-center gap-1.5 text-xs text-warm/70 hover:text-brass transition-colors"
                            >
                              {copiedId === fav.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-brass" />
                                  <span className="text-brass font-medium">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <button
                              onClick={() =>
                                router.push(`/dashboard/write?prompt=${encodeURIComponent(fav.sentence + " ")}`)
                              }
                              className="flex items-center gap-1 text-xs font-semibold text-brass hover:underline"
                            >
                              <span>Write in Studio</span>
                              <ArrowRight className="h-3.5 w-3.5 text-ember" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

