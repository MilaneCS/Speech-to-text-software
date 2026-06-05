// Shared error type. Implements Serialize so Tauri commands can return Result<T, Error>
// to the frontend. The string-form never contains API keys or response bodies that
// could leak secrets.

use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("database error: {0}")]
    Db(String),

    #[error("network error: {0}")]
    Http(String),

    #[error("authentication failed: {0}")]
    AuthFailed(String),

    #[error("no API key configured for {0}")]
    MissingKey(String),

    #[error("invalid input: {0}")]
    InvalidInput(String),

    #[error("internal error: {0}")]
    Internal(String),
}

impl Serialize for Error {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&self.to_string())
    }
}

impl From<rusqlite::Error> for Error {
    fn from(e: rusqlite::Error) -> Self { Error::Db(e.to_string()) }
}

impl From<reqwest::Error> for Error {
    fn from(e: reqwest::Error) -> Self { Error::Http(e.to_string()) }
}

impl From<std::io::Error> for Error {
    fn from(e: std::io::Error) -> Self { Error::Internal(e.to_string()) }
}
