// Voice -- Tauri 2 desktop shell.
//
// Two windows:
//   - "main": the standard app window (Dashboard, History, Settings, etc.)
//   - "bar":  a borderless, always-on-top, transparent floating bar pinned
//             to the bottom-center of the primary monitor.
//
// Backend modules under src/ handle persistence (db), HTTP clients (groq,
// anthropic), shared state, and the commands the frontend invokes.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

pub mod error;
pub mod db;
pub mod groq;
pub mod anthropic;
pub mod state;
pub mod commands;

use tauri::{LogicalPosition, Manager, WebviewUrl, WebviewWindowBuilder, Emitter};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

use crate::anthropic::AnthropicClient;
use crate::db::Db;
use crate::groq::GroqClient;
use crate::state::AppState;

// The bar window is intentionally larger than the visible pill so the glow
// shadow has room to extend outside the bar's edges without being clipped.
const BAR_WIDTH:  f64 = 480.0;
const BAR_HEIGHT: f64 = 100.0;
const BAR_BOTTOM_MARGIN: f64 = 24.0;

// Push-to-talk hotkey. Ctrl+Shift+Space is unlikely to conflict and is easy to
// hold with one hand. Configurable from the Settings page in a later round.
fn push_to_talk_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    let name = match event.state() {
                        ShortcutState::Pressed => "hotkey-pressed",
                        ShortcutState::Released => "hotkey-released",
                    };
                    let _ = app.emit(name, ());
                })
                .build(),
        )
        .setup(|app| {
            // ----- Initialize shared state ------------------------------------
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("cannot resolve app data dir: {e}"))?;
            std::fs::create_dir_all(&data_dir).ok();
            let db_path = data_dir.join("voice.db");
            let db = Db::open(&db_path)?;
            app.manage(AppState {
                db: tokio::sync::Mutex::new(db),
                groq: GroqClient::new(),
                anthropic: AnthropicClient::new(),
            });

            // ----- Register the global push-to-talk hotkey --------------------
            // If registration fails (e.g. the OS reports the combo as already
            // bound), we don't crash -- the click-to-record path still works.
            let _ = app.global_shortcut().register(push_to_talk_shortcut());

            // ----- Floating bar window ----------------------------------------
            let bar = WebviewWindowBuilder::new(app, "bar", WebviewUrl::App("bar.html".into()))
                .title("Voice Bar")
                .inner_size(BAR_WIDTH, BAR_HEIGHT)
                .resizable(false)
                .decorations(false)
                .transparent(true)
                .always_on_top(true)
                .skip_taskbar(true)
                .shadow(false)
                .visible(true)
                .build()?;

            // Position the bar at the bottom-center of the primary monitor,
            // 24px above the taskbar.
            if let Ok(Some(monitor)) = bar.current_monitor() {
                let size = monitor.size();
                let scale = monitor.scale_factor();
                let mon_w_logical = size.width as f64 / scale;
                let mon_h_logical = size.height as f64 / scale;
                let x = (mon_w_logical - BAR_WIDTH) / 2.0;
                let y =  mon_h_logical - BAR_HEIGHT - BAR_BOTTOM_MARGIN;
                let _ = bar.set_position(LogicalPosition::new(x, y));
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::set_api_key,
            commands::get_key_status,
            commands::delete_api_key,
            commands::transcribe,
            commands::get_history,
            commands::get_stats,
            commands::delete_transcription,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Voice app");
}
