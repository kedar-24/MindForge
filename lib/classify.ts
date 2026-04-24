import type { ThoughtClassification } from "@/types";
import type {
  ClassifyRequestBody,
  ClassifyResponseBody,
  ClassifyErrorBody,
} from "@/app/api/classify/route";

export type ClassifyResult =
  | { isSuccess: true; classifications: ThoughtClassification[] }
  | { isSuccess: false; errorMessage: string };

/**
 * Calls the /api/classify route to get AI-driven ThoughtCategory labels.
 * Runs entirely on the server side — the HF token is never exposed to the browser.
 *
 * Time complexity: O(n) network roundtrips parallelised server-side.
 */
export async function classifyThoughts(
  texts: string[],
): Promise<ClassifyResult> {
  if (texts.length === 0) {
    return { isSuccess: true, classifications: [] };
  }

  try {
    const requestBody: ClassifyRequestBody = { texts };

    const response = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = (await response.json()) as
      | ClassifyResponseBody
      | ClassifyErrorBody;

    if (!response.ok) {
      const errorBody = data as ClassifyErrorBody;
      return {
        isSuccess: false,
        errorMessage: errorBody.error ?? `HTTP ${response.status}`,
      };
    }

    const successBody = data as ClassifyResponseBody;
    return { isSuccess: true, classifications: successBody.classifications };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Network request failed";
    return { isSuccess: false, errorMessage: message };
  }
}
