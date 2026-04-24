"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrainDumpBox } from "@/components/BrainDumpBox";
import { ThoughtCard } from "@/components/ThoughtCard";
import { getFromStorage, saveToStorage, STORAGE_KEYS } from "@/lib/storage";
import type { Thought, ThoughtCategory } from "@/types";

export default function BrainDumpPage() {
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [latestInsight, setLatestInsight] = useState<string | null>(null);
  const [latestDistortion, setLatestDistortion] = useState<string | null>(null);

  useEffect(() => {
    setThoughts(getFromStorage<Thought[]>(STORAGE_KEYS.thoughts, []));
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      saveToStorage(STORAGE_KEYS.thoughts, thoughts);
    }
  }, [isLoaded, thoughts]);

  // BrainDumpBox now passes fully-formed Thought objects with AI classification
  function handleAddThoughts(newThoughts: Thought[], therapistData?: string | { insight: string; distortion?: string }) {
    setThoughts((current) => [...newThoughts, ...current]);
    if (therapistData) {
      if (typeof therapistData === "string") {
        setLatestInsight(therapistData);
        setLatestDistortion(null);
      } else {
        setLatestInsight(therapistData.insight);
        setLatestDistortion(therapistData.distortion || null);
      }
    }
  }

  function handleCategoryChange(id: string, category: ThoughtCategory) {
    setThoughts((current) =>
      current.map((thought) =>
        thought.id === id ? { ...thought, category } : thought,
      ),
    );
  }

  function handleDelete(id: string) {
    setThoughts((current) => current.filter((thought) => thought.id !== id));
  }

  const aiClassifiedCount = thoughts.filter(
    (t) => t.aiClassification !== undefined,
  ).length;

  return (
    <section className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
      <div>
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.22em] text-emerald-200/70">
          Brain dump
        </p>
        <h1 className="text-4xl font-semibold text-slate-50">
          Put it down before you solve it.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
          Write freely. MindForge splits your dump into individual thoughts and
          uses AI to suggest a category for each one.
        </p>

        <div className="mt-6">
          <BrainDumpBox onSubmit={handleAddThoughts} />
        </div>

        <AnimatePresence>
          {latestInsight && (
            <motion.div
              key="therapist-insight"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mt-6 rounded-2xl border border-sky-200/20 bg-sky-200/[0.04] p-5 shadow-xl shadow-black/15"
            >
               <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex items-center flex-wrap gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-200/50">
                    ✦ Therapist Perspective
                  </p>
                  {latestDistortion && (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[9px] font-medium text-rose-300">
                      Detected: {latestDistortion}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLatestInsight(null)}
                  className="text-xs text-sky-200/40 hover:text-sky-200/80 transition"
                >
                  Dismiss
                </button>
              </div>
              <p className="text-sm leading-7 text-sky-50/90">
                {latestInsight}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-50">
            Sorted thoughts
          </h2>
          <div className="flex items-center gap-2">
            {aiClassifiedCount > 0 && (
              <span className="rounded-full border border-emerald-200/20 bg-emerald-200/[0.07] px-3 py-1 text-xs text-emerald-200/70">
                ✦ {aiClassifiedCount} AI-tagged
              </span>
            )}
            <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-400">
              {thoughts.length} total
            </span>
          </div>
        </div>

        {thoughts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm leading-6 text-slate-500"
          >
            Your thoughts will appear here as calm, AI-sorted pieces.
          </motion.div>
        ) : (
          <div className="grid gap-3">
            <AnimatePresence>
              {thoughts.map((thought) => (
                <ThoughtCard
                  key={thought.id}
                  thought={thought}
                  onCategoryChange={handleCategoryChange}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
