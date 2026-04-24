"use client";

import React, { useEffect, useState } from "react";
import { getLocalEngine } from "@/lib/local-ai";

export function LocalAIStatus() {
  const [status, setStatus] = useState<string>("Initializing...");
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // Listen for progress updates
    const handleProgress = (e: CustomEvent<string>) => {
      setStatus(e.detail);
      if (e.detail === "Ready") {
        setIsReady(true);
      }
    };
    window.addEventListener("local-ai-progress", handleProgress as EventListener);

    // Fire off the background loading process immediately on mount
    getLocalEngine()
      .then((engine) => {
        if (!engine) {
          setStatus("Unavailable (WebGPU required)");
          setHasError(true);
        } else {
          setIsReady(true);
          setStatus("Local AI Active");
        }
      })
      .catch(() => {
        setStatus("Failed to load local AI");
        setHasError(true);
      });

    return () => {
      window.removeEventListener("local-ai-progress", handleProgress as EventListener);
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-full border border-white/10 bg-black/50 px-4 py-2 text-xs font-medium backdrop-blur-md transition-all shadow-lg hover:bg-black/70 max-w-[300px]">
      {isReady ? (
        <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : hasError ? (
        <svg className="w-4 h-4 text-rose-400 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ) : (
        <svg className="w-4 h-4 text-sky-400 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      
      <span className={`truncate ${isReady ? "text-emerald-100/90" : hasError ? "text-rose-200/50" : "text-sky-100"}`}>
        {hasError ? status : isReady ? "100% Privacy: Local AI Active" : status}
      </span>
    </div>
  );
}
