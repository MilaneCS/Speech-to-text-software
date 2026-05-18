// Voice -- Tauri 2 desktop shell.
//
// Two windows:
//   - "main": the standard app window (Dashboard, History, Settings, etc.)
//   - "bar":  a borderless, always-on-top, transparent floating bar pinned
//             to the bottom-center of the primary monitor.

use tauri::{LogicalPosition, WebviewUrl, WebviewWindowBuilder};

// The bar window is intentionally larger than the visible pill so the glow
// shadow has room to extend outside the bar's edges without being clipped.
const BAR_WIDTH:  f64 = 480.0;
const BAR_HEIGHT: f64 = 100.0;
const BAR_BOTTOM_MARGIN: f64 = 24.0;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // The floating bar window. Created at runtime so we can give it
            // properties the static config can't express cleanly (transparent
            // background, no decorations, always on top, skip taskbar).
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
            // 24px above the taskbar. Use the dimensions we just configured
            // (outer_size() can return 0,0 right after build on some platforms).
            if let Ok(Some(monitor)) = bar.current_monitor() {
                let size  = monitor.size();
                let scale = monitor.scale_factor();
                let mon_w_logical = size.width  as f64 / scale;
                let mon_h_logical = size.height as f64 / scale;
                let x = (mon_w_logical - BAR_WIDTH) / 2.0;
                let y =  mon_h_logical - BAR_HEIGHT - BAR_BOTTOM_MARGIN;
                let _ = bar.set_position(LogicalPosition::new(x, y));
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Voice app");
}
