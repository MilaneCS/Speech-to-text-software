# Speech-to-Text API Plan

**Context:** Native Windows app, online-only, push-to-talk (batch) transcription, with the ability to turn speech into code. Priority on a great UI and user-friendly experience.

## Recommendation in one sentence

Use **Deepgram Nova-3** for speech-to-text and **Claude (Anthropic API)** for converting the transcript into code, wrapped in a **Tauri + React/TypeScript** desktop app.

## Why split STT and code generation into two APIs

No speech-to-text API alone produces usable code — they're trained to transcribe spoken words, not to format syntax, infer variable names, or handle "open paren" vs "equals equals". The realistic architecture is:

1. **Audio → text** with a speech-to-text API (Deepgram).
2. **Text → code** with an LLM (Claude Sonnet 4.6).

Trying to do both in one model means compromising on both. Splitting them lets each stage do what it does best, and it makes the system debuggable — when something goes wrong, you can see whether it was the transcription or the code generation that failed.

## API comparison (batch transcription, online)

Prices are per minute of audio, approximate as of mid-2025. Verify before committing.

### Top picks

**Deepgram Nova-3** — *recommended primary*
- Cost: ~$0.0043/min for prerecorded audio.
- Strengths: Fast (returns a 30s clip in ~1–2s), accurate, supports custom vocabulary via the `keyterm` parameter — you can hint it about programming words like "TypeScript", "useState", "kebab case". Excellent automatic punctuation. Generous free credit on signup.
- Weaknesses: Smaller ecosystem than OpenAI; fewer code samples online.

**OpenAI gpt-4o-transcribe** — *strong alternative*
- Cost: ~$0.006/min for the full model, ~$0.003/min for `gpt-4o-mini-transcribe`.
- Strengths: Among the highest raw accuracy of any STT API. Easy to add if you're already using OpenAI for other things. Supports a `prompt` field for biasing context.
- Weaknesses: No first-class custom vocabulary the way Deepgram has; the `prompt` field is a softer hint. Slightly more expensive than Deepgram.

### Also-rans

**OpenAI Whisper-1** — $0.006/min. The older Whisper model. Solid but outclassed by `gpt-4o-transcribe` on the same platform.

**AssemblyAI Universal-2** — ~$0.012/min. Excellent accuracy plus extras like sentiment and summarization that you don't need for this app. Pricier.

**Azure Speech / Google Speech-to-Text** — ~$0.016/min and up. Enterprise-grade, more complex to integrate. Worth considering only if you already have a footprint on Azure or GCP.

**Groq (Whisper Large v3)** — Very cheap with a free tier, great for prototyping. Less mature for production.

## Why Deepgram specifically for speech-to-code

Three things matter for this app that push the choice toward Deepgram:

1. **Custom vocabulary.** Coding speech contains words STT models rarely hear: "kebab case", "Tauri", "useEffect", "JSX", "TanStack". Deepgram's `keyterm` parameter boosts recognition of words you supply. OpenAI's `prompt` field is a workable but less reliable substitute.
2. **Latency.** Even in batch mode, Deepgram is fast enough that push-to-talk feels instant. Slower APIs make the loop feel sluggish.
3. **Cost.** At ~$0.004/min, a heavy user dictating four hours a day costs about $1/day in transcription. That's the right ceiling for a downloadable app, whether you absorb the cost or have users bring their own key.

## End-to-end pipeline (per push-to-talk session)

1. User holds the hotkey and speaks: *"function that takes a string and returns it reversed, name it reverseString, TypeScript"*.
2. App captures microphone audio locally (16kHz mono is fine).
3. Audio → Deepgram → raw transcript.
4. Raw transcript + context (active file's language, optionally surrounding code) → Claude Sonnet 4.6 with a system prompt like *"You convert dictated descriptions into clean code. Output only the code, no commentary."*
5. Claude returns formatted code.
6. App inserts at the cursor or copies to clipboard.

The Claude step is what turns "function called reverse string" into proper syntax, and disambiguates phrasings like "equals equals" vs "set to".

## Tech stack recommendation: Tauri + React/TypeScript

Given the goals (great UI, native Windows, downloadable), the best fit:

- **Tauri 2** for the application shell. Bundles to roughly 5MB on Windows versus ~100MB for Electron. Native window chrome, system tray, and global hotkeys are all first-class. Rust backend handles audio capture via the `cpal` crate when you're ready.
- **React + TypeScript + Tailwind** for the UI. "Really good UI" is much easier to iterate on in web technology than in WPF or native Windows toolkits, and Tauri lets you ship it in a small native binary.
- **Web Audio API / MediaRecorder** inside the Tauri webview for microphone capture on day one. Avoids needing to write Rust audio code immediately.

If Rust is a blocker, **Electron + React/TypeScript** is the safe alternative — same UI story, bigger bundle, simpler if you already know Node. Avoid WPF/.NET MAUI (Windows-only, slower UI iteration) and Python+Qt (distribution is painful).

## Unit economics

For a user dictating one hour a day:
- Deepgram transcription: ~$0.26/day, roughly $8/month.
- Claude Sonnet 4.6 for transcript-to-code (assume 2KB in, 1KB out, 50 requests/day): ~$0.30/day, roughly $9/month.
- **Combined ceiling: ~$17/month for a heavy user.**

Light users will land in the few-dollars-a-month range. The cleanest pricing is either to have users bring their own API keys for a flat license, or to bake the API cost into a subscription with a comfortable margin.

## Suggested next steps

1. Sign up for Deepgram and Anthropic, grab API keys.
2. Build the core pipeline as a CLI first: WAV file in, code out. This validates the speech-to-code idea before any UI work.
3. Once the CLI produces usable code consistently, scaffold the Tauri app.
4. Ship the simplest possible UI first — one window, a record button, an output area. Add global hotkey and clipboard insertion next.

This sequence keeps you from spending weeks on UI before knowing whether the core feature works.
