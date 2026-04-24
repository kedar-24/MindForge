"use client";

import { motion } from "framer-motion";
import type { DiscomfortEntry, Thought, ThoughtCategory } from "@/types";

interface InsightChartsProps {
  thoughts: Thought[];
  discomfortEntries: DiscomfortEntry[];
}

function asPercent(value: number): string {
  return `${Math.round(value)}%`;
}

const THOUGHT_CATEGORY_CONFIG: Record<
  ThoughtCategory,
  { label: string; tone: string; barTone: string }
> = {
  thought: {
    label: "Neutral",
    tone: "text-slate-300 border-slate-400/20 bg-slate-400/10",
    barTone: "bg-slate-400",
  },
  worry: {
    label: "Worry",
    tone: "text-amber-200 border-amber-200/20 bg-amber-200/10",
    barTone: "bg-amber-300",
  },
  action: {
    label: "Action",
    tone: "text-emerald-200 border-emerald-200/20 bg-emerald-200/10",
    barTone: "bg-emerald-300",
  },
  ignore: {
    label: "Released",
    tone: "text-zinc-400 border-zinc-400/20 bg-zinc-400/10",
    barTone: "bg-zinc-400",
  },
};

export function InsightCharts({
  thoughts,
  discomfortEntries,
}: InsightChartsProps) {
  const totalEntries = thoughts.length + discomfortEntries.length;

  // ── Discomfort stats ──────────────────────────────────────────────────────
  const facedCount = discomfortEntries.filter(
    (entry) => entry.responseType === "faced",
  ).length;
  const avoidedCount = discomfortEntries.filter(
    (entry) => entry.responseType === "avoided",
  ).length;
  const partialCount = discomfortEntries.filter(
    (entry) => entry.responseType === "partial",
  ).length;

  const responseTotal = discomfortEntries.length || 1;
  const facedPercent = (facedCount / responseTotal) * 100;
  const avoidedPercent = (avoidedCount / responseTotal) * 100;
  const partialPercent = (partialCount / responseTotal) * 100;

  const averageDiscomfort =
    discomfortEntries.length === 0
      ? 0
      : discomfortEntries.reduce(
          (total, entry) => total + entry.discomfortLevel,
          0,
        ) / discomfortEntries.length;

  // ── AI classification stats ───────────────────────────────────────────────
  const aiTaggedThoughts = thoughts.filter(
    (t) => t.aiClassification !== undefined,
  );
  const isAiDataPresent = aiTaggedThoughts.length > 0;
  const aiAccuracyRate = isAiDataPresent
    ? (aiTaggedThoughts.filter(
        (t) => t.category === t.aiClassification!.aiCategory,
      ).length /
        aiTaggedThoughts.length) *
      100
    : 0;

  const categoryCounts = (
    Object.keys(THOUGHT_CATEGORY_CONFIG) as ThoughtCategory[]
  ).map((cat) => ({
    category: cat,
    count: thoughts.filter((t) => t.category === cat).length,
    aiCount: aiTaggedThoughts.filter(
      (t) => t.aiClassification!.aiCategory === cat,
    ).length,
  }));

  const thoughtTotal = thoughts.length || 1;

  const stats = [
    { label: "Total entries", value: totalEntries.toString() },
    { label: "Courage rate", value: asPercent(facedPercent) },
    {
      label: "Avg discomfort",
      value: averageDiscomfort.toFixed(1),
    },
  ];

  return (
    <div className="grid gap-5">
      {/* ── Top stat cards ── */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.07 }}
            className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-xl shadow-black/15"
          >
            <p className="text-sm text-slate-400">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-50">
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ── Response balance ── */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-xl shadow-black/15"
          aria-label="Discomfort response balance"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-50">
              Response balance
            </h2>
            <p className="text-xs text-slate-500">
              {discomfortEntries.length} entries
            </p>
          </div>

          <div className="grid gap-4">
            <Bar label="Faced" value={facedPercent} tone="bg-emerald-300" />
            <Bar label="Partial" value={partialPercent} tone="bg-sky-300" />
            <Bar label="Avoided" value={avoidedPercent} tone="bg-amber-300" />
          </div>
        </motion.section>

        {/* ── Thought category breakdown ── */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-xl shadow-black/15"
          aria-label="Thought category breakdown"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-50">
              Thought breakdown
            </h2>
            <p className="text-xs text-slate-500">{thoughts.length} thoughts</p>
          </div>

          <div className="grid gap-4">
            {categoryCounts.map(({ category, count }) => {
              const config = THOUGHT_CATEGORY_CONFIG[category];
              return (
                <Bar
                  key={category}
                  label={config.label}
                  value={(count / thoughtTotal) * 100}
                  tone={config.barTone}
                  count={count}
                />
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* ── AI classification panel ── */}
      {isAiDataPresent && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl border border-emerald-200/15 bg-emerald-200/[0.04] p-5 shadow-xl shadow-black/15"
          aria-label="AI classification accuracy"
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/50">
                ✦ AI Classification
              </p>
              <h2 className="text-base font-semibold text-slate-50">
                How well does the AI know you?
              </h2>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold text-emerald-300">
                {asPercent(aiAccuracyRate)}
              </p>
              <p className="text-xs text-slate-500">agreement rate</p>
            </div>
          </div>

          <p className="mb-4 text-xs leading-5 text-slate-400">
            When you change an AI-suggested category, you are teaching the
            system what your thought actually is. Agreement shows how often you
            kept the AI&rsquo;s suggestion.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {categoryCounts
              .filter(({ aiCount }) => aiCount > 0)
              .map(({ category, aiCount }) => {
                const config = THOUGHT_CATEGORY_CONFIG[category];
                return (
                  <div
                    key={category}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${config.tone}`}
                  >
                    <span className="text-xs font-medium">{config.label}</span>
                    <span className="text-xs font-semibold">
                      {aiCount} AI-tagged
                    </span>
                  </div>
                );
              })}
          </div>
        </motion.section>
      )}
    </div>
  );
}

interface BarProps {
  label: string;
  value: number;
  tone: string;
  count?: number;
}

function Bar({ label, value, tone, count }: BarProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="text-slate-500">
          {count !== undefined ? `${count} · ` : ""}
          {asPercent(value)}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-black/25">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`h-full rounded-full ${tone}`}
        />
      </div>
    </div>
  );
}
