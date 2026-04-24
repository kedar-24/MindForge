import { NextRequest, NextResponse } from "next/server";

export interface TherapistRequestBody {
  rawText: string;
}

export interface TherapistResponseBody {
  insight: string;
  distortion?: string;
}

export interface TherapistErrorBody {
  error: string;
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const FALLBACK_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free"
];

function buildTherapistPrompt(text: string): string {
  return `You are a clinical psychologist responding to a mental "brain dump":
"${text}"

Provide your response as STRICT, valid JSON only containing two keys:
1. "distortion": Identify ONE primary Cognitive Distortion present (e.g. Catastrophizing, All-or-Nothing, Mind Reading, Emotional Reasoning, Personalization, etc). If no clear distortion exists, return null or empty string. Keep it to just the distortion name.
2. "insight": ONE compassionate paragraph (max 4-5 sentences) validating their feelings and offering a gentle perspective shift.

Example output:
{
  "distortion": "Catastrophizing",
  "insight": "It completely makes sense that you feel this way..."
}

Do not include markdown blocks, backticks, or other text. ONLY JSON.`;
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<TherapistResponseBody | TherapistErrorBody>> {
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

  let body: TherapistRequestBody;
  try {
    body = (await request.json()) as TherapistRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.rawText || body.rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "rawText is required" },
      { status: 422 },
    );
  }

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
        messages: [{ role: "user", content: buildTherapistPrompt(body.rawText) }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content ?? "";

    let insight = "";
    let distortion: string | undefined;

    try {
      const startIdx = rawText.indexOf('{');
      const endIdx = rawText.lastIndexOf('}');
      const cleanJson = rawText.slice(startIdx, endIdx + 1);
      
      const parsed = JSON.parse(cleanJson);
      insight = parsed.insight?.trim();
      distortion = parsed.distortion?.trim() || undefined;
      
      if (!insight) throw new Error("Missing insight key");
    } catch {
      // Fallback if AI fails JSON parsing - just use raw text as insight
      insight = rawText.trim().replace(/^```json|```$/g, "").trim();
    }

    if (!insight) {
      return NextResponse.json(
        { error: "AI returned an empty response." },
        { status: 502 },
      );
    }

    return NextResponse.json({ insight, distortion });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown generation error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
