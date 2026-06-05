// Account -- profile, API keys, and monthly usage.
//
// The keys live in SQLite via the Rust backend. The frontend only ever sees
// a masked display string ("••••a7c2") -- never the full key.

import { useEffect, useState } from "react";
import {
  deleteApiKey,
  getKeyStatus,
  getStats,
  onNewTranscription,
  setApiKey,
  type KeyStatus,
  type Provider,
  type Stats,
} from "../lib/api";

export default function Account() {
  const [status, setStatus] = useState<KeyStatus | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const refresh = async () => {
    try {
      const [s, st] = await Promise.all([getKeyStatus(), getStats()]);
      setStatus(s);
      setStats(st);
    } catch (e) {
      console.error("Failed to load account data", e);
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

  return (
    <section className="page">
      <header className="page-header">
        <h1 className="page-title">Account</h1>
        <p className="page-subhead">Your profile and API connections.</p>
      </header>

      <div className="profile-card">
        <div className="avatar">A</div>
        <div className="profile-info">
          <div className="profile-name">Antonio Milane</div>
          <div className="profile-email">antonio.milane.personal@gmail.com</div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">API keys</h2>
        <p className="section-desc">
          Voice connects directly to these providers. Keys are stored locally and
          never leave this device.
        </p>
        <KeyRow
          provider="groq"
          name="Groq"
          description="Speech-to-text · Whisper Large v3"
          isSet={status?.groq_set ?? false}
          mask={status?.groq_mask ?? ""}
          onChanged={refresh}
        />
        <KeyRow
          provider="anthropic"
          name="Anthropic"
          description="Code generation · Claude Sonnet 4.6"
          isSet={status?.anthropic_set ?? false}
          mask={status?.anthropic_mask ?? ""}
          onChanged={refresh}
        />
      </div>

      <div className="settings-section">
        <h2 className="section-h">Usage this month</h2>
        <div className="usage-grid">
          <div className="usage-card">
            <div className="usage-label">Minutes transcribed</div>
            <div className="usage-value">{formatMinutes(stats?.minutes_month)}</div>
            <div className="usage-meta">Groq Whisper</div>
          </div>
          <div className="usage-card">
            <div className="usage-label">Words this week</div>
            <div className="usage-value">{(stats?.words_week ?? 0).toLocaleString()}</div>
            <div className="usage-meta">
              {(stats?.words_total ?? 0).toLocaleString()} all-time
            </div>
          </div>
          <div className="usage-card">
            <div className="usage-label">Code transcriptions</div>
            <div className="usage-value">{stats?.code_count_month ?? 0}</div>
            <div className="usage-meta">
              {(stats?.code_count_total ?? 0).toLocaleString()} all-time · Claude
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ----- Sub-components --------------------------------------------------------

interface KeyRowProps {
  provider: Provider;
  name: string;
  description: string;
  isSet: boolean;
  mask: string;
  onChanged: () => Promise<void> | void;
}

function KeyRow({ provider, name, description, isSet, mask, onChanged }: KeyRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      await setApiKey(provider, draft);
      setDraft("");
      setEditing(false);
      await onChanged();
    } catch (e) {
      setErr(`Couldn't save: ${e}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteApiKey(provider);
      await onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="key-row">
      <div className="key-info">
        <div className="key-name">
          <span className={`key-dot${isSet ? "" : " off"}`} />
          {name}
        </div>
        <div className="key-desc">{description}</div>
        {err && <div className="key-desc" style={{ color: "var(--state-warning)" }}>{err}</div>}
      </div>
      {editing ? (
        <>
          <input
            type="password"
            className="search-input"
            style={{ minWidth: 240, paddingLeft: 12 }}
            placeholder={`Paste your ${name} API key`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void save();
              if (e.key === "Escape") {
                setEditing(false);
                setDraft("");
                setErr(null);
              }
            }}
            autoFocus
            disabled={busy}
          />
          <button type="button" className="btn-primary" onClick={save} disabled={busy || !draft.trim()}>
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setEditing(false);
              setDraft("");
              setErr(null);
            }}
            disabled={busy}
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <div className="key-value">{isSet ? mask : "not connected"}</div>
          <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
            {isSet ? "Update" : "Add key"}
          </button>
          {isSet && (
            <button
              type="button"
              className="btn-secondary"
              onClick={remove}
              disabled={busy}
              title="Remove this API key"
            >
              Remove
            </button>
          )}
        </>
      )}
    </div>
  );
}

function formatMinutes(min?: number): string {
  if (!min || min <= 0) return "0";
  if (min < 1) return min.toFixed(1);
  return Math.round(min).toLocaleString();
}
