// Tauri commands -- the surface area the frontend invokes via @tauri-apps/api.
//
// All commands are async because they may need to await Mutex lock acquisition
// or HTTP responses. State is injected by Tauri.

use crate::db::{KeyStatus, Stats, Transcription};
use crate::error::Error;
use crate::state::AppState;
use serde::Serialize;
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_clipboard_manager::ClipboardExt;

#[derive(Serialize, Clone)]
pub struct TranscribeResult {
    pub id: i64,
    pub text: String,
    pub kind: String,
    pub language: Option<String>,
    pub word_count: i64,
    pub used_anthropic: bool,
}

// --- Key management ----------------------------------------------------------

#[tauri::command]
pub async fn set_api_key(
    provider: String,
    key: String,
    state: State<'_, AppState>,
) -> Result<(), Error> {
    let db = state.db.lock().await;
    db.set_api_key(&provider, &key)
}

#[tauri::command]
pub async fn get_key_status(state: State<'_, AppState>) -> Result<KeyStatus, Error> {
    let db = state.db.lock().await;
    db.get_key_status()
}

#[tauri::command]
pub async fn delete_api_key(
    provider: String,
    state: State<'_, AppState>,
) -> Result<(), Error> {
    let db = state.db.lock().await;
    db.delete_api_key(&provider)
}

// --- The pipeline ------------------------------------------------------------

#[tauri::command]
pub async fn transcribe(
    audio: Vec<u8>,
    mode: String,
    duration_seconds: f64,
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<TranscribeResult, Error> {
    if !matches!(mode.as_str(), "prose" | "code") {
        return Err(Error::InvalidInput(format!("unknown mode: {mode}")));
    }
    if audio.is_empty() {
        return Err(Error::InvalidInput("audio is empty".into()));
    }
    if duration_seconds <= 0.0 {
        return Err(Error::InvalidInput("duration must be positive".into()));
    }

    // Pull the Groq key. Lock is released before the await so other commands
    // can proceed while we're waiting on the network.
    let groq_key = {
        let db = state.db.lock().await;
        db.get_api_key("groq")?
            .ok_or_else(|| Error::MissingKey("groq".into()))?
    };

    // Step 1: speech to text
    let transcript = state.groq.transcribe(&groq_key, audio).await?;

    // Step 2: if code mode, route through Claude
    let (text, used_anthropic) = if mode == "code" {
        let anth_key = {
            let db = state.db.lock().await;
            db.get_api_key("anthropic")?
                .ok_or_else(|| Error::MissingKey("anthropic".into()))?
        };
        let code = state.anthropic.generate_code(&anth_key, &transcript).await?;
        (code, true)
    } else {
        (transcript, false)
    };

    // Step 3: persist
    let word_count = text.split_whitespace().count() as i64;
    let language: Option<String> = None; // language detection is a future feature
    let id = {
        let db = state.db.lock().await;
        db.insert_transcription(
            &mode,
            language.as_deref(),
            &text,
            duration_seconds,
            word_count,
            used_anthropic,
        )?
    };

    // Step 4: copy to clipboard so the user can paste it at the cursor.
    // Keystroke injection is a future feature.
    let _ = app.clipboard().write_text(text.clone());

    // Step 5: notify the rest of the app.
    let result = TranscribeResult {
        id,
        text,
        kind: mode,
        language,
        word_count,
        used_anthropic,
    };
    let _ = app.emit("new-transcription", &result);

    Ok(result)
}

// --- Reads -------------------------------------------------------------------

#[tauri::command]
pub async fn get_history(
    limit: Option<u32>,
    state: State<'_, AppState>,
) -> Result<Vec<Transcription>, Error> {
    let db = state.db.lock().await;
    db.get_history(limit.unwrap_or(100))
}

#[tauri::command]
pub async fn get_stats(state: State<'_, AppState>) -> Result<Stats, Error> {
    let db = state.db.lock().await;
    db.get_stats()
}

#[tauri::command]
pub async fn delete_transcription(
    id: i64,
    state: State<'_, AppState>,
) -> Result<(), Error> {
    let db = state.db.lock().await;
    db.delete_transcription(id)
}
