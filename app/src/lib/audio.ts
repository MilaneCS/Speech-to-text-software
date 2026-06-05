// MediaRecorder helper. Wraps the browser API in a small Promise-based
// interface so callers don't deal with event listeners directly.

export interface Recording {
  /** Stop the recording, tear down the mic stream, and return the bytes. */
  stop: () => Promise<RecordingResult>;
  /** Discard the recording without producing a result. */
  cancel: () => void;
}

export interface RecordingResult {
  audio: Uint8Array;
  durationSeconds: number;
  mimeType: string;
}

export async function startRecording(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone access is not available in this environment");
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickMimeType();

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];
  const startedAt = performance.now();

  recorder.addEventListener("dataavailable", (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  });

  recorder.start();

  const teardown = () => {
    stream.getTracks().forEach((t) => t.stop());
  };

  return {
    stop: () =>
      new Promise<RecordingResult>((resolve, reject) => {
        recorder.addEventListener(
          "stop",
          async () => {
            try {
              const blob = new Blob(chunks, { type: mimeType });
              const buffer = await blob.arrayBuffer();
              const audio = new Uint8Array(buffer);
              const durationSeconds = (performance.now() - startedAt) / 1000;
              teardown();
              resolve({ audio, durationSeconds, mimeType });
            } catch (e) {
              teardown();
              reject(e);
            }
          },
          { once: true },
        );
        try {
          recorder.stop();
        } catch (e) {
          teardown();
          reject(e);
        }
      }),
    cancel: () => {
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        /* ignore */
      }
      teardown();
    },
  };
}

function pickMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const t of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) {
      return t;
    }
  }
  return "audio/webm";
}
