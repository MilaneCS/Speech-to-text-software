// Shared application state, managed by Tauri and injected into commands.

use crate::anthropic::AnthropicClient;
use crate::db::Db;
use crate::groq::GroqClient;
use tokio::sync::Mutex;

pub struct AppState {
    pub db: Mutex<Db>,
    pub groq: GroqClient,
    pub anthropic: AnthropicClient,
}
