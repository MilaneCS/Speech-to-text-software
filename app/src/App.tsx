// Main window. Renders the sidebar nav and the active page.

import { useState } from "react";
import type { PageKey } from "./types";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Dictionary from "./pages/Dictionary";
import Snippets from "./pages/Snippets";
import Settings from "./pages/Settings";
import Account from "./pages/Account";

const PAGES: Record<PageKey, () => JSX.Element> = {
  dashboard: Dashboard,
  history: History,
  dictionary: Dictionary,
  snippets: Snippets,
  settings: Settings,
  account: Account,
};

export default function App() {
  const [page, setPage] = useState<PageKey>("dashboard");
  const PageComponent = PAGES[page];

  return (
    <div className="app-shell">
      <Sidebar active={page} onChange={setPage} />
      <main className="main">
        <PageComponent />
      </main>
    </div>
  );
}
