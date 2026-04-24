import { MLCEngine, CreateMLCEngine, InitProgressReport } from "@mlc-ai/web-llm";

export const LOCAL_MODEL_ID = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC"; // Only ~400MB, 4-bit quantized

let enginePromise: Promise<MLCEngine> | null = null;
let activeEngine: MLCEngine | null = null;
let downloadProgress = "";

export function getDownloadProgress() {
  return downloadProgress;
}

export function isLocalEngineReady() {
  return activeEngine !== null;
}

export async function getLocalEngine(): Promise<MLCEngine | null> {
  if (activeEngine) return activeEngine;
  if (enginePromise) return enginePromise;

  try {
    // Check if WebGPU is available in this browser
    if (!(navigator as any).gpu) {
      console.warn("WebGPU not supported. Falling back to cloud APIs.");
      return null;
    }

    enginePromise = CreateMLCEngine(LOCAL_MODEL_ID, {
      initProgressCallback: (progress: InitProgressReport) => {
        downloadProgress = progress.text;
        // Dispatch custom event so the UI can update
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("local-ai-progress", { detail: progress.text }));
        }
      },
    });

    activeEngine = await enginePromise;
    downloadProgress = "Ready";
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("local-ai-progress", { detail: "Ready" }));
    }
    return activeEngine;
  } catch (error) {
    console.error("Failed to initialize Local AI:", error);
    return null;
  }
}
