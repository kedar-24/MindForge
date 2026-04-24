import { NextRequest, NextResponse } from "next/server";
import type { ThoughtCategory, ThoughtClassification } from "@/types";

/** Labels fed to the zero-shot model — must exactly match ThoughtCategory values */
const CANDIDATE_LABELS: ThoughtCategory[] = [
  "thought",
  "worry",
  "action",
  "ignore",
];

/** Human-readable descriptions improve zero-shot accuracy */
const LABEL_DESCRIPTIONS: Record<ThoughtCategory, string> = {
  thought: "a neutral observation or reflection",
  worry: "anxiety, stress, fear, or something worrying",
  action: "a task, to-do, next step, or something to do",
  ignore: "something trivial, irrelevant, or not worth thinking about",
};

const HF_API_URL =
  "https://router.huggingface.co/hf-inference/models/facebook/bart-large-mnli";

/**
 * When given a single string as `inputs`, Hugging Face's zero-shot endpoint
 * returns an array of label/score objects ranked by score.
 */
type HuggingFaceZeroShotResponse = Array<{ label: string; score: number }>;

export interface ClassifyRequestBody {
  texts: string[];
}

export interface ClassifyResponseBody {
  classifications: ThoughtClassification[];
}

export interface ClassifyErrorBody {
  error: string;
}

/**
 * HuggingFace zero-shot uses `{}` as a placeholder the model replaces
 * with each candidate label at inference time.
 * The descriptions map makes the classification more accurate by giving
 * the model richer context than single-word labels.
 */
const HYPOTHESIS_TEMPLATE = "This text is {}."

/** Map each label to a more descriptive phrase for the model to use */
function buildEnrichedCandidateLabels(): string[] {
  return CANDIDATE_LABELS.map((label) => LABEL_DESCRIPTIONS[label]);
}

async function classifySingleText(
  text: string,
  apiToken: string,
): Promise<ThoughtClassification> {
  const response = await fetch(HF_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
      // Tells HF to queue the request if the model is loading (handles cold starts)
      "x-wait-for-model": "true",
    },
    body: JSON.stringify({
      inputs: text,
      parameters: {
        // Use enriched descriptions so the model has better semantic signal
        candidate_labels: buildEnrichedCandidateLabels(),
        hypothesis_template: HYPOTHESIS_TEMPLATE,
        multi_label: false,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HuggingFace API error ${response.status}: ${errorText}`,
    );
  }

  const data = (await response.json()) as HuggingFaceZeroShotResponse;

  // Map enriched description back to the ThoughtCategory key
  const topDescription = data[0].label;
  const topScore = data[0].score;
  const topCategory =
    (Object.entries(LABEL_DESCRIPTIONS).find(
      ([, description]) => description === topDescription,
    )?.[0] as ThoughtCategory | undefined) ?? "thought";

  return {
    aiCategory: topCategory,
    aiConfidence: topScore,
  };
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<ClassifyResponseBody | ClassifyErrorBody>> {
  const apiToken = process.env.HUGGINGFACE_API_TOKEN;

  if (!apiToken || apiToken === "hf_YOUR_TOKEN_HERE") {
    return NextResponse.json(
      {
        error:
          "HUGGINGFACE_API_TOKEN is not configured. Add it to .env.local and restart the dev server.",
      },
      { status: 503 },
    );
  }

  let body: ClassifyRequestBody;
  try {
    body = (await request.json()) as ClassifyRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !Array.isArray(body.texts) ||
    body.texts.length === 0 ||
    body.texts.length > 50
  ) {
    return NextResponse.json(
      { error: "texts must be a non-empty array with at most 50 items" },
      { status: 422 },
    );
  }

  for (const text of body.texts) {
    if (typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Each text entry must be a non-empty string" },
        { status: 422 },
      );
    }
  }

  try {
    // Classify all texts in parallel — HF free tier allows burst requests
    const classifications = await Promise.all(
      body.texts.map((text) => classifySingleText(text.trim(), apiToken)),
    );

    return NextResponse.json({ classifications });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown classification error";

    // x-wait-for-model handles most cold starts, but log remaining cases
    if (message.toLowerCase().includes("loading")) {
      return NextResponse.json(
        { error: "Model is still warming up. Please wait ~20 seconds and try again." },
        { status: 503 },
      );
    }

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
