// A single transcription row in the feed. Used by Dashboard and History.

import type { Transcription } from "../../types";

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
          // Preserve newlines from the mock data.
          style={{ whiteSpace: isCode ? "pre" : "normal" }}
        >
          {t.text}
        </div>
        <div className="feed-meta">
          {isCode && t.language && <span className="lang-tag">{t.language}</span>}
          <span>{isCode ? `· ${t.app}` : t.app}</span>
          <span>· {t.time}</span>
        </div>
      </div>
    </div>
  );
}
