"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { CategorySelector } from "@/components/CategorySelector";
import type { Thought, ThoughtCategory } from "@/types";
import { fetchDecomposition } from "@/lib/decompose";

interface ThoughtCardProps {
  thought: Thought;
  onCategoryChange: (id: string, category: ThoughtCategory) => void;
  onDelete: (id: string) => void;
}

const categoryLabels: Record<ThoughtCategory, string> = {
  thought: "Neutral thought",
  worry: "Stress signal",
  action: "Next action",
  ignore: "Release",
};

const AI_CONFIDENCE_THRESHOLD_HIGH = 0.75;
const AI_CONFIDENCE_THRESHOLD_MEDIUM = 0.5;

function formatConfidencePercent(score: number): string {
  return `${Math.round(score * 100)}%`;
}

function getConfidenceTone(score: number): string {
  if (score >= AI_CONFIDENCE_THRESHOLD_HIGH) {
    return "border-emerald-200/25 bg-emerald-200/[0.07] text-emerald-200/80";
  }
  if (score >= AI_CONFIDENCE_THRESHOLD_MEDIUM) {
    return "border-sky-200/25 bg-sky-200/[0.06] text-sky-200/70";
  }
  return "border-amber-200/20 bg-amber-200/[0.05] text-amber-200/60";
}

export function ThoughtCard({
  thought,
  onCategoryChange,
  onDelete,
}: ThoughtCardProps) {
  const [decompState, setDecompState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [decompSteps, setDecompSteps] = useState<string[]>([]);
  const [decompError, setDecompError] = useState("");

  async function handleBreakDown() {
    setDecompState("loading");
    const res = await fetchDecomposition(thought.text);
    if (res.isSuccess) {
      setDecompSteps(res.steps);
      setDecompState("success");
    } else {
      setDecompError(res.errorMessage);
      setDecompState("error");
    }
  }

  const hasAiClassification = thought.aiClassification !== undefined;
  const isAiCategoryApplied =
    hasAiClassification &&
    thought.category === thought.aiClassification!.aiCategory;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 shadow-xl shadow-black/15"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-6 text-slate-100">{thought.text}</p>

            {thought.category === "action" && (
              <div className="mt-4 border-t border-sky-300/10 pt-3">
                {decompState === "idle" && (
                  <button 
                    onClick={handleBreakDown}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition flex items-center group"
                  >
                    Break this action down 
                    <svg className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                )}
                {decompState === "loading" && (
                  <div className="flex items-center text-xs text-sky-400/70">
                    <svg className="w-3 h-3 mr-2 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Fragmenting task...
                  </div>
                )}
                {decompState === "error" && (
                  <p className="text-xs text-rose-400/80">⚠️ AI failure: {decompError}</p>
                )}
                {decompState === "success" && (
                  <div className="space-y-1.5 mt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80 mb-2">Micro-steps:</p>
                    {decompSteps.map((step, idx) => (
                      <div key={idx} className="flex items-start">
                        <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center text-[9px] mr-2 shrink-0 font-medium">
                          {idx + 1}
                        </div>
                        <span className="text-xs text-sky-100/80">{step}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-500">
                {categoryLabels[thought.category]} ·{" "}
                {thought.createdAt.toLocaleDateString()}
              </p>

              {hasAiClassification && (
                <span
                  title={`AI classified as "${thought.aiClassification!.aiCategory}" with ${formatConfidencePercent(thought.aiClassification!.aiConfidence)} confidence`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${getConfidenceTone(thought.aiClassification!.aiConfidence)}`}
                >
                  <span aria-hidden="true">✦</span>
                  AI: {thought.aiClassification!.aiCategory} ·{" "}
                  {formatConfidencePercent(
                    thought.aiClassification!.aiConfidence,
                  )}
                  {isAiCategoryApplied && (
                    <span
                      aria-label="AI suggestion applied"
                      className="ml-0.5 opacity-70"
                    >
                      ✓
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>

          <button
            id={`delete-thought-${thought.id}`}
            type="button"
            onClick={() => onDelete(thought.id)}
            className="shrink-0 rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400 transition hover:border-rose-200/30 hover:bg-rose-300/10 hover:text-rose-100"
            aria-label={`Delete thought: ${thought.text.slice(0, 40)}`}
          >
            Remove
          </button>
        </div>

        <CategorySelector
          value={thought.category}
          onChange={(category) => onCategoryChange(thought.id, category)}
        />
      </div>
    </motion.article>
  );
}
