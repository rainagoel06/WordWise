"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Sliders,
  Clock,
  Target,
  Feather,
  PenTool,
  FileText,
  Settings,
} from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"top" | "features" | "about">("top");

  useEffect(() => {
    const handleScroll = () => {
      const topSection = document.getElementById("top");
      const featuresSection = document.getElementById("features");
      const aboutSection = document.getElementById("about");

      const scrollPos = window.scrollY + 220;

      if (aboutSection && scrollPos >= aboutSection.offsetTop - 120) {
        setActiveTab("about");
      } else if (featuresSection && scrollPos >= featuresSection.offsetTop - 120) {
        setActiveTab("features");
      } else {
        setActiveTab("top");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById(id);
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <main id="top" className="min-h-screen bg-obsidian text-warm selection:bg-ember selection:text-warm scroll-smooth">
      {/* 1. Header Navigation */}
      <header className="sticky top-0 z-50 border-b border-brass/20 bg-obsidian/90 px-6 py-4 backdrop-blur-md transition-all">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <a
            href="#top"
            onClick={(e) => scrollToSection("top", e)}
            className="flex items-center gap-2 font-serif text-xl font-semibold text-warm hover:text-brass transition-colors"
          >
            <div className="h-6 w-6 rounded bg-ember/20 border border-brass/40 flex items-center justify-center text-brass">
              <Feather className="h-3.5 w-3.5" />
            </div>
            <span>Wordwise</span>
          </a>

          <nav className="flex items-center gap-8 text-xs font-medium">
            <a
              href="#top"
              onClick={(e) => scrollToSection("top", e)}
              className={`relative py-1 transition-all ${
                activeTab === "top"
                  ? "text-warm font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-ember"
                  : "text-warm/70 hover:text-brass"
              }`}
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => scrollToSection("features", e)}
              className={`relative py-1 transition-all ${
                activeTab === "features"
                  ? "text-warm font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-ember"
                  : "text-warm/70 hover:text-brass"
              }`}
            >
              Features
            </a>
            <a
              href="#about"
              onClick={(e) => scrollToSection("about", e)}
              className={`relative py-1 transition-all ${
                activeTab === "about"
                  ? "text-warm font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-ember"
                  : "text-warm/70 hover:text-brass"
              }`}
            >
              About
            </a>
          </nav>

          <Link
            href="/login"
            className="rounded-lg border border-brass/40 bg-surface/40 px-5 py-2 text-xs font-semibold text-warm hover:border-brass hover:bg-brass/10 transition-all shadow-md"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-24 min-h-[85vh] flex items-center">
        <div className="grid lg:grid-cols-12 gap-10 items-center w-full">
          {/* Hero Left Content */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs tracking-[0.25em] text-brass uppercase font-bold block">
              WRITE · UNDERSTAND · CONTINUE
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-warm leading-tight">
              Better ideas<br />
              <span className="italic text-brass/90">flow naturally.</span>
            </h1>
            <p className="text-xs sm:text-sm text-warm/70 leading-relaxed max-w-md">
              Wordwise understands your complete writing context and suggests what comes next — so your thoughts stay natural, connected and true to your voice.
            </p>
            <div className="flex items-center gap-6 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-ember px-6 py-3 text-xs sm:text-sm font-semibold text-warm shadow-lg hover:bg-ember/80 transition-all hover:scale-105"
              >
                <span>Start Writing</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                onClick={(e) => scrollToSection("features", e)}
                className="text-xs sm:text-sm font-medium text-warm/70 hover:text-warm underline decoration-brass/40 underline-offset-4 transition-colors"
              >
                Learn More
              </a>
            </div>
          </div>

          {/* Hero Right Interactive Mockup Window */}
          <div className="lg:col-span-6 relative">
            {/* Curved Callout Annotation */}
            <div className="absolute -top-10 right-4 z-20 hidden sm:flex items-center gap-2 text-brass/80 font-serif italic text-xs">
              <span>Understands the whole context</span>
              <svg className="w-10 h-10 text-brass/60 transform rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>

            {/* Window Container */}
            <div className="rounded-2xl border border-brass/25 bg-surface/70 backdrop-blur-md p-5 shadow-2xl space-y-4">
              {/* Window Header */}
              <div className="flex items-center justify-between border-b border-brass/15 pb-3">
                <div className="flex items-center gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
                  <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
                  <div className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
                </div>
              </div>

              {/* Window Main Canvas with Left Tool Icons */}
              <div className="grid grid-cols-12 gap-4 items-start pt-2">
                {/* Left Tool Bar */}
                <div className="col-span-1 flex flex-col items-center gap-4 text-warm/40 pt-1 border-r border-brass/10 pr-2">
                  <PenTool className="h-4 w-4 text-brass" />
                  <FileText className="h-4 w-4 hover:text-warm transition-colors cursor-pointer" />
                  <Settings className="h-4 w-4 hover:text-warm transition-colors cursor-pointer" />
                </div>

                {/* Right Text & Continuations Box */}
                <div className="col-span-11 space-y-5 font-serif">
                  <p className="text-warm/90 text-sm leading-relaxed">
                    The evening sky was turning into a warm golden glow as the city slowly...
                    <span className="inline-block h-4 w-0.5 bg-brass ml-0.5 animate-pulse" />
                  </p>

                  {/* Continuations Floating Card */}
                  <div className="rounded-xl border border-brass/20 bg-obsidian/90 p-4 space-y-2.5 shadow-xl font-sans">
                    <div className="flex items-center gap-1.5 text-[10px] text-brass uppercase font-semibold tracking-wider">
                      <Feather className="h-3 w-3" />
                      <span>Suggested Continuations</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between rounded-lg bg-ember/90 px-3.5 py-2 text-warm font-medium text-xs shadow-md">
                        <span>a quiet sunset</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                      <div className="px-3.5 py-1.5 text-warm/60 text-xs hover:text-warm transition-colors cursor-pointer">
                        soft shades of orange
                      </div>
                      <div className="px-3.5 py-1.5 text-warm/60 text-xs hover:text-warm transition-colors cursor-pointer">
                        a deeper shade of gold
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Key Features Section */}
      <section id="features" className="border-t border-brass/15 py-24 scroll-mt-20 min-h-[75vh] flex items-center">
        <div className="mx-auto max-w-6xl px-6 w-full">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            {/* Left Column Heading */}
            <div className="lg:col-span-4 space-y-4">
              <span className="text-xs tracking-[0.25em] text-brass uppercase font-bold block">
                KEY FEATURES
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-warm leading-tight">
                Built for the way<br />you think and write.
              </h2>
              <div className="h-0.5 w-12 bg-brass/50 pt-1" />
            </div>

            {/* Right Column 4 Feature Cards */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-brass/10 border border-brass/25 text-brass flex items-center justify-center">
                  <Target className="h-5 w-5" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-warm">Context-Aware Suggestions</h3>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">
                  Looks at your full text, not just the last few words.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-brass/10 border border-brass/25 text-brass flex items-center justify-center">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-warm">Natural Continuation</h3>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">
                  Keeps your grammar, meaning, tone and flow intact.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-brass/10 border border-brass/25 text-brass flex items-center justify-center">
                  <Sliders className="h-5 w-5" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-warm">Multiple Writing Modes</h3>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">
                  Casual, Professional, Academic, Creative, Email and Social.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-brass/10 border border-brass/25 text-brass flex items-center justify-center">
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-warm">Writing History</h3>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">
                  Revisit past sessions and accepted suggestions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How It Works Section */}
      <section className="border-t border-brass/15 py-24">
        <div className="mx-auto max-w-6xl px-6 space-y-10">
          <span className="text-xs tracking-[0.25em] text-brass uppercase font-bold block">
            HOW IT WORKS
          </span>

          <div className="grid md:grid-cols-3 gap-8 relative items-center">
            {/* Step 1 */}
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full border border-brass/40 bg-obsidian flex items-center justify-center text-sm sm:text-base font-serif text-brass shrink-0 font-bold shadow-lg">
                01
              </div>
              <div className="space-y-1 min-w-0">
                <h4 className="text-base sm:text-lg font-bold text-warm uppercase tracking-widest">WRITE</h4>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">Start with your own words.</p>
              </div>
              <div className="hidden md:block flex-1 h-px bg-brass/20 ml-2" />
            </div>

            {/* Step 2 */}
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full border border-brass/40 bg-obsidian flex items-center justify-center text-sm sm:text-base font-serif text-brass shrink-0 font-bold shadow-lg">
                02
              </div>
              <div className="space-y-1 min-w-0">
                <h4 className="text-base sm:text-lg font-bold text-warm uppercase tracking-widest">UNDERSTAND</h4>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">Reads the full context, topic and intent.</p>
              </div>
              <div className="hidden md:block flex-1 h-px bg-brass/20 ml-2" />
            </div>

            {/* Step 3 */}
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full border border-brass/40 bg-obsidian flex items-center justify-center text-sm sm:text-base font-serif text-brass shrink-0 font-bold shadow-lg">
                03
              </div>
              <div className="space-y-1 min-w-0">
                <h4 className="text-base sm:text-lg font-bold text-warm uppercase tracking-widest">CONTINUE</h4>
                <p className="text-xs sm:text-sm text-warm/70 leading-relaxed">Choose a natural continuation and keep writing.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Bottom Philosophy Banner Section */}
      <section id="about" className="border-t border-brass/15 py-24 scroll-mt-20 min-h-[70vh] flex items-center">
        <div className="mx-auto max-w-6xl px-6 w-full">
          <div className="rounded-2xl border border-brass/20 bg-surface/30 p-8 sm:p-12 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
            {/* Subtle Ambient Background Wave Glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-brass/5 via-transparent to-ember/5 pointer-events-none" />

            {/* Content Left */}
            <div className="space-y-4 relative z-10 flex-1">
              <span className="text-xs tracking-[0.25em] text-brass uppercase font-bold block">
                ABOUT WORDWISE
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-warm leading-tight">
                Writing should still sound like you.
              </h2>
              <p className="text-xs sm:text-sm text-warm/75 max-w-xl leading-relaxed">
                Wordwise is designed to assist the writing process without taking it over. Instead of rewriting your thoughts, it focuses on one small but meaningful moment — helping you find what could naturally come next.
              </p>
            </div>

            {/* Content Right Quote */}
            <div className="relative z-10 shrink-0 border-t lg:border-t-0 lg:border-l border-brass/20 pt-6 lg:pt-0 lg:pl-10 text-left w-full lg:w-auto">
              <p className="font-serif italic text-warm/90 text-base sm:text-lg leading-relaxed">
                Your words lead.<br />
                <span className="text-brass font-normal">Wordwise follows.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Footer */}
      <footer className="border-t border-brass/15 py-8 text-xs text-warm/50">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>Wordwise © 2026. All rights reserved.</span>
          <div className="flex gap-6">
            <a href="#top" onClick={(e) => scrollToSection("top", e)} className="hover:text-brass transition-colors">Home</a>
            <a href="#features" onClick={(e) => scrollToSection("features", e)} className="hover:text-brass transition-colors">Features</a>
            <a href="#about" onClick={(e) => scrollToSection("about", e)} className="hover:text-brass transition-colors">About</a>
          </div>
        </div>
      </footer>
    </main>
  );
}


