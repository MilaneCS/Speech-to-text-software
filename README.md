# Voice

A native Windows desktop app for dictation and **speech-to-code** — hold a hotkey, talk, and either get your words typed at the cursor or, in code mode, watch them turn into properly-formatted code through Claude.

> [!NOTE]
> **This is a personal learning project, built for fun.** It's an exploration of Tauri, React, and AI integration. It is not intended for commercial use, distribution, or production.

![Voice — main window](docs/screenshots/hero.png)

---

## What it does

It listens, transcribes, and either pastes the words wherever your cursor is (prose mode) or routes them through an LLM first to produce formatted code (code mode).

The product is built around a **persistent floating bar** — a small rounded pill that lives at the bottom-center of your screen, always on top, that shows whether the app is currently listening, processing, or done. The bar stays put even when the main window is closed, so the app feels ambient instead of obtrusive.

### Key features

- **Push to talk.** Hold the hotkey (default `Right Alt`), speak, release. The transcript appears at your cursor in whatever app you're using.
- **Two modes.** Single-tap hotkey for prose dictation; double-tap to enter code mode, which routes the transcript through Claude for proper syntax before insertion.
- **Always-on bar.** Six visual states (idle, listening, processing, success, code mode, error) communicate exactly what the app is doing at a glance.
- **History.** Every transcription is saved locally, searchable, filterable by date, app, or prose/code.
- **Dictionary.** Custom vocabulary that gets sent as hints to Deepgram on every request — so programming words like `useState`, `kebab-case`, and `Tauri` always come back spelled correctly.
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
| ![Success](docs/screenshots/bar-success.png) | **Just inserted** — your text was pasted at the cursor. Olive check. |
| ![Code mode](docs/screenshots/bar-code.png) | **Code mode** — next dictation is being routed through Claude. |

---

## Tech stack

- **Tauri 2** for the desktop shell — small (~5 MB installer), native Windows feel, two webview windows (main + floating bar).
- **React 18 + TypeScript** with strict mode for the UI.
- **Vite 8** for bundling.
- **Rust** in `src-tauri/` for window management and (eventually) audio capture.
- Planned: **Deepgram Nova-3** for speech-to-text, **Claude Sonnet 4.6** for speech-to-code.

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

Full reference in [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md). Live component showcase at [`styleguide.html`](styleguide.html). Full product mockup at [`mockup-warm.html`](mockup-warm.html).

---

## What's not implemented (yet)

This repo is **frontend-only**. The UI is fully wired with state and realistic mock data, but no audio is captured and no API calls are made. To make Voice actually transcribe, you'd add roughly:

1. Audio capture via the `cpal` Rust crate.
2. HTTP calls to Deepgram for speech-to-text.
3. HTTP calls to Anthropic for speech-to-code.
4. Clipboard / keystroke injection via the `enigo` crate.
5. Global hotkey via `tauri-plugin-global-shortcut`.
6. Persistent storage via `tauri-plugin-store`.

Each of those is its own self-contained piece of work.

---

## Project status

- ✅ Frontend complete — six pages, floating bar, six bar states
- ✅ 0 known npm vulnerabilities
- ✅ One-command Windows build
- ⏳ Audio pipeline not yet implemented
- ⏳ Global hotkey not yet implemented
- ⏳ Real API integration not yet implemented

---

## License & intent

This is a **personal learning project**. Built to explore desktop app development with Tauri and AI integration. It is **not licensed for commercial use** and is not being distributed as a product. Feel free to read the code, learn from it, and adapt for your own learning. If you want to build something serious on these ideas, please write it from scratch.
