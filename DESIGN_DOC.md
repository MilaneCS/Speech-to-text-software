# UI Design Doc — Speech-to-Text Desktop App

**Goal:** A Wispr Flow–style native Windows app for push-to-talk speech-to-text and speech-to-code. The app should feel minimal, modern, and slightly magical. The most-used UI element is a persistent floating bar at the bottom of the screen that shows whether the app is listening, even when the main window is closed or unfocused.

## Design principles

1. **The floating bar is the product.** The main window is configuration and history. The bar is what users interact with 100+ times a day. It must be unobtrusive when idle, unmistakable when active, and reassuring when working.
2. **Two states need to be instantly readable from across the room:** idle vs. listening. Color and motion carry that signal — listening always animates, idle never does.
3. **Dark first.** A dark theme is the default because the bar overlays everything else on the desktop and dark surfaces blend into any background. A light theme can come later.
4. **Glass, not flat.** Subtle backdrop blur and soft gradients give the app a premium feel without becoming visually noisy. Borders are 1px and barely visible.
5. **Code is a first-class output.** The history view distinguishes code transcriptions from prose, with syntax highlighting and a copy-as-code button.

## Color palette

| Token | Value | Use |
|---|---|---|
| `bg-base` | `#0a0a0f` | Main app background |
| `bg-surface` | `#14141a` | Cards, sidebar |
| `bg-elevated` | `#1c1c24` | Hover states, the floating bar |
| `border-subtle` | `rgba(255,255,255,0.06)` | Hairlines |
| `border-default` | `rgba(255,255,255,0.10)` | Card edges |
| `text-primary` | `#f5f5f7` | Headings, body |
| `text-secondary` | `#9a9aa5` | Captions, metadata |
| `text-muted` | `#5a5a65` | Disabled, placeholders |
| `accent-from` | `#a855f7` | Gradient start (purple) |
| `accent-to` | `#ec4899` | Gradient end (pink) |
| `state-listening` | `#ef4444` | Recording indicator |
| `state-success` | `#10b981` | Inserted, success |
| `state-processing` | `#3b82f6` | Transcribing spinner |

Accent gradient `linear-gradient(135deg, #a855f7 → #ec4899)` is used for the logo mark, primary buttons, and active sidebar item only — not for body content.

## Typography

- **Family:** Inter (UI), JetBrains Mono (code blocks in history).
- **Display / hero numbers:** 48px / 600 weight, -2% letter-spacing.
- **H1:** 24px / 600.
- **H2:** 18px / 600.
- **Body:** 14px / 400, 1.5 line height.
- **Caption / metadata:** 12px / 400, `text-secondary`.

## Layout

The main window is 1024×640 by default, resizable, minimum 880×560. Two-column layout:

- **Sidebar:** 220px, dark surface, vertical nav.
- **Main pane:** Flexible, with a 32px top bar (window controls, search, account).

The floating bar lives outside the main window at the bottom-center of the screen. It is always-on-top, click-through when idle (so it doesn't intercept clicks on apps behind it), and click-receiving when listening or hovered.

## Components

### Floating bar (the always-visible pill)

- **Dimensions:** 320×52px, 26px corner radius.
- **Background:** `bg-elevated` at 85% opacity with 24px backdrop blur.
- **Border:** 1px `border-default`, with a soft inner glow when listening.
- **Layout (left → right):** Mic icon (24px) · Status area (flex) · Hotkey hint (mono, 11px).

States:

| State | Mic | Status area | Border |
|---|---|---|---|
| Idle | grey, static | "Hold Fn to dictate" | `border-default` |
| Listening | red, pulsing | Live waveform, 5–7 bars | red glow |
| Processing | gradient, spinning | "Transcribing…" with shimmer | gradient glow |
| Done | green check, fades after 1.5s | "Inserted" | green glow |
| Error | amber, static | "Couldn't transcribe — click to retry" | amber border |

### Sidebar nav

Items: Dashboard · History · Dictionary · Snippets · Settings · Account.

Each item: 14px icon + label, 36px row height, 8px corner radius on hover. Active item uses a faint gradient background and a 2px accent bar on the left edge.

### Cards

- 12px corner radius, `bg-surface`, 1px `border-subtle`.
- 20px padding by default.
- Hover: border becomes `border-default`, no movement.

### Buttons

- **Primary:** Accent gradient fill, white text, 8px radius, 36px height.
- **Secondary:** `bg-elevated`, `text-primary`, 1px `border-default`.
- **Ghost:** Transparent, `text-secondary`, hover lightens to `text-primary`.

## Screens

### Dashboard (default landing)

Top-of-page greeting ("Good evening, Antonio"), then a stats strip showing words this week, average WPM, time saved (vs typing). Below that, a "Recent transcriptions" feed — each entry shows preview text, time, app it was inserted into, and a copy button. Code entries are styled differently with a monospace font and a small language tag.

### History

Same feed as the dashboard but full-page, with filters (date range, app, prose vs code, search). Selecting an entry opens a side drawer with the full text and metadata.

### Dictionary

A two-column table of custom vocabulary (the `keyterm` hints for Deepgram). User can add words and assign categories: "Names", "Technical", "Acronyms". Each entry has a pronunciation field so the transcript matches the spelling the user wants.

### Snippets

Templates that trigger when the user says a wake phrase ("snippet email opener" → expands to a saved email opening). Useful for repeated phrases.

### Settings

Sections: General (launch on startup, theme), Hotkeys (push-to-talk binding, code mode toggle), Audio (input device, gain), Models (Deepgram model selection, Claude model for code, BYO API keys), Privacy (history retention, telemetry).

### Account

API key entry for Deepgram and Anthropic, usage stats (minutes transcribed, tokens used), plan info.

## Interaction patterns

- **Push-to-talk:** Default hotkey is `Right Alt`, configurable. Hold to record, release to transcribe-and-insert.
- **Code mode:** Tap `Right Alt` twice quickly to enter code mode for the next dictation. The floating bar shows a `</>` glyph instead of the mic. The transcript is routed through Claude before insertion.
- **Click the bar:** Opens the main window. While listening, clicking the bar cancels and discards the audio.
- **Undo:** `Ctrl+Z` after insertion removes the inserted text. Useful when a transcript was wrong.

## Motion

- Waveform bars during listening: 5–7 vertical bars, animated to simulate live audio levels, 60fps, opacity 0.7 with peak bars at 1.0.
- State transitions on the floating bar: 200ms ease-out for color/border, 150ms for opacity.
- The main window has minimal motion — no flourishes, just functional fades.

## Out of scope for the first scaffold

Onboarding flow, billing screens, team/enterprise features, light theme, accessibility audit, localization. These are all important and will come after the core experience is locked.
