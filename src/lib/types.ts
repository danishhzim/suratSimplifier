export type LanguageCode = "ms" | "en" | "zh" | "ta";

export type TextSizeOption = "base" | "lg" | "xl";

export type UrgencyLevel = "RED" | "YELLOW" | "GREEN";

export interface LetterAnalysis {
  is_readable_letter: boolean;
  unreadable_reason: string | null;
  sender: string;
  letter_type: string;
  summary_3_lines: string[];
  action_needed: boolean;
  action_description: string;
  next_steps: string[];
  deadline: string | null;
  amount_rm: number | null;
  urgency: UrgencyLevel;
  scam_warning: string | null;
}

export interface AnalyzeErrorResponse {
  error: string;
  code?: "MISSING_API_KEY" | "INVALID_FILE" | "AI_ERROR" | "RATE_LIMIT";
}
