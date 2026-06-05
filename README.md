# Voice

A native Windows desktop app for dictation and **speech-to-code** — hold a hotkey, talk, and either get your words copied to your clipboard or, in code mode, watch them turn into properly-formatted code through Claude.

> [!NOTE]
> **This is a personal learning project, built collaboratively with AI.** I designed and shipped this end-to-end with Claude — from the UI mockups through to the working Tauri + Rust pipeline. Built for fun to explore desktop app development and AI integration. Not intended for commercial use, distribution, or production.

![Voice — main window](docs/screenshots/hero.png)

---

## What it does

It listens, transcribes, and either copies the words to your clipboard (prose mode) or routes them through an LLM first to produce formatted code (code mode).

The product is built around a **persistent floating bar** — a small rounded pill that lives at the bottom-center of your screen, always on top, that shows whether the app is currently listening, processing, or done. The bar stays put even when the main window is closed, so the app feels ambient instead of obtrusive.

### Key features

- **Push to talk.** Hold `Ctrl+Shift+Space` anywhere on your computer, speak, release. The transcript is copied to your clipboard so you can paste it wherever your cursor is. Or click the bar directly to start/stop.
- **Two modes.** Toggle the `</>` button on the right of the floating bar to enter code mode. The transcript runs through Claude with a system prompt that turns spoken descriptions into clean, syntactically correct code.
- **Always-on bar.** Six visual states (idle, listening, processing, success, code mode, error) communicate exactly what the app is doing at a glance.
- **History.** Every transcription is saved to a local SQLite database, searchable and filterable by date or prose/code.
- **Dictionary.** Custom vocabulary that gets sent as hints to Groq on every request — so programming words like `useState`, `kebab-case`, and `Tauri` always come back spelled correctly.
- **Snippets.** Wake-phrase shortcuts (`"snippet email opener"`) that expand into longer saved blocks of text.

---

## Screenshots

### Main app

| | |
| --- | --- |
| **Dashboard** — recent transcriptions and weekly stats | **History** — full feed with filter chips |
| ![Dashboard](docs/screenshots/dashboard.png) | ![History](docs/screenshots/history.png) |
| **Dictionary** — custom vocabulary hints | **Snippets** — wake-phrase text expansions |
| ![Dictionary](docs/screenshots/dictionary.png) | ![Snippets](docs/screenshots/snippets.png) |
| **Settings** — hotkeys, audio, models, privacy | **Account** — API keys and monthly usage |
| ![Settings](docs/screenshots/settings.png) | ![Account](docs/screenshots/account.png) |

### Floating bar — six states

The 340 × 52 pill that lives at the bottom-center of your screen. Always on top, no taskbar entry, drag-to-reposition.

| State | What it means |
| --- | --- |
| ![Idle](docs/screenshots/bar-idle.png) | **Idle** — at rest. Reminds you of the push-to-talk key. |
| ![Listening](docs/screenshots/bar-listening.png) | **Listening** — recording audio. Red glow, animated waveform, pulsing dot. |
| ![Processing](docs/screenshots/bar-processing.png) | **Processing** — transcribing. Orange spinner with shimmering text. |
| ![Success](docs/screenshots/bar-success.png) | **Just inserted** — transcript copied to your clipboard. Olive check. |
| ![Code mode](docs/screenshots/bar-code.png) | **Code mode** — the transcript is being routed through Claude. |

---

## Tech stack

- **Tauri 2** for the desktop shell — small (~5 MB installer), native Windows feel, two webview windows (main + floating bar).
- **React 18 + TypeScript** with strict mode for the UI.
- **Vite 8** for bundling.
- **Rust** in `src-tauri/` for the entire backend: window management, SQLite, HTTP clients, global hotkey handling.
- **Groq Whisper Large v3** for speech-to-text. (Switched from Deepgram during the build — Groq's inference is fast and the free tier is generous.)
- **Anthropic Claude Sonnet 4.6** for speech-to-code.
- **SQLite** (via `rusqlite`) for local persistence of API keys and transcription history.

---

## Getting started

You need three things installed:
- [Node.js 20+](https://nodejs.org)
- [Rust (stable)](https://rustup.rs)
- Microsoft Visual C++ Build Tools (the rustup installer prompts for this if missing)

Then, from the `app/` folder in PowerShell:

```powershell
.\build.ps1
```

The first build takes 3–5 minutes (Cargo compiles all Tauri dependencies the first time). Subsequent builds are seconds. The output installer lands at:

```
src-tauri\target\release\bundle\nsis\Voice_0.1.0_x64-setup.exe
```

Double-click it. Voice will appear in your Start menu.

After installing, open the app, go to the **Account** page, and paste in your Groq and Anthropic API keys. Then hold `Ctrl+Shift+Space` anywhere on your computer and start talking.

For hot-reload development without building an installer:

```powershell
npm install
npm run tauri:dev
```

---

## Design system

The Sunrise theme: warm cream surfaces, espresso text, tangerine-to-amber accent. Three font weights (no 700, ever). Built around tokens that all components consume.

| Token | Value | Use |
| --- | --- | --- |
| `bg-base` | `#FBF5EC` | Main canvas |
| `bg-surface` | `#F4EAD3` | Cards, sidebar |
| `text-primary` | `#3D2817` | Body, headings |
| `accent-from → accent-to` | `#F97316 → #FBBF24` | Brand mark, active nav, primary buttons |
| `state-success` | `#65A30D` | Inserted, OK |
| `state-listening` | `#DC2626` | Recording indicator |

Full reference in [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md). Live component showcase at [`styleguide.html`](styleguide.html). Full product mockup at [`mockup-warm.html`](mockup-warm.html). The implementation plan that drove the functional build is in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

---

## What's not implemented (yet)

The pipeline is functional end-to-end, but a few rough edges remain:

1. **Keystroke injection at the cursor.** We copy to the clipboard so you paste with Ctrl+V. True cursor injection (via the `enigo` crate) is the next round.
2. **Dictionary and Snippets pages** still read from mock data. The DB schema for them is straightforward to add.
3. **Settings page controls** are visible but don't persist yet — they need a `preferences` table.
4. **Audio file persistence** is intentionally skipped. Bytes live only in memory and are dropped after each request.

---

## Project status

- ✅ Frontend complete — six pages, floating bar, six bar states
- ✅ **Microphone capture working** (browser `MediaRecorder` in the bar window)
- ✅ **Groq Whisper Large v3 transcription working**
- ✅ **Anthropic Claude Sonnet code generation working**
- ✅ **Global hotkey working** (`Ctrl+Shift+Space`)
- ✅ **Code-mode toggle on the bar**
- ✅ **SQLite history + live stats**
- ✅ **API keys stored locally**, never leave the device
- ✅ **20 Rust unit tests** covering DB, Groq client, Anthropic client
- ✅ 0 known npm vulnerabilities
- ✅ One-command Windows build
- ⏳ Keystroke injection at the cursor (clipboard for now)

---

## License & intent

This is a **personal learning project, built with AI**. I made it to explore desktop app development with Tauri, Rust, and the modern AI APIs — and to see how far an AI collaborator can take a real product from a single sentence of intent. It is **not licensed for commercial use** and is not being distributed as a product. Feel free to read the code, learn from it, and adapt for your own learning. If you want to build something serious on these ideas, please write it from scratch.
