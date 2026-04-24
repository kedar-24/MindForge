"use client";

import type { ThoughtCategory } from "@/types";

interface CategorySelectorProps {
  value: ThoughtCategory;
  onChange: (category: ThoughtCategory) => void;
}

const categories: Array<{ value: ThoughtCategory; label: string; tone: string }> =
  [
    {
      value: "thought",
      label: "Thought",
      tone: "data-[active=true]:border-slate-200/50 data-[active=true]:bg-slate-200/15",
    },
    {
      value: "worry",
      label: "Worry",
      tone: "data-[active=true]:border-amber-200/50 data-[active=true]:bg-amber-200/15",
    },
    {
      value: "action",
      label: "Action",
      tone: "data-[active=true]:border-emerald-200/50 data-[active=true]:bg-emerald-200/15",
    },
    {
      value: "ignore",
      label: "Ignore",
      tone: "data-[active=true]:border-zinc-200/35 data-[active=true]:bg-zinc-200/10",
    },
  ];

export function CategorySelector({ value, onChange }: CategorySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Thought category">
      {categories.map((category) => (
        <button
          key={category.value}
          type="button"
          data-active={value === category.value}
          onClick={() => onChange(category.value)}
          className={`rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.06] ${category.tone}`}
        >
          {category.label}
        </button>
      ))}
    </div>
  );
}
