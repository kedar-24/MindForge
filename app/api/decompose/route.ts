import { NextRequest, NextResponse } from "next/server";

export interface DecomposeRequestBody {
  actionText: string;
}

export interface DecomposeResponseBody {
  steps: string[];
}

export interface DecomposeErrorBody {
  error: string;
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const FALLBACK_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free"
];

function buildDecomposePrompt(text: string): string {
  return `You are an executive function coach. A user is overwhelmed by this action task:
"${text}"

Your job is to break it down into exactly 3 microscopic, highly actionable, physically doable steps.
Return ONLY a valid JSON array of 3 strings. Example: ["Open laptop", "Draft outline", "Review doc"]. Do not add any backticks, markdown, or conversational text. Just the JSON array.`;
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<DecomposeResponseBody | DecomposeErrorBody>> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey || apiKey.includes("YOUR_OPENROUTER_TOKEN_HERE")) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured." },
      { status: 503 },
    );
  }

  let body: DecomposeRequestBody;
  try {
    body = (await request.json()) as DecomposeRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.actionText || body.actionText.trim().length === 0) {
    return NextResponse.json(
      { error: "actionText is required" },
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
        messages: [{ role: "user", content: buildDecomposePrompt(body.actionText) }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content ?? "";
    
    // Attempt to parse JSON strictly.
    let steps: string[];
    try {
      // Find the first '[' and last ']' to ensure clean JSON parsing just in case
      const startIdx = rawText.indexOf('[');
      const endIdx = rawText.lastIndexOf(']');
      const cleanJson = rawText.slice(startIdx, endIdx + 1);
      
      steps = JSON.parse(cleanJson);
      
      if (!Array.isArray(steps)) {
        throw new Error("Parsed JSON is not an array");
      }
    } catch {
      return NextResponse.json(
        { error: "AI failed to format steps correctly." },
        { status: 502 },
      );
    }

    return NextResponse.json({ steps: steps.slice(0, 3) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown generation error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
