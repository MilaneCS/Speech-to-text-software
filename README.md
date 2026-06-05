# Voice -- desktop app

A Windows desktop app for push-to-talk speech-to-text and speech-to-code, built on Tauri 2 + React + TypeScript with a Rust backend. The app is now end-to-end functional: real microphone capture, real Groq + Anthropic API calls, real SQLite storage.

## Quick start (Windows)

From this folder in PowerShell:

```powershell
.\build.ps1
```

First build: 3 to 5 minutes (Cargo compiles all Rust dependencies). Subsequent builds: seconds. When it finishes, double-click:

```
src-tauri\target\release\bundle\nsis\Voice_0.1.0_x64-setup.exe
```

Voice will install and appear in the Start menu.

## What it does now

Two windows open on launch:

- **Main window** -- six pages: Dashboard, History, Dictionary, Snippets, Settings, Account. Click items in the left sidebar to switch.
- **Floating bar** -- 340 x 52 px pill anchored to the bottom-center of your monitor. Always on top, no taskbar entry.

### The dictation pipeline

1. **Add your API keys.** Open the Account page. Click "Add key" next to Groq and paste in your key. Same for Anthropic (only needed for code mode).
2. **Dictate prose.** Hold **Ctrl+Shift+Space** anywhere on your computer, speak, release. The bar shows a red waveform while listening, an orange shimmer while transcribing, and a green check when done. The text is copied to your clipboard -- paste with Ctrl+V.
3. **Dictate code.** Click the `</>` toggle on the right of the floating bar to enter code mode. Now your dictation goes through Claude before insertion, so spoken descriptions become syntactically clean code in your active language.
4. **Watch the stats.** Every transcription is saved to a local SQLite database. The Dashboard shows words this week, minutes transcribed this month, and code transcriptions this month. The History page shows every past dictation, filterable by today / this week / code / prose / search.

The floating bar can also be triggered by clicking it -- once to start, again to stop -- if you prefer that to the hotkey.

### Where your data lives

Everything is local. A SQLite database file is created at:

```
%APPDATA%\com.antonio.voice\voice.db
```

Your API keys live in the `api_keys` table. Your transcriptions live in the `transcriptions` table. Nothing is sent anywhere except the audio bytes (to Groq) and, in code mode only, the transcript (to Anthropic).

## Prerequisites

Three things, installed once. If `build.ps1` complains, install the missing one and re-run.

- **Node.js 20+** -- [nodejs.org](https://nodejs.org). Verify with `node --version`.
- **Rust (stable)** -- [rustup.rs](https://rustup.rs). Verify with `cargo --version`.
- **Microsoft Visual C++ Build Tools** -- the rustup installer prompts for these. If you don't have them already, follow the prompt or install the "Desktop development with C++" workload from Visual Studio Installer.

## Development mode

For hot-reloading dev (no installer):

```powershell
npm install
npm run tauri:dev
```

React edits reload instantly. Rust edits trigger a recompile (~30s).

## Project structure

```
app/
├── src/                              React frontend
│   ├── main.tsx, bar.tsx             Window entry points
│   ├── App.tsx, FloatingBar.tsx      Main + bar components
│   ├── lib/
│   │   ├── api.ts                    Typed wrappers around Tauri commands
│   │   └── audio.ts                  MediaRecorder helper
│   ├── components/Sidebar.tsx
│   ├── pages/                        Dashboard, History, Dictionary,
│   │                                 Snippets, Settings, Account
│   ├── styles/                       theme.css, components.css, app.css, bar.css
│   ├── types.ts, mockData.ts, icons.tsx
├── src-tauri/                        Rust backend
│   ├── Cargo.toml
│   ├── src/
│   │   ├── lib.rs                    App init, plugin wiring, window setup
│   │   ├── main.rs                   Entry shim
│   │   ├── error.rs                  Shared error type
│   │   ├── db.rs                     SQLite: keys + transcriptions + stats
│   │   ├── groq.rs                   Groq Whisper Large v3 client
│   │   ├── anthropic.rs              Claude Sonnet client (code mode only)
│   │   ├── state.rs                  Shared AppState
│   │   └── commands.rs               Tauri commands (the JS->Rust surface)
│   ├── tauri.conf.json
│   ├── capabilities/default.json
│   └── icons/                        App icons
├── index.html, bar.html              Window HTML shells
├── package.json, tsconfig*.json, vite.config.ts
└── build.ps1                         One-command Windows build
```

## Tauri commands (the JS -> Rust surface)

| Command | Returns | What it does |
| --- | --- | --- |
| `set_api_key(provider, key)` | `void` | Stores a Groq or Anthropic key in SQLite. Trims whitespace, rejects empty. |
| `get_key_status()` | `KeyStatus` | Returns `{ groq_set, anthropic_set, groq_mask, anthropic_mask }`. Masks reveal only the last 4 chars. |
| `delete_api_key(provider)` | `void` | Removes a key. |
| `transcribe(audio, mode, durationSeconds)` | `TranscribeResult` | The full pipeline: Groq transcribe, optional Claude code-gen, save to DB, copy to clipboard, emit event. |
| `get_history(limit?)` | `Transcription[]` | Reverse-chronological list of saved transcriptions. |
| `get_stats()` | `Stats` | Aggregated counters: minutes this month, words this week, code count, totals. |
| `delete_transcription(id)` | `void` | Removes a single row from history. |

Events emitted by Rust:
- `new-transcription` -- after a successful pipeline run; main window listens to refresh Dashboard + History
- `hotkey-pressed` / `hotkey-released` -- when Ctrl+Shift+Space is held / released; bar window listens to drive recording

## Security model

- **API keys never enter JavaScript.** The frontend can read a masked display (`••••a7c2`) but not the full key.
- **All HTTP runs in Rust.** The CSP does not whitelist Groq or Anthropic. Calls happen from `reqwest` over rustls-tls.
- **Prepared statements only.** Every SQL query uses `rusqlite::params!` -- no string interpolation into queries.
- **Failure paths don't echo response bodies.** If Groq or Anthropic returns 401, the user sees a generic "rejected" message; the response body is not surfaced.
- **Audio is held in memory.** No audio file is written to disk in this build. The bytes are dropped after the request returns.

## Testing

### Rust unit tests

```powershell
cd src-tauri
cargo test
```

Coverage:
- `db`: schema migration idempotency, key set/get/delete roundtrip, whitespace trimming, provider validation, key masking, transcription insert + history retrieval, stats aggregation, kind validation
- `groq`: happy-path transcript extraction, 401 surfaces auth error without leaking the response body, malformed JSON surfaces parse error, 500 doesn't leak response body
- `anthropic`: happy-path text extraction, multi-block content concatenation, 401 surfaces auth error without leaking, empty content returns error, non-text blocks filtered out

### Frontend checks

```powershell
npm run build       # tsc -b && vite build
npm audit           # vulnerability scan
```

Both pass clean (zero TS errors, zero known vulnerabilities) as of this build.

## What's still mock or not implemented

- **Dictionary and Snippets pages** still read from `mockData.ts`. The schema for these is straightforward to add to `db.rs` in the next round.
- **Settings page** controls are static (toggles don't persist). Will be wired to a `preferences` table later.
- **Keystroke injection at the cursor** isn't implemented. We copy to the clipboard; the user pastes manually. Cursor injection requires the `enigo` crate and OS-specific quirks.
- **Audio file persistence** is intentionally skipped -- audio lives only in memory.
- **Language auto-detection** for code mode isn't done; we always pass the transcript through Claude in code mode.

## License

Personal learning project. Not licensed for commercial use.
