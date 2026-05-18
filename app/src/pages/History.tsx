// History — every transcription, grouped by date bucket and filterable.

import { useMemo, useState } from "react";
import { transcriptions } from "../mockData";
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
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    return transcriptions.filter((t) => {
      if (filter === "all") return true;
      if (filter === "today") return t.bucket === "today";
      if (filter === "this-week")
        return t.bucket === "today" || t.bucket === "yesterday" || t.bucket === "this-week";
      if (filter === "code") return t.kind === "code";
      if (filter === "prose") return t.kind === "prose";
      return true;
    });
  }, [filter]);

  const today = filtered.filter((t) => t.bucket === "today");
  const yesterday = filtered.filter((t) => t.bucket === "yesterday");

  const counts: Record<Filter, number> = {
    all: transcriptions.length,
    today: transcriptions.filter((t) => t.bucket === "today").length,
    "this-week": transcriptions.length,
    code: transcriptions.filter((t) => t.kind === "code").length,
    prose: transcriptions.filter((t) => t.kind === "prose").length,
  };

  return (
    <section className="page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-subhead">
            Everything you've dictated. Searchable, filterable, exportable.
          </p>
        </div>
        <div className="page-actions">
          <div className="search-wrap">
            <IconSearch size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search transcriptions..."
            />
          </div>
          <button type="button" className="btn-secondary">Export</button>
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

      {today.length > 0 && (
        <>
          <div className="section-title">Today</div>
          <div className="feed" style={{ marginBottom: 20 }}>
            {today.map((t) => <FeedItem key={t.id} t={t} />)}
          </div>
        </>
      )}

      {yesterday.length > 0 && (
        <>
          <div className="section-title">Yesterday</div>
          <div className="feed">
            {yesterday.map((t) => <FeedItem key={t.id} t={t} />)}
          </div>
        </>
      )}

      {filtered.length === 0 && (
        <div className="empty-state">
          No transcriptions match this filter.
        </div>
      )}
    </section>
  );
}
