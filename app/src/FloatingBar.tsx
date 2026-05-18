// The floating bar window — a self-contained component that demos all six
// states. Click the bar to start a fake dictation cycle:
//   idle → listening → processing → success → idle
//
// In the real app these state transitions would be driven by the audio
// pipeline, but for the frontend mockup the bar self-cycles so the user can
// see it work without setting up a microphone.

import { useEffect, useRef, useState } from "react";
import type { BarState } from "./types";
import {
  IconCheck,
  IconCode,
  IconMic,
  IconMicFilled,
  IconWarn,
} from "./icons";

// Approximate the natural cadence of a short dictation.
const CYCLE: { state: BarState; ms: number }[] = [
  { state: "listening", ms: 2200 },
  { state: "processing", ms: 1100 },
  { state: "success", ms: 1500 },
];

export default function FloatingBar() {
  const [state, setState] = useState<BarState>("idle");
  const timeouts = useRef<number[]>([]);

  // Clear any pending timeouts on unmount.
  useEffect(() => {
    return () => {
      timeouts.current.forEach((id) => window.clearTimeout(id));
      timeouts.current = [];
    };
  }, []);

  function clearPending() {
    timeouts.current.forEach((id) => window.clearTimeout(id));
    timeouts.current = [];
  }

  function startCycle() {
    if (state !== "idle") {
      // Clicking during a cycle cancels back to idle.
      clearPending();
      setState("idle");
      return;
    }

    let elapsed = 0;
    CYCLE.forEach(({ state: s, ms }) => {
      const id = window.setTimeout(() => setState(s), elapsed);
      timeouts.current.push(id);
      elapsed += ms;
    });
    const finalId = window.setTimeout(() => setState("idle"), elapsed);
    timeouts.current.push(finalId);
  }

  return (
    <div className="bar-frame">
      <button
        type="button"
        className={`floating-bar ${state === "idle" ? "" : state}`}
        onClick={startCycle}
        data-tauri-drag-region
        aria-label="Voice floating bar"
      >
        <BarIcon state={state} />
        <BarStatus state={state} />
        <BarHint state={state} />
      </button>
    </div>
  );
}

function BarIcon({ state }: { state: BarState }) {
  return (
    <span className="bar-icon" data-tauri-drag-region>
      {state === "idle" && <IconMic size={20} />}
      {state === "listening" && (
        <>
          <IconMicFilled size={20} />
          <span className="mic-pulse" />
        </>
      )}
      {state === "processing" && <span className="spinner" />}
      {state === "success" && <IconCheck size={20} />}
      {state === "code" && <IconCode size={20} />}
      {state === "error" && <IconWarn size={20} />}
    </span>
  );
}

function BarStatus({ state }: { state: BarState }) {
  if (state === "idle") {
    return (
      <span className="bar-status" data-tauri-drag-region>
        <span className="muted">Hold Right Alt to dictate</span>
      </span>
    );
  }
  if (state === "listening") {
    return (
      <span className="bar-status" data-tauri-drag-region>
        <span className="waveform">
          {Array.from({ length: 7 }).map((_, i) => (
            <span key={i} className="wbar" />
          ))}
        </span>
      </span>
    );
  }
  if (state === "processing") {
    return (
      <span className="bar-status" data-tauri-drag-region>
        <span className="shimmer">Transcribing…</span>
      </span>
    );
  }
  if (state === "success") {
    return (
      <span className="bar-status" data-tauri-drag-region>
        Inserted into VS Code
      </span>
    );
  }
  if (state === "code") {
    return (
      <span className="bar-status" data-tauri-drag-region>
        Code mode · listening
      </span>
    );
  }
  return (
    <span className="bar-status" data-tauri-drag-region>
      <span style={{ color: "var(--state-warning)" }}>
        Couldn&apos;t transcribe — click to retry
      </span>
    </span>
  );
}

function BarHint({ state }: { state: BarState }) {
  const text =
    state === "listening" || state === "code"
      ? "Release to send"
      : state === "success"
        ? "Ctrl+Z to undo"
        : "Right Alt";
  return (
    <span className="bar-hint" data-tauri-drag-region>
      {text}
    </span>
  );
}
