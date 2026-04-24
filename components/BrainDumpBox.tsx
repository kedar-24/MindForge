"use client";

import { FormEvent, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { parseThoughts } from "@/lib/parser";
import { classifyThoughts } from "@/lib/classify";
import { fetchTherapistInsight } from "@/lib/therapist";
import type { Thought, ThoughtClassification } from "@/types";

interface TherapistData {
  insight: string;
  distortion?: string;
}

interface BrainDumpBoxProps {
  onSubmit: (thoughts: Thought[], therapistData?: TherapistData | string) => void;
}

const honestPrompts = [
  "Are you avoiding this?",
  "What is the smallest step you can take?",
  "Is this a fact, a fear, or a task?",
];

type SubmitState =
  | { kind: "idle" }
  | { kind: "classifying" }
  | { kind: "error"; message: string };

function buildThoughtsWithClassification(
  texts: string[],
  classifications: ThoughtClassification[],
): Thought[] {
  return texts.map((text, index) => {
    const classification = classifications[index];
    return {
      id: crypto.randomUUID(),
      text,
      // Auto-apply the AI category so the user sees a useful default
      category: classification?.aiCategory ?? "thought",
      createdAt: new Date(),
      aiClassification: classification,
    };
  });
}

function buildThoughtsWithoutClassification(texts: string[]): Thought[] {
  return texts.map((text) => ({
    id: crypto.randomUUID(),
    text,
    category: "thought" as const,
    createdAt: new Date(),
  }));
}

export function BrainDumpBox({ onSubmit }: BrainDumpBoxProps) {
  const [input, setInput] = useState("");
  const [honestMode, setHonestMode] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ kind: "idle" });

  const isClassifying = submitState.kind === "classifying";
  const hasError = submitState.kind === "error";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const texts = parseThoughts(input);
    if (texts.length === 0) {
      return;
    }

    setSubmitState({ kind: "classifying" });

    // Fire both the thought classifier and the overarching therapist insight in parallel
    const [classifyResult, therapistResult] = await Promise.all([
      classifyThoughts(texts),
      fetchTherapistInsight(input),
    ]);

    const finalInsight = therapistResult.isSuccess
      ? { insight: therapistResult.insight, distortion: therapistResult.distortion }
      : `⚠️ AI Therapist Info: ${therapistResult.errorMessage}`;

    if (classifyResult.isSuccess) {
      const thoughts = buildThoughtsWithClassification(
        texts,
        classifyResult.classifications,
      );
      onSubmit(thoughts, finalInsight);
      setInput("");
      setSubmitState({ kind: "idle" });
    } else {
      // Graceful degradation: still add thoughts but without AI classification
      const thoughts = buildThoughtsWithoutClassification(texts);
      onSubmit(thoughts, finalInsight);
      setInput("");
      setSubmitState({ kind: "error", message: classifyResult.errorMessage });
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/20"
    >
      <div className="flex flex-col gap-4">
        <textarea
          id="brain-dump-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="What's on your mind?"
          disabled={isClassifying}
          className="min-h-64 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-base leading-7 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-200/40 focus:bg-black/25 focus:ring-4 focus:ring-emerald-200/10 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex w-fit cursor-pointer items-center gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              id="honest-mode-toggle"
              checked={honestMode}
              onChange={(event) => setHonestMode(event.target.checked)}
              className="h-4 w-4 accent-emerald-200"
            />
            Be honest with me
          </label>

          <button
            id="forge-clarity-btn"
            type="submit"
            className="relative flex items-center justify-center gap-2 rounded-full bg-emerald-200 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={input.trim().length === 0 || isClassifying}
          >
            {isClassifying ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-800 border-t-transparent" />
                AI classifying…
              </>
            ) : (
              "Forge clarity"
            )}
          </button>
        </div>

        <AnimatePresence>
          {isClassifying && (
            <motion.p
              key="classifying-status"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 text-xs text-emerald-200/70"
            >
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Reading your thoughts with AI… usually takes 2–5 seconds.
            </motion.p>
          )}

          {hasError && (
            <motion.div
              key="ai-error"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-xl border border-amber-200/20 bg-amber-200/[0.06] px-4 py-3"
            >
              <p className="text-xs leading-5 text-amber-100/80">
                <span className="font-semibold">AI unavailable</span> — your
                thoughts were saved without classification.{" "}
                <span className="opacity-60">{(submitState as Extract<SubmitState, { kind: "error" }>).message}</span>
              </p>
              <button
                type="button"
                onClick={() => setSubmitState({ kind: "idle" })}
                className="mt-1 text-xs text-amber-200/60 underline-offset-2 hover:underline"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {honestMode ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid gap-2 border-t border-white/10 pt-4 sm:grid-cols-3"
          >
            {honestPrompts.map((prompt) => (
              <p
                key={prompt}
                className="rounded-xl border border-emerald-100/10 bg-emerald-100/[0.045] px-3 py-2 text-xs leading-5 text-emerald-50/80"
              >
                {prompt}
              </p>
            ))}
          </motion.div>
        ) : null}
      </div>
    </motion.form>
  );
}
