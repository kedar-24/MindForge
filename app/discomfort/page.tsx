"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DiscomfortForm } from "@/components/DiscomfortForm";
import { getFromStorage, saveToStorage, STORAGE_KEYS } from "@/lib/storage";
import type { DiscomfortEntry } from "@/types";

const responseTone: Record<DiscomfortEntry["responseType"], string> = {
  avoided: "text-amber-100 bg-amber-200/10 border-amber-200/20",
  faced: "text-emerald-100 bg-emerald-200/10 border-emerald-200/20",
  partial: "text-sky-100 bg-sky-200/10 border-sky-200/20",
};

export default function DiscomfortPage() {
  const [entries, setEntries] = useState<DiscomfortEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setEntries(
      getFromStorage<DiscomfortEntry[]>(
        STORAGE_KEYS.discomfortEntries,
        [],
      ),
    );
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      saveToStorage(STORAGE_KEYS.discomfortEntries, entries);
    }
  }, [entries, loaded]);

  function handleSubmit(entry: DiscomfortEntry) {
    setEntries((current) => [entry, ...current]);
  }

  function handleDelete(id: string) {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }

  return (
    <section className="grid gap-8 lg:grid-cols-[0.9fr_1fr]">
      <div>
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.22em] text-emerald-200/70">
          Discomfort tracker
        </p>
        <h1 className="text-4xl font-semibold text-slate-50">
          Track what you meet at the edge.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
          Log difficult situations without judgment, then notice how your
          response changes over time.
        </p>

        <div className="mt-6">
          <DiscomfortForm onSubmit={handleSubmit} />
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-50">Entries</h2>
          <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-400">
            {entries.length} total
          </span>
        </div>

        {entries.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm leading-6 text-slate-500"
          >
            Your discomfort entries will collect here.
          </motion.div>
        ) : (
          <div className="grid gap-3">
            <AnimatePresence>
              {entries.map((entry) => (
                <motion.article
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 shadow-xl shadow-black/15"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm leading-6 text-slate-100">
                        {entry.situation}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
                          Level {entry.discomfortLevel}/10
                        </span>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs capitalize ${responseTone[entry.responseType]}`}
                        >
                          {entry.responseType}
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-500">
                          {entry.createdAt.toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="shrink-0 rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400 transition hover:border-rose-200/30 hover:bg-rose-300/10 hover:text-rose-100"
                      aria-label="Delete discomfort entry"
                    >
                      Remove
                    </button>
                  </div>

                  {entry.reflection ? (
                    <p className="mt-4 border-t border-white/10 pt-4 text-sm leading-6 text-slate-400">
                      {entry.reflection}
                    </p>
                  ) : null}
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
