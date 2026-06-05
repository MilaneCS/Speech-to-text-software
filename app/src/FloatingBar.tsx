// The floating bar window.
//
// Behavior:
//   - Click the bar (when idle) -> start recording. Click again -> stop & submit.
//   - Push and hold Ctrl+Shift+Space anywhere on the system -> same flow.
//   - The </> toggle on the right of the bar switches between prose and code mode.
//     In code mode, the transcript is routed through Claude before insertion.

import { useCallback, useEffect, useRef, useState } from "react";
import type { BarState } from "./types";
import {
  IconCheck,
  IconCode,
  IconMic,
  IconMicFilled,
  IconWarn,
} from "./icons";
import { startRecording, type Recording } from "./lib/audio";
import {
  onHotkeyPressed,
  onHotkeyReleased,
  transcribe,
} from "./lib/api";

const SUCCESS_LINGER_MS = 1500;
const ERROR_LINGER_MS = 2800;

export default function FloatingBar() {
  const [state, setState] = useState<BarState>("idle");
  const [codeMode, setCodeMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recordingRef = useRef<Recording | null>(null);
  const codeModeRef = useRef(false);
  const lingerTimeoutRef = useRef<number | null>(null);

  // Keep a ref of codeMode so the hotkey listeners (registered once) see the
  // latest value without having to re-register.
  useEffect(() => {
    codeModeRef.current = codeMode;
  }, [codeMode]);

  const clearLinger = () => {
    if (lingerTimeoutRef.current) {
      window.clearTimeout(lingerTimeoutRef.current);
      lingerTimeoutRef.current = null;
    }
  };

  const lingerThenIdle = (ms: number) => {
    clearLinger();
    lingerTimeoutRef.current = window.setTimeout(() => {
      setState("idle");
      setErrorMessage(null);
      lingerTimeoutRef.current = null;
    }, ms);
  };

  const beginRecording = useCallback(async () => {
    if (recordingRef.current) return; // already recording
    clearLinger();
    setErrorMessage(null);
    try {
      const rec = await startRecording();
      recordingRef.current = rec;
      setState(codeModeRef.current ? "code" : "listening");
    } catch (e) {
      console.error("Failed to start recording", e);
      setErrorMessage("Couldn't access microphone");
      setState("error");
      lingerThenIdle(ERROR_LINGER_MS);
    }
  }, []);

  const endAndSubmit = useCallback(async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    recordingRef.current = null;
    const mode = codeModeRef.current ? "code" : "prose";
    setState("processing");

    try {
      const result = await rec.stop();
      await transcribe(result.audio, mode, result.durationSeconds);
      setState("success");
      lingerThenIdle(SUCCESS_LINGER_MS);
    } catch (e) {
      console.error("Transcription failed", e);
      setErrorMessage(messageFor(e));
      setState("error");
      lingerThenIdle(ERROR_LINGER_MS);
    }
  }, []);

  // Subscribe to global hotkey events from Rust.
  useEffect(() => {
    let unlistenPressed: (() => void) | undefined;
    let unlistenReleased: (() => void) | undefined;
    onHotkeyPressed(() => beginRecording()).then((fn) => {
      unlistenPressed = fn;
    });
    onHotkeyReleased(() => endAndSubmit()).then((fn) => {
      unlistenReleased = fn;
    });
    return () => {
      unlistenPressed?.();
      unlistenReleased?.();
    };
  }, [beginRecording, endAndSubmit]);

  // Final cleanup on unmount.
  useEffect(() => {
    return () => {
      clearLinger();
      recordingRef.current?.cancel();
    };
  }, []);

  const onBarClick = () => {
    if (state === "listening" || state === "code") {
      endAndSubmit();
    } else if (state === "idle" || state === "success" || state === "error") {
      beginRecording();
    }
    // 'processing' is intentionally non-clickable.
  };

  const onCodeToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state === "listening" || state === "code" || state === "processing") return;
    setCodeMode((c) => !c);
  };

  const toggleDisabled = state === "listening" || state === "code" || state === "processing";

  return (
    <div className="bar-frame">
      <button
        type="button"
        className={`floating-bar ${state === "idle" ? "" : state}`}
        onClick={onBarClick}
        aria-label="Voice floating bar"
      >
        <BarIcon state={state} />
        <BarStatus state={state} codeMode={codeMode} errorMessage={errorMessage} />
        <button
          type="button"
          className={`code-toggle${codeMode ? " active" : ""}`}
          onClick={onCodeToggle}
          disabled={toggleDisabled}
          aria-label={codeMode ? "Code mode on" : "Code mode off"}
          title={codeMode ? "Code mode: on" : "Code mode: off"}
        >
          {"</>"}
        </button>
        <BarHint state={state} codeMode={codeMode} />
      </button>
    </div>
  );
}

// ----- Sub-components --------------------------------------------------------

function BarIcon({ state }: { state: BarState }) {
  return (
    <span className="bar-icon">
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

function BarStatus({
  state,
  codeMode,
  errorMessage,
}: {
  state: BarState;
  codeMode: boolean;
  errorMessage: string | null;
}) {
  if (state === "idle") {
    return (
      <span className="bar-status">
        <span className="muted">
          {codeMode ? "Hold Ctrl+Shift+Space (code mode)" : "Hold Ctrl+Shift+Space to dictate"}
        </span>
      </span>
    );
  }
  if (state === "listening") {
    return (
      <span className="bar-status">
        <Waveform />
      </span>
    );
  }
  if (state === "code") {
    return (
      <span className="bar-status">
        <Waveform />
        <span style={{ marginLeft: 8, fontSize: 12, color: "var(--text-on-warm)" }}>
          code mode
        </span>
      </span>
    );
  }
  if (state === "processing") {
    return (
      <span className="bar-status">
        <span className="shimmer">Transcribing…</span>
      </span>
    );
  }
  if (state === "success") {
    return <span className="bar-status">Copied to clipboard</span>;
  }
  return (
    <span className="bar-status">
      <span style={{ color: "var(--state-warning)" }}>
        {errorMessage ?? "Something went wrong"}
      </span>
    </span>
  );
}

function BarHint({ state, codeMode }: { state: BarState; codeMode: boolean }) {
  let text = "Ctrl+Shift+Space";
  if (state === "listening" || state === "code") text = "release to send";
  else if (state === "success") text = "Ctrl+V to paste";
  else if (state === "processing") text = "…";
  else if (codeMode) text = "code mode";
  return <span className="bar-hint">{text}</span>;
}

function Waveform() {
  return (
    <span className="waveform">
      {Array.from({ length: 7 }).map((_, i) => (
        <span key={i} className="wbar" />
      ))}
    </span>
  );
}

// ----- Helpers ---------------------------------------------------------------

function messageFor(e: unknown): string {
  const msg = String(e ?? "").toLowerCase();
  if (msg.includes("no api key") || msg.includes("missing")) {
    return "Add an API key in Account first";
  }
  if (msg.includes("auth") || msg.includes("401")) {
    return "API key was rejected";
  }
  if (msg.includes("network") || msg.includes("dns") || msg.includes("connect")) {
    return "Network error — check your connection";
  }
  return "Couldn't transcribe — click to retry";
}
