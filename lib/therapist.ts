import type {
  TherapistRequestBody,
  TherapistResponseBody,
  TherapistErrorBody,
} from "@/app/api/therapist/route";

import { getLocalEngine } from "./local-ai";

export type TherapistResult =
  | { isSuccess: true; insight: string; distortion?: string }
  | { isSuccess: false; errorMessage: string };

const LOCAL_PROMPT = `You are a deeply empathetic, highly experienced senior therapist responding to a mental "brain dump".
Provide your response as strict JSON with two keys:
1. "distortion": ONE primary Cognitive Distortion present (e.g. Catastrophizing, All-or-Nothing, Mind Reading, Emotional Reasoning). If none, use empty string.
2. "insight": ONE compassionate paragraph (max 4 sentences) validating feelings and offering perspective.

Output ONLY valid JSON. Nothing else.`;

export async function fetchTherapistInsight(
  rawText: string,
): Promise<TherapistResult> {
  if (!rawText.trim()) {
    return { isSuccess: false, errorMessage: "Empty input" };
  }

  try {
    const engine = await getLocalEngine();
    if (engine) {
      const reply = await engine.chat.completions.create({
        messages: [
          { role: "system", content: LOCAL_PROMPT },
          { role: "user", content: `Raw thoughts: "${rawText}"` }
        ]
      });
      const rawTextResponse = reply.choices[0].message.content ?? "";
      let insight = "";
      let distortion: string | undefined;
      
      try {
        const startIdx = rawTextResponse.indexOf('{');
        const endIdx = rawTextResponse.lastIndexOf('}');
        const cleanJson = rawTextResponse.slice(startIdx, endIdx + 1);
        const parsed = JSON.parse(cleanJson);
        insight = parsed.insight?.trim();
        distortion = parsed.distortion?.trim() || undefined;
      } catch {
        insight = rawTextResponse.trim().replace(/^```json|```$/g, "").trim();
      }
      return { isSuccess: true, insight: insight || "I'm holding space for what you've shared.", distortion };
    }
    
    // Cloud API Fallback
    const requestBody: TherapistRequestBody = { rawText };

    const response = await fetch("/api/therapist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = (await response.json()) as
      | TherapistResponseBody
      | TherapistErrorBody;

    if (!response.ok) {
      const errorBody = data as TherapistErrorBody;
      return {
        isSuccess: false,
        errorMessage: errorBody.error ?? `HTTP ${response.status}`,
      };
    }

    const successBody = data as TherapistResponseBody;
    return { isSuccess: true, insight: successBody.insight, distortion: successBody.distortion };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Network request failed";
    return { isSuccess: false, errorMessage: message };
  }
}
