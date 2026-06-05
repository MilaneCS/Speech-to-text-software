// History -- every transcription, grouped by date bucket and filterable.

import { useEffect, useMemo, useState } from "react";
import { getHistory, onNewTranscription, type Transcription } from "../lib/api";
import { IconSearch } from "../icons";
import FeedItem from "./components/FeedItem";

type Filter = "all" | "today" | "this-week" | "code" | "prose";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "today", label: "Today" },
  { key: "this-week", label: "This week" },
  { key: "code", label: "Code" },
  { key: "prose", label: "Prose" },
];

export default function History() {
  const [items, setItems] = useState<Transcription[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const refresh = async () => {
    try {
      setItems(await getHistory(200));
    } catch (e) {
      console.error("Failed to load history", e);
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

  const todayStart = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }, []);
  const yesterdayStart = todayStart - 86_400_000;
  const weekStart = todayStart - 7 * 86_400_000;

  const counts = useMemo<Record<Filter, number>>(() => {
    return {
      all: items.length,
      today: items.filter((t) => t.created_at >= todayStart).length,
      "this-week": items.filter((t) => t.created_at >= weekStart).length,
      code: items.filter((t) => t.kind === "code").length,
      prose: items.filter((t) => t.kind === "prose").length,
    };
  }, [items, todayStart, weekStart]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((t) => {
      if (filter === "today" && t.created_at < todayStart) return false;
      if (filter === "this-week" && t.created_at < weekStart) return false;
      if (filter === "code" && t.kind !== "code") return false;
      if (filter === "prose" && t.kind !== "prose") return false;
      if (q && !t.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, filter, search, todayStart, weekStart]);

  const today = filtered.filter((t) => t.created_at >= todayStart);
  const yesterday = filtered.filter(
    (t) => t.created_at >= yesterdayStart && t.created_at < todayStart,
  );
  const older = filtered.filter((t) => t.created_at < yesterdayStart);

  return (
    <section className="page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-subhead">
            Everything you've dictated. Searchable and filterable.
          </p>
        </div>
        <div className="page-actions">
          <div className="search-wrap">
            <IconSearch size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search transcriptions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="filter-chips">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`chip${filter === key ? " active" : ""}`}
            onClick={() => setFilter(key)}
          >
            {label} <span className="chip-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          No transcriptions yet — hold Ctrl+Shift+Space, say something, and release.
        </div>
      ) : (
        <>
          {today.length > 0 && (
            <>
              <div className="section-title">Today</div>
              <div className="feed" style={{ marginBottom: 20 }}>
                {today.map((t) => (
                  <FeedItem key={t.id} t={t} />
                ))}
              </div>
            </>
          )}

          {yesterday.length > 0 && (
            <>
              <div className="section-title">Yesterday</div>
              <div className="feed" style={{ marginBottom: 20 }}>
                {yesterday.map((t) => (
                  <FeedItem key={t.id} t={t} />
                ))}
              </div>
            </>
          )}

          {older.length > 0 && (
            <>
              <div className="section-title">Earlier</div>
              <div className="feed">
                {older.map((t) => (
                  <FeedItem key={t.id} t={t} />
                ))}
              </div>
            </>
          )}

          {filtered.length === 0 && (
            <div className="empty-state">No transcriptions match this filter.</div>
          )}
        </>
      )}
    </section>
  );
}
