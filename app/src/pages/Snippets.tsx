// Snippets — wake-phrase shortcuts that expand into longer blocks of text.

import { snippets } from "../mockData";
import { IconSearch } from "../icons";

export default function Snippets() {
  return (
    <section className="page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Snippets</h1>
          <p className="page-subhead">
            Say a wake phrase and Voice expands it into a longer block of text.
          </p>
        </div>
        <div className="page-actions">
          <div className="search-wrap">
            <IconSearch size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search snippets..."
            />
          </div>
          <button type="button" className="btn-primary">+ New snippet</button>
        </div>
      </div>

      <div className="snippet-grid">
        {snippets.map((s) => (
          <div key={s.id} className="snippet-card">
            <div className="snippet-header">
              <div className="snippet-trigger">"{s.trigger}"</div>
              <button type="button" className="icon-btn" aria-label="Snippet actions">⋯</button>
            </div>
            <div className="snippet-preview" style={{ whiteSpace: "pre-line" }}>
              {s.preview}
            </div>
            <div className="snippet-meta">
              <span>Used {s.uses} times</span>
              <span>· last used {s.lastUsed}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
