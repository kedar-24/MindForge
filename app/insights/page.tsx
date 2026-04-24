"use client";

import { useEffect, useState } from "react";
import { InsightCharts } from "@/components/InsightCharts";
import { getFromStorage, STORAGE_KEYS } from "@/lib/storage";
import type { DiscomfortEntry, Thought } from "@/types";

export default function InsightsPage() {
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [discomfortEntries, setDiscomfortEntries] = useState<
    DiscomfortEntry[]
  >([]);

  useEffect(() => {
    setThoughts(getFromStorage<Thought[]>(STORAGE_KEYS.thoughts, []));
    setDiscomfortEntries(
      getFromStorage<DiscomfortEntry[]>(
        STORAGE_KEYS.discomfortEntries,
        [],
      ),
    );
  }, []);

  return (
    <section className="grid gap-8">
      <div>
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.22em] text-emerald-200/70">
          Insights
        </p>
        <h1 className="text-4xl font-semibold text-slate-50">
          Patterns without pressure.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
          A simple read on your total entries, how often you faced discomfort,
          and the average weight of what you logged.
        </p>
      </div>

      <InsightCharts
        thoughts={thoughts}
        discomfortEntries={discomfortEntries}
      />
    </section>
  );
}
