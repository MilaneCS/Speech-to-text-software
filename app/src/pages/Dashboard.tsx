// Dashboard — the landing page. Greeting + three stats + recent transcriptions.

import { transcriptions } from "../mockData";
import FeedItem from "./components/FeedItem";

export default function Dashboard() {
  // Show the four most recent transcriptions on the dashboard.
  const recent = transcriptions.slice(0, 4);

  return (
    <section className="page">
      <header className="page-header">
        <div className="greeting">Good evening, Antonio</div>
        <div className="page-subhead">
          You've dictated 12,840 words this week — about 4 hours saved vs typing.
        </div>
      </header>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Words this week</div>
          <div className="stat-value">12,840</div>
          <div className="stat-delta">↑ 18% vs last week</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg dictation speed</div>
          <div className="stat-value">
            142
            <span
              style={{
                fontSize: 14,
                color: "var(--text-secondary)",
                fontWeight: 400,
              }}
            >
              {" "}wpm
            </span>
          </div>
          <div className="stat-delta neutral">≈ 3× your typing speed</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Time saved</div>
          <div className="stat-value">4h 12m</div>
          <div className="stat-delta">↑ 38 min vs last week</div>
        </div>
      </div>

      <div className="section-title">Recent transcriptions</div>
      <div className="feed">
        {recent.map((t) => (
          <FeedItem key={t.id} t={t} />
        ))}
      </div>
    </section>
  );
}
