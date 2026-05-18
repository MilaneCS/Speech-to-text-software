// Entry point for the floating bar window.

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import FloatingBar from "./FloatingBar";
import "./styles/theme.css";
import "./styles/components.css";
import "./styles/bar.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element in bar.html");

createRoot(root).render(
  <StrictMode>
    <FloatingBar />
  </StrictMode>,
);
