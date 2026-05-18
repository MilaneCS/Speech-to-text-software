// Shared types used across pages.

export type PageKey =
  | "dashboard"
  | "history"
  | "dictionary"
  | "snippets"
  | "settings"
  | "account";

export type TranscriptionKind = "prose" | "code";

export interface Transcription {
  id: string;
  kind: TranscriptionKind;
  text: string;
  /** Programming language tag, only set when kind === "code". */
  language?: string;
  /** Where the transcript was inserted (e.g., "VS Code", "Slack"). */
  app: string;
  /** Human-readable time, e.g., "2 min ago" or "2:14 PM". */
  time: string;
  /** Date bucket for grouping: "today", "yesterday", "this-week", etc. */
  bucket: "today" | "yesterday" | "this-week" | "earlier";
}

export type DictionaryCategory = "names" | "technical" | "acronyms";

export interface DictionaryEntry {
  id: string;
  word: string;
  pronunciation: string;
  category: DictionaryCategory;
  lastUsed: string;
}

export interface Snippet {
  id: string;
  trigger: string;
  preview: string;
  uses: number;
  lastUsed: string;
}

export type BarState =
  | "idle"
  | "listening"
  | "processing"
  | "success"
  | "code"
  | "error";
