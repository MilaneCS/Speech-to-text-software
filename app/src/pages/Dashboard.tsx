// Dashboard -- the landing page. Greeting + three live stats + recent transcriptions.
// Reads from the Rust backend (SQLite) and refreshes on the `new-transcription` event.

import { useEffect, useState } from "react";
import {
  getHistory,
  getStats,
  onNewTranscription,
  type Stats,
  type Transcription,
} from "../lib/api";
import FeedItem from "./components/FeedItem";

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Transcription[]>([]);

  const refresh = async () => {
    try {
      const [s, h] = await Promise.all([getStats(), getHistory(4)]);
      setStats(s);
      setRecent(h);
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    }
  };

  useEffect(() => {
    refresh();
    let unlisten: (() => void) | undefined;
    onNewTranscription(() => refresh()).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, []);

  const greeting = greetingFor(new Date().getHours());
  const wordsWeek = stats?.words_week ?? 0;
  const subhead = wordsWeek > 0
    ? `You've dictated ${wordsWeek.toLocaleString()} words this week.`
    : "Hold Ctrl+Shift+Space anywhere on your computer to start dictating.";

  return (
    <section className="page">
      <header className="page-header">
        <div className="greeting">{greeting}, Antonio</div>
        <div className="page-subhead">{subhead}</div>
      </header>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Words this week</div>
          <div className="stat-value">{wordsWeek.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Minutes transcribed (month)</div>
          <div className="stat-value">{formatMinutes(stats?.minutes_month)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Code transcriptions (month)</div>
          <div className="stat-value">{stats?.code_count_month ?? 0}</div>
          <div className="stat-delta neutral">via Claude</div>
        </div>
      </div>

      <div className="section-title">Recent transcriptions</div>
      {recent.length === 0 ? (
        <div className="empty-state">
          No transcriptions yet — hold Ctrl+Shift+Space, say something, and release.
        </div>
      ) : (
        <div className="feed">
          {recent.map((t) => (
            <FeedItem key={t.id} t={t} />
          ))}
        </div>
      )}
    </section>
  );
}

function greetingFor(hour: number): string {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatMinutes(min?: number): string {
  if (!min || min <= 0) return "0";
  if (min < 1) return min.toFixed(1);
  return Math.round(min).toLocaleString();
}
