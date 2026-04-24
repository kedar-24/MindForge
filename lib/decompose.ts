import type { DecomposeRequestBody, DecomposeResponseBody, DecomposeErrorBody } from "@/app/api/decompose/route";

import { getLocalEngine } from "./local-ai";

export type DecomposeResult =
  | { isSuccess: true; steps: string[] }
  | { isSuccess: false; errorMessage: string };

const LOCAL_DECOMPOSE_PROMPT = `You are an executive function coach. Break the overwhelming task into exactly 3 highly actionable, microscopic micro-steps.
Return ONLY a valid JSON array of 3 strings. E.g. ["Step 1", "Step 2", "Step 3"]`;

export async function fetchDecomposition(actionText: string): Promise<DecomposeResult> {
  try {
    const engine = await getLocalEngine();
    if (engine) {
      const reply = await engine.chat.completions.create({
        messages: [
          { role: "system", content: LOCAL_DECOMPOSE_PROMPT },
          { role: "user", content: `Task: "${actionText}"` }
        ]
      });
      const rawTextResponse = reply.choices[0].message.content ?? "";
      let steps: string[];
      try {
        const startIdx = rawTextResponse.indexOf('[');
        const endIdx = rawTextResponse.lastIndexOf(']');
        const cleanJson = rawTextResponse.slice(startIdx, endIdx + 1);
        steps = JSON.parse(cleanJson);
        if (!Array.isArray(steps)) throw new Error();
      } catch {
        return { isSuccess: false, errorMessage: "Local AI JSON parse failed" };
      }
      return { isSuccess: true, steps: steps.slice(0, 3) };
    }

    // Cloud API Fallback
    const requestBody: DecomposeRequestBody = { actionText };
    const response = await fetch("/api/decompose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = (await response.json()) as DecomposeResponseBody | DecomposeErrorBody;

    if (!response.ok) {
      const errorBody = data as DecomposeErrorBody;
      return { isSuccess: false, errorMessage: errorBody.error ?? `HTTP ${response.status}` };
    }

    const successBody = data as DecomposeResponseBody;
    return { isSuccess: true, steps: successBody.steps };
  } catch (error) {
    return { isSuccess: false, errorMessage: error instanceof Error ? error.message : "Network failure" };
  }
}
