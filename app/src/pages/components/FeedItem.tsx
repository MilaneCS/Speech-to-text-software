// A single transcription row in the feed. Used by Dashboard and History.

import type { Transcription } from "../../lib/api";

interface Props {
  t: Transcription;
}

export default function FeedItem({ t }: Props) {
  const isCode = t.kind === "code";
  return (
    <div className="feed-item">
      <div className={`feed-type${isCode ? " code" : ""}`}>
        {isCode ? "</>" : "A"}
      </div>
      <div className="feed-content">
        <div
          className={`feed-text${isCode ? " code" : ""}`}
          style={{ whiteSpace: isCode ? "pre" : "normal" }}
        >
          {t.text}
        </div>
        <div className="feed-meta">
          {isCode && t.language && <span className="lang-tag">{t.language}</span>}
          <span>{formatRelative(t.created_at)}</span>
          {t.used_anthropic && <span>· via Claude</span>}
          <span>· {t.word_count} {t.word_count === 1 ? "word" : "words"}</span>
        </div>
      </div>
    </div>
  );
}

function formatRelative(ts: number): string {
  const diffMs = Date.now() - ts;
  const sec = Math.max(0, Math.floor(diffMs / 1000));
  if (sec < 30) return "just now";
  if (sec < 60) return `${sec} sec ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} hr ago`;
  const days = Math.floor(sec / 86400);
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}
