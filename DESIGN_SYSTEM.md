# Voice Design System

The design template for the Voice speech-to-text desktop app. This document is the canonical reference for anyone building, reviewing, or extending the UI.

The system is distilled from the approved Sunrise mockup. It captures both the *what* (tokens, components, layouts) and the *why* (the design decisions behind them), so that future contributors can extend it without drifting.

## Files in this template

| File | What it is |
|---|---|
| `theme.css` | All design tokens — colors, typography, radii, spacing, motion, shadows. CSS custom properties only. The single source of truth for visual values. |
| `components.css` | Component styles — buttons, inputs, chips, cards, table, feed, settings rows, sidebar nav, floating bar, animations. Depends on `theme.css`. |
| `styleguide.html` | A live reference page that imports `theme.css` and `components.css` and shows every component in isolation. Open this when you want to see what's available, copy an example, or share the system with someone. |
| `mockup-warm.html` | The full assembled product mockup — all six pages and all floating-bar states wired up. This is the "this is what it looks like" reference for stakeholders and new contributors. The HTML is self-contained (styles inline) and stays intact for presentation. |
| `DESIGN_DOC.md` | Earlier conceptual planning doc, kept for the design rationale (it describes the dark Wispr Flow exploration that preceded Sunrise). |
| `API_PLAN.md` | The plan for the speech-to-text and code-generation APIs underneath the UI. |

## Theme: Sunrise

A warm, bright, welcoming palette. Cream surfaces, espresso text, tangerine-and-amber accent. The vibe is "kitchen counter at golden hour" — friendly, not corporate.

### Surfaces (in order of elevation)

- `bg-base` `#FBF5EC` — warm cream. The main canvas.
- `bg-surface` `#F4EAD3` — light oat. Cards, sidebar, the floating bar.
- `bg-elevated` `#EBDDBF` — light tan. Hover states, raised pills like hotkey buttons.

### Text

Three brown stops form the working hierarchy without resorting to grey, which would feel cold against the warm surfaces.

- `text-primary` `#3D2817` — espresso, for headings and body.
- `text-secondary` `#6F5436` — coffee, for captions and labels.
- `text-muted` `#A38B65` — warm tan, for hints and metadata.

### Accent

The tangerine → amber gradient is the brand. Used sparingly so it stays special.

- `accent-from` `#F97316` — tangerine.
- `accent-to` `#FBBF24` — amber.
- `accent-gradient` `linear-gradient(135deg, #F97316, #FBBF24)`.

**Use the gradient only on:** the brand mark, the active sidebar item indicator, the primary action button, the credits-bar fill, toggle-on state, the taskbar app icon, and the brand avatar. Don't fill cards or large surfaces with it — the warmth comes from the surfaces, not the accent.

### State colors

Each app state has one color, used for the floating bar's border glow and for the corresponding indicator.

- `state-listening` `#DC2626` — universal recording red. Don't change this; users expect red to mean "is recording".
- `state-processing` `#F97316` — same as the accent tangerine. The processing state and the brand are intentionally the same color so processing feels like "the app working" rather than a separate alert state.
- `state-success` `#65A30D` — olive green. Warm enough to fit the palette but readable as "success".
- `state-warning` `#B45309` — burnt orange.

## Design principles

1. **The floating bar is the product.** The main window is configuration; the bar is what users interact with hundreds of times a day. Spend disproportionate effort on it. Idle should be invisible; active should be unmistakable.
2. **Warm and welcoming over slick.** This app is in the user's life all day. Surfaces are cream, motion is subtle, copy is friendly. Avoid sharp contrasts, hard shadows, or icy blues.
3. **One accent, used sparingly.** When everything is accented, nothing is. The tangerine-amber gradient appears in maybe 1% of the visible pixels at any time.
4. **Code is a first-class output.** Wherever a transcription appears, code is visually distinct from prose — monospace font, amber-tinted icon, language tag.
5. **Three font weights, no exceptions.** 400 regular for body, 500 medium for labels and emphasis, 600 semi for headings. Never 700 — it looks heavy against the warm surfaces.
6. **Sentence case everywhere.** "Add word", not "Add Word". "Push-to-talk", not "Push-To-Talk".

## Typography

