# Voice — Functional Implementation Plan

This document describes the architecture for turning the frontend mockup into a working speech-to-text app. It supersedes `API_PLAN.md` on the API choice (Groq for speech-to-text instead of Deepgram) and adds the persistence, hotkey, and statistics layers.

## Scope

This round adds:

1. **Microphone capture** via the browser `MediaRecorder` API inside the floating-bar webview.
2. **API key entry** for Groq and Anthropic via the Account page; keys stored in a local SQLite database.
3. **Groq Whisper Large v3** for speech-to-text.
4. **Anthropic Claude Sonnet** for transcript-to-code when code mode is active.
5. **Code-mode toggle** on the floating bar (a small `</>` glyph).
6. **Global hotkey** (`Right Alt`) plus click-to-record on the bar.
7. **SQLite-backed history**, transcription storage, and rolling stats.
8. **Rust unit tests** for the new modules.

What's still out of scope for this round: keystroke injection at the cursor (we copy to clipboard for now), audio file persistence, snippet auto-expansion, true streaming transcription.

## Stack additions

| Layer | Addition | Purpose |
| --- | --- | --- |
| Rust | `rusqlite` (bundled) | SQLite, embedded |
| Rust | `reqwest` (rustls-tls, multipart, json) | HTTP client for Groq + Anthropic |
| Rust | `tokio` (rt-multi-thread, macros) | Async runtime |
| Rust | `tauri-plugin-global-shortcut` | Right-Alt push-to-talk |
| Rust | `tauri-plugin-clipboard-manager` | Paste transcript |
| Rust | `serde_json` (already there) | JSON serialization |
| Rust (dev) | `mockito` | HTTP mocking for client tests |
| Rust (dev) | `tempfile` | Disposable DB files in tests |

No new JS dependencies needed.

## Architecture

```
┌────────────────────┐                     ┌────────────────────┐
│  Main Window (JS)  │ <-- events -------- │  Tauri Rust Core   │
│  - Dashboard       │                     │  - SQLite (db.rs)  │
│  - History         │ --- invoke() -----> │  - Groq client     │
│  - Account         │                     │  - Anthropic       │
│  - Settings        │                     │  - State (Mutex)   │
└────────────────────┘                     │  - Global hotkey   │
                                           │  - Event emitter   │
┌────────────────────┐ --- invoke() -----> │                    │
│  Bar Window (JS)   │ <-- events -------- │                    │
│  - Recording state │                     │                    │
│  - MediaRecorder   │                     │                    │
│  - Mode toggle     │                     │                    │
└────────────────────┘                     └────────────────────┘
                                                    │
                                                    ▼
                                           ┌────────────────────┐
                                           │  app_data_dir/     │
                                           │    voice.db        │
                                           └────────────────────┘
```

Two browser contexts (main window + bar window) talk to the same Rust core. The core owns the SQLite handle and the HTTP clients. Keys never leave the Rust process.

## Database schema

The database file lives at `<APPDATA>/com.antonio.voice/voice.db`.

```sql
CREATE TABLE IF NOT EXISTS api_keys (
    provider    TEXT PRIMARY KEY,
    key         TEXT NOT NULL,
    updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS transcriptions (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    kind              TEXT NOT NULL CHECK (kind IN ('prose', 'code')),
    language          TEXT,
    text              TEXT NOT NULL,
    duration_seconds  REAL NOT NULL,
    word_count        INTEGER NOT NULL,
    used_anthropic    INTEGER NOT NULL DEFAULT 0,
    created_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transcriptions_created ON transcriptions(created_at DESC);
```

Stats are computed by query, not stored separately:

```sql
-- Minutes transcribed this month
SELECT COALESCE(SUM(duration_seconds), 0) / 60.0
FROM transcriptions
WHERE created_at > strftime('%s', 'now', 'start of month') * 1000;

-- Words created this week
SELECT COALESCE(SUM(word_count), 0)
FROM transcriptions
WHERE created_at > strftime('%s', 'now', '-7 days') * 1000;

-- Code transcriptions sent to Anthropic this month
SELECT COUNT(*)
FROM transcriptions
WHERE used_anthropic = 1
  AND created_at > strftime('%s', 'now', 'start of month') * 1000;
```

## Tauri commands (Rust → JS surface)

| Command | Arguments | Returns | Notes |
| --- | --- | --- | --- |
| `set_api_key` | `provider: "groq" \| "anthropic"`, `key: String` | `()` | Validates non-empty, trims whitespace |
| `get_key_status` | none | `{ groq_set: bool, anthropic_set: bool, groq_mask: String, anthropic_mask: String }` | Returns only the last 4 chars, never the full key |
| `delete_api_key` | `provider` | `()` | For "Disconnect" button |
| `transcribe` | `audio: Vec<u8>`, `mode: "prose" \| "code"`, `duration_seconds: f64` | `{ id, text, kind, language?, word_count }` | The whole pipeline |
| `get_history` | `limit?: u32` | `Vec<Transcription>` | Reverse-chronological |
| `get_stats` | none | `{ minutes_month, words_week, code_count_month, words_total, code_count_total }` | Computed via SQL |
| `delete_transcription` | `id: i64` | `()` | For History row deletes (future) |

