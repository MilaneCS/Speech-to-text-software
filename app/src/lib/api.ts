// Typed wrappers around the Tauri commands defined in src-tauri/src/commands.rs.
// Every command from the Rust side has a function here so React components
// never call invoke() directly.

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

// ----- Data shapes (mirror the Rust structs) ---------------------------------

export type TranscriptionKind = "prose" | "code";
export type Provider = "groq" | "anthropic";

export interface Transcription {
  id: number;
  kind: TranscriptionKind;
  language: string | null;
  text: string;
  duration_seconds: number;
  word_count: number;
  used_anthropic: boolean;
  created_at: number;
}

export interface Stats {
  minutes_month: number;
  words_week: number;
  code_count_month: number;
  words_total: number;
  code_count_total: number;
}

export interface KeyStatus {
  groq_set: boolean;
  anthropic_set: boolean;
  groq_mask: string;
  anthropic_mask: string;
}

export interface TranscribeResult {
  id: number;
  text: string;
  kind: TranscriptionKind;
  language: string | null;
  word_count: number;
  used_anthropic: boolean;
}

// ----- Key management --------------------------------------------------------

export async function setApiKey(provider: Provider, key: string): Promise<void> {
  await invoke("set_api_key", { provider, key });
}

export async function getKeyStatus(): Promise<KeyStatus> {
  return invoke<KeyStatus>("get_key_status");
}

export async function deleteApiKey(provider: Provider): Promise<void> {
  await invoke("delete_api_key", { provider });
}

// ----- The pipeline ----------------------------------------------------------

export async function transcribe(
  audio: Uint8Array,
  mode: TranscriptionKind,
  durationSeconds: number,
): Promise<TranscribeResult> {
  // Tauri 2 serializes Vec<u8> over JSON as a number[]. Array.from is the
  // safest conversion that works across runtimes.
  return invoke<TranscribeResult>("transcribe", {
    audio: Array.from(audio),
    mode,
    durationSeconds,
  });
}

// ----- Reads -----------------------------------------------------------------

export async function getHistory(limit?: number): Promise<Transcription[]> {
  return invoke<Transcription[]>("get_history", { limit });
}

export async function getStats(): Promise<Stats> {
  return invoke<Stats>("get_stats");
}

export async function deleteTranscription(id: number): Promise<void> {
  await invoke("delete_transcription", { id });
}

// ----- Event listeners -------------------------------------------------------

export function onNewTranscription(
  callback: (r: TranscribeResult) => void,
): Promise<UnlistenFn> {
  return listen<TranscribeResult>("new-transcription", (e) => callback(e.payload));
}

export function onHotkeyPressed(callback: () => void): Promise<UnlistenFn> {
  return listen("hotkey-pressed", () => callback());
}

export function onHotkeyReleased(callback: () => void): Promise<UnlistenFn> {
  return listen("hotkey-released", () => callback());
}
