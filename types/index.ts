export type ThoughtCategory = "thought" | "worry" | "action" | "ignore";

export type ResponseType = "avoided" | "faced" | "partial";

export interface ThoughtClassification {
  /** AI-suggested category label */
  aiCategory: ThoughtCategory;
  /** Confidence score 0-1 from the AI model */
  aiConfidence: number;
}

export interface Thought {
  id: string;
  text: string;
  category: ThoughtCategory;
  createdAt: Date;
  /** Set after AI classification runs */
  aiClassification?: ThoughtClassification;
}

export interface DiscomfortEntry {
  id: string;
  situation: string;
  discomfortLevel: number;
  responseType: ResponseType;
  reflection?: string;
  createdAt: Date;
  /** AI-generated reflection prompt, set asynchronously */
  aiReflectionPrompt?: string;
}