## Pipeline sequence

```
[bar] click or hotkey ──┐
                        ▼
[bar] getUserMedia + MediaRecorder.start
                        ▼  (user stops)
[bar] MediaRecorder.stop → blob (WebM/Opus)
                        ▼
[bar] invoke('transcribe', { audio, mode, duration_seconds })
                        ▼
[rust] read groq key from api_keys table
                        ▼
[rust] POST audio multipart to https://api.groq.com/openai/v1/audio/transcriptions
                        ▼
[rust] if mode == 'code': POST transcript to Anthropic, get back code
                        ▼
[rust] write row to transcriptions table
                        ▼
[rust] copy result text to system clipboard
                        ▼
[rust] emit 'new-transcription' event
                        ▼
[bar] enters 'success' state for 1.5 s, returns to 'idle'
[main] refreshes Dashboard stats + History feed
```

## API call shapes

### Groq — Whisper Large v3

```
POST https://api.groq.com/openai/v1/audio/transcriptions
Authorization: Bearer ${GROQ_KEY}
Content-Type: multipart/form-data
  file: <audio bytes>
  model: whisper-large-v3
  response_format: json
```

Response: `{ "text": "..." }`

### Anthropic — Claude Sonnet (code mode only)

```
POST https://api.anthropic.com/v1/messages
x-api-key: ${ANTHROPIC_KEY}
anthropic-version: 2023-06-01
Content-Type: application/json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 1024,
  "system": "You convert dictated descriptions into clean code. Output only the code, no commentary or markdown fences.",
  "messages": [{ "role": "user", "content": "<transcript>" }]
}
```

Response: `{ "content": [{ "type": "text", "text": "<code>" }], ... }`

## Frontend changes

| File | Change |
| --- | --- |
| `src/lib/api.ts` (new) | Thin typed wrappers around `invoke()` |
| `src/lib/audio.ts` (new) | `startRecording()` / `stopRecording()` helpers around `MediaRecorder` |
| `src/FloatingBar.tsx` | Real recording state machine instead of demo cycle; code-mode toggle button |
| `src/pages/Account.tsx` | Wire key inputs to `set_api_key`; load status from `get_key_status`; "Update" buttons open inline editors |
| `src/pages/Dashboard.tsx` | Replace mock stats with `get_stats()` and recent items with `get_history({ limit: 4 })` |
| `src/pages/History.tsx` | Replace mock data with `get_history()`; keep client-side filter chips |
| `src/mockData.ts` | Keep as a fallback / empty-state seed only |

The bar window listens for two events from Rust:
- `hotkey-pressed` — start recording
- `hotkey-released` — stop recording and submit

The main window listens for one event:
- `new-transcription` — re-fetch stats and history

## Security model

1. **API keys never appear in JavaScript.** The frontend can read a masked display string (`••••a7c2`) but never the full key. The Rust core reads keys from SQLite on each request and never logs them.
2. **No SQL injection.** All queries use prepared statements via `rusqlite::params!`.
3. **CSP allows only what's needed.** The default Tauri CSP plus `connect-src 'self'` is sufficient because all HTTPS calls are made from Rust, not JS. We do *not* whitelist Groq or Anthropic in the CSP.
4. **Audio is held in memory.** No audio file is written to disk in this round. The `Vec<u8>` is dropped after the request to Groq returns.
5. **Database file permissions.** Rusqlite creates with the user's default umask. On Windows that's user-only by default.
6. **Failure paths.** If Groq returns 401, we surface a friendly "check your API key" message without echoing the response body to the bar (which could leak partial keys if logged).

## Test strategy

| Module | Tests |
| --- | --- |
| `db.rs` | `tempfile`-backed DB; verify migrations idempotent; insert/get key roundtrip; insert/query transcriptions; stats math against fixtures; key masking returns only last 4 chars |
| `groq.rs` | `mockito`-mocked HTTP; happy path returns text; 401 surfaces auth error; malformed JSON surfaces parse error; non-2xx body never logged |
| `anthropic.rs` | Same shape as Groq tests, plus content-extraction from the messages response |
| `commands.rs` | Smoke tests on the command handlers using a `State` populated with mock dependencies |

No JS unit tests in this round — the React components are thin and the heavier logic is now in Rust. We do, however, keep `tsc -b` and `npm audit` clean as automated guards.

## Migration & rollout

1. On first launch, Rust creates the DB file and runs `CREATE TABLE IF NOT EXISTS`. Idempotent.
2. If no API keys exist, the Account page shows "Not connected" badges and prompts the user.
3. If the user clicks/holds the bar without keys, the bar shows the error state ("Add a Groq key in Account to start"). No network call is made.
4. If only the Groq key is set, prose mode works; code-mode dictations show "Add an Anthropic key for code mode" until they configure both.

## What changes in DESIGN_SYSTEM.md

One small addition: the bar gains a new sub-control — the code-mode toggle glyph (`</>`) — which uses the existing `code` state's amber accent. No new tokens needed.
