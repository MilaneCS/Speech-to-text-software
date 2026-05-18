// Dictionary — words and names you want spelled correctly.

import { useMemo, useState } from "react";
import { dictionary } from "../mockData";
import type { DictionaryCategory } from "../types";
import { IconSearch } from "../icons";

type Filter = "all" | DictionaryCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "names", label: "Names" },
  { key: "technical", label: "Technical" },
  { key: "acronyms", label: "Acronyms" },
];

export default function Dictionary() {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(
    () =>
      filter === "all"
        ? dictionary
        : dictionary.filter((d) => d.category === filter),
    [filter],
  );

  const counts: Record<Filter, number> = {
    all: dictionary.length,
    names: dictionary.filter((d) => d.category === "names").length,
    technical: dictionary.filter((d) => d.category === "technical").length,
    acronyms: dictionary.filter((d) => d.category === "acronyms").length,
  };

  return (
    <section className="page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Dictionary</h1>
          <p className="page-subhead">
            Words and names you want spelled correctly. Sent as hints to
            Deepgram on every transcription.
          </p>
        </div>
        <div className="page-actions">
          <div className="search-wrap">
            <IconSearch size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search words..."
            />
          </div>
          <button type="button" className="btn-primary">+ Add word</button>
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

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Word</th>
              <th>Pronunciation</th>
              <th>Category</th>
              <th>Last used</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => (
              <tr key={entry.id}>
                <td className="word">{entry.word}</td>
                <td><span className="phonetic">{entry.pronunciation}</span></td>
                <td><span className={`cat-tag ${entry.category}`}>{labelFor(entry.category)}</span></td>
                <td className="muted">{entry.lastUsed}</td>
                <td className="row-actions">⋯</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function labelFor(c: DictionaryCategory): string {
  if (c === "names") return "Names";
  if (c === "technical") return "Technical";
  return "Acronyms";
}
