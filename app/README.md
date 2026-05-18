# Voice — desktop app

A Windows desktop app for push-to-talk speech-to-text and speech-to-code, built on Tauri 2 + React + TypeScript. This package contains the **frontend only** — the actual Deepgram and Anthropic API integration is intentionally not wired up. Every page is fully styled and clickable, populated with realistic mock data.

## Quick start (Windows)

Open PowerShell in this folder and run:

```powershell
.\build.ps1
```

That installs npm dependencies, fetches Rust crates, and produces a Windows installer. The first build takes 3–5 minutes (mostly Rust compilation); subsequent builds are seconds.

When it finishes, you'll find the installer at:

```
src-tauri\target\release\bundle\nsis\Voice_0.1.0_x64-setup.exe
```

Double-click it to install Voice. The app appears in the Start menu as **Voice**.

## What you get when you run it

Two windows open simultaneously:

- **Main window** (960 × 640) with the six pages: Dashboard, History, Dictionary, Snippets, Settings, Account. Click items in the left sidebar to switch pages.
- **Floating bar** — a 340 × 52 px rounded pill anchored to the bottom-center of your primary monitor. Always on top, no taskbar entry, drag-to-reposition. Click it to play a demo cycle: idle → listening (waveform) → processing (spinner) → success (checkmark) → idle.

In the real product, the floating bar would be driven by a global push-to-talk hotkey and the audio pipeline. For this frontend mockup it self-cycles when clicked so you can see all six states without any audio setup.

## Prerequisites

You need three things installed once. If `build.ps1` complains, install the missing one and re-run.

- **Node.js 20+** — [nodejs.org](https://nodejs.org). Verify with `node --version`.
- **Rust (stable)** — [rustup.rs](https://rustup.rs). Verify with `cargo --version`.
- **Microsoft Visual C++ Build Tools** — installed by default on most Windows dev machines. If `cargo` complains about `link.exe`, install the "Desktop development with C++" workload from Visual Studio Installer.

## Development mode

For hot-reloading development (no installer needed):

```powershell
npm install
npm run tauri:dev
```

Edits to React components reload instantly. Edits to Rust files trigger a recompile.

## Project structure

```
app/
├── src/                          React source (the UI)
│   ├── main.tsx                  Main window entry
│   ├── bar.tsx                   Floating bar entry
│   ├── App.tsx                   Main window component
│   ├── FloatingBar.tsx           Floating bar component
│   ├── types.ts                  Shared TS types
│   ├── mockData.ts               Placeholder transcriptions, dictionary, snippets
│   ├── icons.tsx                 SVG icon set
│   ├── components/
│   │   └── Sidebar.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── History.tsx
│   │   ├── Dictionary.tsx
│   │   ├── Snippets.tsx
│   │   ├── Settings.tsx
│   │   ├── Account.tsx
│   │   └── components/FeedItem.tsx
│   └── styles/
│       ├── theme.css             Design tokens (copy of /theme.css)
│       ├── components.css        Component styles (copy of /components.css)
│       ├── app.css               Main-window shell
│       └── bar.css               Floating-bar window
├── src-tauri/                    Rust + Tauri config
│   ├── Cargo.toml
│   ├── tauri.conf.json           Window + bundle config
│   ├── build.rs
│   ├── icons/                    App icons (auto-generated)
│   ├── capabilities/default.json Tauri 2 permissions
│   └── src/
│       ├── main.rs
│       └── lib.rs                Spawns main + bar windows
├── index.html                    Main window HTML
├── bar.html                      Bar window HTML
├── package.json
├── tsconfig.json
├── vite.config.ts
└── build.ps1                     One-command Windows build
```

## Design references

The visual design comes from the workspace root files:

- `..\DESIGN_SYSTEM.md` — the design principles and conventions.
- `..\theme.css` — canonical design tokens.
- `..\components.css` — canonical component styles.
- `..\styleguide.html` — live component reference.
- `..\mockup-warm.html` — fully assembled product mockup.

The `src/styles/theme.css` and `src/styles/components.css` files here are copies, kept co-located so Vite can bundle them. Keep them in sync.

## Security and dependencies

This project uses a deliberately small set of dependencies:

- **Production:** React 18, React DOM, `@tauri-apps/api`.
- **Dev:** Vite 8, `@vitejs/plugin-react`, TypeScript, `@tauri-apps/cli`.

To re-verify:

```powershell
npm audit
```

As of the build that ships this README: **0 known vulnerabilities** across all 79 transitive dependencies.

## What's not here

This is the frontend only. To make Voice actually transcribe audio you'd need to add, in roughly this order:

1. A Tauri command in `src-tauri/src/lib.rs` that captures audio (Rust crate: `cpal`).
2. HTTP calls to Deepgram for transcription (Rust crate: `reqwest`).
3. HTTP calls to Anthropic for the speech-to-code stage.
4. A clipboard / keystroke injector to paste the result at the cursor (Rust crate: `enigo`).
5. A global hotkey listener (`tauri-plugin-global-shortcut`).
6. Real state for History / Dictionary / Snippets (Tauri plugin: `tauri-plugin-store`).

Each of those is its own afternoon. The frontend is ready to receive them.
