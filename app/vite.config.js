import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Vite config for a Tauri 2 desktop app with two webview windows:
// - main window  (index.html)
// - floating bar (bar.html)
var debug = process.env.TAURI_DEBUG === "true";
export default defineConfig({
    plugins: [react()],
    clearScreen: false,
    server: {
        port: 1420,
        strictPort: true,
    },
    envPrefix: ["VITE_", "TAURI_"],
    build: {
        target: "es2020",
        minify: !debug,
        cssMinify: false,
        sourcemap: debug,
        rollupOptions: {
            input: {
                main: "index.html",
                bar: "bar.html",
            },
        },
    },
});
