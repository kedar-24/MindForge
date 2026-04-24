"use client";

import { FormEvent, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { DiscomfortEntry, ResponseType } from "@/types";
import { fetchAiReflectionPrompt } from "@/lib/reflect";

interface DiscomfortFormProps {
  onSubmit: (entry: DiscomfortEntry) => void;
}

const responseOptions: Array<{ value: ResponseType; label: string; description: string }> = [
  { value: "avoided", label: "Avoided", description: "I backed away" },
  { value: "faced", label: "Faced", description: "I met it head-on" },
  { value: "partial", label: "Partial", description: "I tried, somewhat" },
];

type FormState =
  | { kind: "idle" }
  | { kind: "generating-reflection" }
  | { kind: "reflection-error"; message: string };

export function DiscomfortForm({ onSubmit }: DiscomfortFormProps) {
  const [situation, setSituation] = useState("");
  const [discomfortLevel, setDiscomfortLevel] = useState(5);
  const [responseType, setResponseType] = useState<ResponseType>("partial");
  const [reflection, setReflection] = useState("");
  const [honestMode, setHonestMode] = useState(false);
  const [formState, setFormState] = useState<FormState>({ kind: "idle" });
  const [aiPromptSuggestion, setAiPromptSuggestion] = useState<string | null>(null);

  const isGenerating = formState.kind === "generating-reflection";
  const hasReflectionError = formState.kind === "reflection-error";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!situation.trim()) {
      return;
    }

    const entry: DiscomfortEntry = {
      id: crypto.randomUUID(),
      situation: situation.trim(),
      discomfortLevel,
      responseType,
      reflection: reflection.trim() || undefined,
      createdAt: new Date(),
    };

    // Fire-and-forget AI reflection: submit the entry immediately, then
    // enrich it with an AI prompt asynchronously so the user isn't blocked.
    onSubmit(entry);
    resetForm();

    // Kick off AI reflection in background with a separate visual indicator
    setFormState({ kind: "generating-reflection" });
    const result = await fetchAiReflectionPrompt(
      entry.situation,
      entry.discomfortLevel,
      entry.responseType,
    );

    if (result.isSuccess) {
      setAiPromptSuggestion(result.reflectionPrompt);
      setFormState({ kind: "idle" });
    } else {
      setFormState({ kind: "reflection-error", message: result.errorMessage });
    }
  }

  function resetForm() {
    setSituation("");
    setDiscomfortLevel(5);
    setResponseType("partial");
    setReflection("");
    setAiPromptSuggestion(null);
  }

  return (
    <div className="grid gap-4">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/20"
      >
        <div className="grid gap-5">
          <label className="grid gap-2 text-sm text-slate-300" htmlFor="discomfort-situation">
            Situation
            <input
              id="discomfort-situation"
              value={situation}
              onChange={(event) => setSituation(event.target.value)}
              placeholder="What felt uncomfortable?"
              className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-200/40 focus:ring-4 focus:ring-emerald-200/10"
            />
          </label>

          <label className="grid gap-3 text-sm text-slate-300" htmlFor="discomfort-level">
            <span className="flex items-center justify-between">
              Discomfort level
              <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-emerald-100">
                {discomfortLevel}/10
              </span>
            </span>
            <input
              id="discomfort-level"
              type="range"
              min="1"
              max="10"
              value={discomfortLevel}
              onChange={(event) => setDiscomfortLevel(Number(event.target.value))}
              className="accent-emerald-200"
            />
          </label>

          <fieldset className="grid gap-2">
            <legend className="text-sm text-slate-300">Response</legend>
            <div className="grid grid-cols-3 gap-2">
              {responseOptions.map((option) => (
                <button
                  key={option.value}
                  id={`response-${option.value}`}
                  type="button"
                  data-active={responseType === option.value}
                  onClick={() => setResponseType(option.value)}
                  className="grid gap-0.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left transition hover:border-white/20 hover:bg-white/[0.06] data-[active=true]:border-emerald-200/50 data-[active=true]:bg-emerald-200/15 data-[active=true]:text-emerald-50"
                >
                  <span className="text-sm font-medium text-slate-200">{option.label}</span>
                  <span className="text-[10px] text-slate-500">{option.description}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="grid gap-2 text-sm text-slate-300" htmlFor="discomfort-reflection">
            <span className="flex items-center gap-2">
              Reflection
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-500">
                optional
              </span>
            </span>
            <textarea
              id="discomfort-reflection"
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              placeholder="What did this teach you?"
              className="min-h-28 resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-200/40 focus:ring-4 focus:ring-emerald-200/10"
            />
          </label>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex w-fit cursor-pointer items-center gap-3 text-sm text-slate-300">
              <input
                id="discomfort-honest-mode"
                type="checkbox"
                checked={honestMode}
                onChange={(event) => setHonestMode(event.target.checked)}
                className="h-4 w-4 accent-emerald-200"
              />
              Be honest with me
            </label>

            <button
              id="save-discomfort-btn"
              type="submit"
              disabled={!situation.trim() || isGenerating}
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-200 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save entry
            </button>
          </div>

          {honestMode ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl border border-emerald-100/10 bg-emerald-100/[0.045] px-3 py-2 text-xs leading-5 text-emerald-50/80"
            >
              What would facing just 10% of this look like?
            </motion.p>
          ) : null}
        </div>
      </motion.form>

      {/* AI reflection prompt status — appears below form after submission */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            key="ai-generating"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center gap-3 rounded-xl border border-emerald-200/15 bg-emerald-200/[0.05] px-4 py-3"
          >
            <span className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
            <p className="text-xs text-emerald-200/70">
              AI is generating a reflection question for your entry…
            </p>
          </motion.div>
        )}

        {aiPromptSuggestion && formState.kind === "idle" && (
          <motion.div
            key="ai-reflection-suggestion"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-emerald-200/20 bg-emerald-200/[0.06] px-4 py-3"
          >
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/50">
              ✦ AI reflection prompt for your last entry
            </p>
            <p className="text-sm leading-6 text-emerald-50/90">
              {aiPromptSuggestion}
            </p>
            <button
              type="button"
              onClick={() => setAiPromptSuggestion(null)}
              className="mt-2 text-[10px] text-emerald-200/40 underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </motion.div>
        )}

        {hasReflectionError && (
          <motion.div
            key="ai-reflect-error"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-amber-200/15 bg-amber-200/[0.04] px-4 py-3"
          >
            <p className="text-xs text-amber-200/60">
              AI reflection unavailable for this entry.{" "}
              <span className="opacity-60">
                {(formState as Extract<FormState, { kind: "reflection-error" }>).message}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setFormState({ kind: "idle" })}
              className="mt-1 text-[10px] text-amber-200/40 underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
