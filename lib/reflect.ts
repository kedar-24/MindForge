import type { ResponseType } from "@/types";
import type {
  ReflectRequestBody,
  ReflectResponseBody,
  ReflectErrorBody,
} from "@/app/api/reflect/route";

import { getLocalEngine } from "./local-ai";

export type ReflectResult =
  | { isSuccess: true; reflectionPrompt: string }
  | { isSuccess: false; errorMessage: string };

const responseTypeDescriptions: Record<ResponseType, string> = {
  avoided: "avoided (backed away from the situation)",
  faced: "faced (confronted it directly)",
  partial: "partially met (attempted but didn't fully engage)",
};

const LOCAL_REFLECT_PROMPT = `You are a compassionate mindfulness coach.
Generate ONE short, non-judgmental reflection question (max 20 words) based on the user's situation. Output only the question.`;

export async function fetchAiReflectionPrompt(
  situation: string,
  discomfortLevel: number,
  responseType: ResponseType,
): Promise<ReflectResult> {
  try {
    const engine = await getLocalEngine();
    if (engine) {
      const reply = await engine.chat.completions.create({
        messages: [
          { role: "system", content: LOCAL_REFLECT_PROMPT },
          { role: "user", content: `Situation: "${situation}"\nDiscomfort: ${discomfortLevel}/10\nResponse: ${responseTypeDescriptions[responseType]}` }
        ]
      });
      const rawTextResponse = reply.choices[0].message.content ?? "";
      const prompt = rawTextResponse.trim().replace(/^["']|["']$/g, "").trim();
      return { isSuccess: true, reflectionPrompt: prompt || "What is this feeling trying to tell you?" };
    }

    // Cloud API Fallback
    const requestBody: ReflectRequestBody = {
      situation,
      discomfortLevel,
      responseType,
    };

    const response = await fetch("/api/reflect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = (await response.json()) as
      | ReflectResponseBody
      | ReflectErrorBody;

    if (!response.ok) {
      const errorBody = data as ReflectErrorBody;
      return {
        isSuccess: false,
        errorMessage: errorBody.error ?? `HTTP ${response.status}`,
      };
    }

    const successBody = data as ReflectResponseBody;
    return { isSuccess: true, reflectionPrompt: successBody.reflectionPrompt };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Network request failed";
    return { isSuccess: false, errorMessage: message };
  }
}
