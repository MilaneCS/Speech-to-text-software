// The left sidebar nav. Brand mark at top, six nav items below.

import type { PageKey } from "../types";
import {
  IconAccount,
  IconDashboard,
  IconDictionary,
  IconHistory,
  IconSettings,
  IconSnippets,
} from "../icons";

interface SidebarProps {
  active: PageKey;
  onChange: (page: PageKey) => void;
}

const NAV: { key: PageKey; label: string; Icon: typeof IconDashboard }[] = [
  { key: "dashboard", label: "Dashboard", Icon: IconDashboard },
  { key: "history", label: "History", Icon: IconHistory },
  { key: "dictionary", label: "Dictionary", Icon: IconDictionary },
  { key: "snippets", label: "Snippets", Icon: IconSnippets },
  { key: "settings", label: "Settings", Icon: IconSettings },
  { key: "account", label: "Account", Icon: IconAccount },
];

export default function Sidebar({ active, onChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">V</div>
        <div className="brand-name">Voice</div>
      </div>
      <nav className="nav">
        {NAV.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`nav-item ${active === key ? "active" : ""}`}
            onClick={() => onChange(key)}
          >
            <Icon className="nav-icon" />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
