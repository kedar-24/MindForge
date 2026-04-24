import { NextRequest, NextResponse } from "next/server";
import type { ResponseType } from "@/types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const FALLBACK_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free"
];

export interface ReflectRequestBody {
  situation: string;
  discomfortLevel: number;
  responseType: ResponseType;
}

export interface ReflectResponseBody {
  reflectionPrompt: string;
}

export interface ReflectErrorBody {
  error: string;
}

const MAX_SITUATION_LENGTH = 500;

const responseTypeDescriptions: Record<ResponseType, string> = {
  avoided: "avoided (backed away from the situation)",
  faced: "faced (confronted it directly)",
  partial: "partially met (attempted but didn't fully engage)",
};

function buildInstructionPrompt(body: ReflectRequestBody): string {
  return `[INST] You are a compassionate mindfulness coach. A user logged this difficult situation:

Situation: "${body.situation}"
Discomfort level: ${body.discomfortLevel}/10
How they responded: ${responseTypeDescriptions[body.responseType]}

Write ONE short, non-judgmental reflection question (max 20 words) to help them understand themselves better. Output only the question, nothing else. [/INST]`;
}

interface HuggingFaceTextGenResponse {
  generated_text: string;
}

function extractGeneratedQuestion(rawText: string): string {
  // Strip the instruction prompt prefix and any whitespace
  const instructionEndMarker = "[/INST]";
  const markerIndex = rawText.lastIndexOf(instructionEndMarker);
  const generatedPart =
    markerIndex !== -1
      ? rawText.slice(markerIndex + instructionEndMarker.length)
      : rawText;

  return generatedPart.trim().replace(/^["']|["']$/g, "").trim();
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<ReflectResponseBody | ReflectErrorBody>> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey || apiKey === "sk-or-v1-YOUR_OPENROUTER_TOKEN_HERE") {
    return NextResponse.json(
      {
        error:
          "OPENROUTER_API_KEY is not configured. Add it to .env.local and restart.",
      },
      { status: 503 },
    );
  }

  let body: ReflectRequestBody;
  try {
    body = (await request.json()) as ReflectRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    typeof body.situation !== "string" ||
    body.situation.trim().length === 0
  ) {
    return NextResponse.json(
      { error: "situation must be a non-empty string" },
      { status: 422 },
    );
  }

  if (
    typeof body.discomfortLevel !== "number" ||
    body.discomfortLevel < 1 ||
    body.discomfortLevel > 10
  ) {
    return NextResponse.json(
      { error: "discomfortLevel must be a number between 1 and 10" },
      { status: 422 },
    );
  }

  const sanitisedBody: ReflectRequestBody = {
    situation: body.situation.trim().slice(0, MAX_SITUATION_LENGTH),
    discomfortLevel: body.discomfortLevel,
    responseType: body.responseType,
  };

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "MindForge",
      },
      body: JSON.stringify({
        models: FALLBACK_MODELS,
        messages: [{ role: "user", content: buildInstructionPrompt(sanitisedBody) }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content ?? "";
    const reflectionPrompt = extractGeneratedQuestion(rawText);

    if (!reflectionPrompt) {
      return NextResponse.json(
        { error: "AI returned an empty response." },
        { status: 502 },
      );
    }

    return NextResponse.json({ reflectionPrompt });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown generation error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
