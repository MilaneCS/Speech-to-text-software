// Groq Whisper Large v3 speech-to-text client.
//
// Endpoint: https://api.groq.com/openai/v1/audio/transcriptions
// Auth:     Bearer <api key>
// Body:     multipart/form-data with `file`, `model`, `response_format`

use crate::error::Error;
use reqwest::multipart::{Form, Part};
use serde::Deserialize;

const DEFAULT_BASE_URL: &str = "https://api.groq.com";
const MODEL: &str = "whisper-large-v3";

pub struct GroqClient {
    client: reqwest::Client,
    base_url: String,
}

#[derive(Debug, Deserialize)]
struct TranscriptionResponse {
    text: String,
}

impl GroqClient {
    pub fn new() -> Self {
        Self {
            client: reqwest::Client::new(),
            base_url: DEFAULT_BASE_URL.into(),
        }
    }

    #[cfg(test)]
    pub fn with_base(base: String) -> Self {
        Self {
            client: reqwest::Client::new(),
            base_url: base,
        }
    }

    pub async fn transcribe(&self, api_key: &str, audio: Vec<u8>) -> Result<String, Error> {
        let part = Part::bytes(audio)
            .file_name("audio.webm")
            .mime_str("audio/webm")
            .map_err(|e| Error::Http(format!("invalid mime: {e}")))?;

        let form = Form::new()
            .part("file", part)
            .text("model", MODEL)
            .text("response_format", "json");

        let url = format!("{}/openai/v1/audio/transcriptions", self.base_url);
        let response = self
            .client
            .post(&url)
            .bearer_auth(api_key)
            .multipart(form)
            .send()
            .await?;

        let status = response.status();
        if !status.is_success() {
            // Deliberately do NOT echo the response body -- it can contain
            // request context that may include partial keys or sensitive data.
            return Err(match status {
                reqwest::StatusCode::UNAUTHORIZED => {
                    Error::AuthFailed("Groq rejected the API key".into())
                }
                _ => Error::Http(format!("Groq returned HTTP {status}")),
            });
        }

        let body: TranscriptionResponse = response
            .json()
            .await
            .map_err(|e| Error::Http(format!("Groq response parse error: {e}")))?;
        Ok(body.text)
    }
}

impl Default for GroqClient {
    fn default() -> Self {
        Self::new()
    }
}

// =============================================================================
// Tests
// =============================================================================

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn happy_path_returns_transcript() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/openai/v1/audio/transcriptions")
            .with_status(200)
            .with_header("content-type", "application/json")
            .with_body(r#"{"text":"hello world"}"#)
            .create_async()
            .await;

        let client = GroqClient::with_base(server.url());
        let result = client.transcribe("sk-test", vec![0u8; 100]).await.unwrap();
        assert_eq!(result, "hello world");
    }

    #[tokio::test]
    async fn unauthorized_surfaces_auth_error_without_leaking_body() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/openai/v1/audio/transcriptions")
            .with_status(401)
            .with_body(r#"{"error":"key sk-leak-token was rejected"}"#)
            .create_async()
            .await;

        let client = GroqClient::with_base(server.url());
        let err = client
            .transcribe("sk-test", vec![0u8; 10])
            .await
            .unwrap_err();
        match err {
            Error::AuthFailed(msg) => {
                // The response body must not be echoed.
                assert!(!msg.contains("sk-leak"), "leaked key into error: {msg}");
            }
            other => panic!("expected AuthFailed, got {other:?}"),
        }
    }

    #[tokio::test]
    async fn malformed_json_surfaces_parse_error() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/openai/v1/audio/transcriptions")
            .with_status(200)
            .with_body("not json")
            .create_async()
            .await;

        let client = GroqClient::with_base(server.url());
        assert!(client.transcribe("sk-test", vec![0u8; 10]).await.is_err());
    }

    #[tokio::test]
    async fn server_error_does_not_leak_body() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/openai/v1/audio/transcriptions")
            .with_status(500)
            .with_body("INTERNAL: secret-context-info")
            .create_async()
            .await;

        let client = GroqClient::with_base(server.url());
        let err = client
            .transcribe("sk-test", vec![0u8; 10])
            .await
            .unwrap_err();
        let msg = err.to_string();
        assert!(!msg.contains("secret-context-info"));
    }
}