Inter for UI. JetBrains Mono for code, hotkeys, pronunciation, and the snippet trigger phrases. The mono usage is deliberate — it signals "this is a literal string the system cares about".

| Token | Size | Use |
|---|---|---|
| `text-3xl` | 32px | Hero numbers (rarely used) |
| `text-2xl` | 26px | Dashboard stat values |
| `text-xl` | 22px | Page titles, greetings |
| `text-lg` | 18px | Section headings |
| `text-md` | 14px | Sidebar nav, prominent body |
| `text-base` | 13px | Default body |
| `text-sm` | 12px | Secondary UI, button labels, captions |
| `text-xs` | 11px | Meta, uppercase labels, chip counts |

Line height is 1.55 for body. Letter spacing is -0.02em for the two largest sizes; the rest are 0.

## Spacing & radii

Spacing is a 4px scale: `--space-1` (4px) through `--space-12` (48px). Use named tokens, not raw pixels, anywhere it's likely to be reused.

Radii are deliberately limited:
- `--radius-sm` 4px — tiny pills like language tags
- `--radius-md` 8px — default for inputs, buttons, nav items
- `--radius-lg` 12px — cards, settings sections, the feed
- `--radius-xl` 14px — the app window itself
- `--radius-pill` 999px — chips, the floating bar

## Motion

- `--transition-fast` 120ms ease-out — color and background hovers.
- `--transition-base` 200ms ease-out — focus rings, toggles.
- `--transition-slow` 250ms ease-out — floating-bar state transitions (slower because the user is watching it).
- Waveform: 0.9s ease-in-out infinite per bar, with staggered delays. Don't randomize phase — the choreographed pattern reads as "the app is alive" rather than "noise".
- Listening pulse: 1.3s ease-in-out.

## Component conventions

### Cards

All cards share: `bg-surface` background, 1px `border-subtle` border, `--radius-lg` corners, 16px padding by default. Hover state for clickable cards lifts the border to `border-default` and translates Y by -1px.

### Tables

Header row: `bg-base` with a slight brown tint (`rgba(133, 88, 38, 0.05)`), 11px uppercase letter-spaced text in `text-secondary`. Body rows: 13px, hover lights to `bg-elevated`. Trailing column is reserved for an actions glyph (`⋯`).

### Inputs

All form controls are 32px tall. Focus state is a 3px `rgba(249, 115, 22, 0.15)` ring plus a `accent-from` border. White background on inputs (not surface) to make them stand out as interactive.

### Buttons

- **Primary** — accent gradient, white text, soft orange shadow, slight Y translate on hover. One per page.
- **Secondary** — white background, default border, no shadow. For everything else.
- **Hotkey** — mono font, elevated background, default border. Used in Settings.
- **Icon** — no background, mute color, hover to primary. Used in card headers.

### Floating bar

The single most important component. 52px tall, pill-shaped (26px radius), 340px minimum width, glassy (24px backdrop blur). Six states (idle / listening / processing / success / code / error), each with a colored border and box-shadow glow when active.

The bar is always-on-top, click-through when idle, click-receiving when listening or hovered. Clicking the bar in idle opens the main window; clicking during listening cancels and discards the audio.

### Sidebar nav

The active item has two things going for it: a faint orange tinted background (`rgba(249, 115, 22, 0.14)`) and a 2px gradient bar on the left edge. Both together create unmistakable "this is selected" without being loud.

## What's not yet in the system

- Onboarding flow (first-run experience, API key entry)
- Light/dark mode toggle wiring (Sunrise is the only theme today)
- Empty states for History, Snippets, Dictionary
- Modal / dialog component (no use cases yet)
- Toast / notification component (no use cases yet)
- Accessibility audit — color contrast on muted text needs verification
- Keyboard navigation focus rings beyond inputs

These will be added as the product needs them. When adding, document the addition here.

## Working with the system

When building a new screen:

1. Open `styleguide.html` and find the components you need.
2. Wire them up in your view. Don't restyle them — if something looks wrong, fix it in `components.css` so every screen benefits.
3. For values that aren't in `theme.css` yet, add them to `theme.css` first, then reference the new token. Never hardcode hex values in component or page CSS.
4. For new components, add the rule to `components.css`, add an example to `styleguide.html`, and document it in this file.
