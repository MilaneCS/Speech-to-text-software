// Anthropic Messages API client. Used only in code mode to convert a raw
// transcript into properly-formatted code.
//
// Endpoint: https://api.anthropic.com/v1/messages
// Auth:     x-api-key header, plus anthropic-version: 2023-06-01

use crate::error::Error;
use serde::{Deserialize, Serialize};

const DEFAULT_BASE_URL: &str = "https://api.anthropic.com";
const MODEL: &str = "claude-sonnet-4-6";
const ANTHROPIC_VERSION: &str = "2023-06-01";
const MAX_TOKENS: u32 = 1024;

const SYSTEM_PROMPT: &str = "You convert dictated descriptions into clean source code. \
Output only the code, no commentary or markdown fences. \
If the user does not specify a language, infer the most likely one from context. \
Preserve names exactly as dictated (camelCase, snake_case, etc.) when the speaker indicates them.";

pub struct AnthropicClient {
    client: reqwest::Client,
    base_url: String,
}

#[derive(Serialize)]
struct MessageRequest<'a> {
    model: &'a str,
    max_tokens: u32,
    system: &'a str,
    messages: Vec<MessageContent<'a>>,
}

#[derive(Serialize)]
struct MessageContent<'a> {
    role: &'a str,
    content: &'a str,
}

#[derive(Deserialize)]
struct MessageResponse {
    content: Vec<ContentBlock>,
}

#[derive(Deserialize)]
struct ContentBlock {
    #[serde(rename = "type")]
    block_type: String,
    text: Option<String>,
}

impl AnthropicClient {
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

    pub async fn generate_code(&self, api_key: &str, transcript: &str) -> Result<String, Error> {
        let req = MessageRequest {
            model: MODEL,
            max_tokens: MAX_TOKENS,
            system: SYSTEM_PROMPT,
            messages: vec![MessageContent {
                role: "user",
                content: transcript,
            }],
        };

        let url = format!("{}/v1/messages", self.base_url);
        let response = self
            .client
            .post(&url)
            .header("x-api-key", api_key)
            .header("anthropic-version", ANTHROPIC_VERSION)
            .json(&req)
            .send()
            .await?;

        let status = response.status();
        if !status.is_success() {
            return Err(match status {
                reqwest::StatusCode::UNAUTHORIZED => {
                    Error::AuthFailed("Anthropic rejected the API key".into())
                }
                _ => Error::Http(format!("Anthropic returned HTTP {status}")),
            });
        }

        let body: MessageResponse = response
            .json()
            .await
            .map_err(|e| Error::Http(format!("Anthropic response parse error: {e}")))?;

        let text = body
            .content
            .iter()
            .filter(|b| b.block_type == "text")
            .filter_map(|b| b.text.clone())
            .collect::<Vec<_>>()
            .join("\n");

        if text.is_empty() {
            return Err(Error::Http("Anthropic returned no text content".into()));
        }
        Ok(text)
    }
}

impl Default for AnthropicClient {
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
    async fn happy_path_extracts_text_content() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/v1/messages")
            .with_status(200)
            .with_header("content-type", "application/json")
            .with_body(r#"{"content":[{"type":"text","text":"function foo() {}"}]}"#)
            .create_async()
            .await;

        let client = AnthropicClient::with_base(server.url());
        let result = client
            .generate_code("sk-test", "make a function called foo")
            .await
            .unwrap();
        assert_eq!(result, "function foo() {}");
    }

    #[tokio::test]
    async fn multiple_text_blocks_concatenated() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/v1/messages")
            .with_status(200)
            .with_body(r#"{"content":[{"type":"text","text":"line one"},{"type":"text","text":"line two"}]}"#)
            .create_async()
            .await;

        let client = AnthropicClient::with_base(server.url());
        let result = client.generate_code("sk-test", "hi").await.unwrap();
        assert_eq!(result, "line one\nline two");
    }

    #[tokio::test]
    async fn unauthorized_surfaces_auth_error() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/v1/messages")
            .with_status(401)
            .with_body(r#"{"error":"key sk-leak-anth was rejected"}"#)
            .create_async()
            .await;

        let client = AnthropicClient::with_base(server.url());
        let err = client.generate_code("sk-test", "hi").await.unwrap_err();
        match err {
            Error::AuthFailed(msg) => {
                assert!(!msg.contains("sk-leak"), "leaked key into error: {msg}");
            }
            other => panic!("expected AuthFailed, got {other:?}"),
        }
    }

    #[tokio::test]
    async fn empty_content_returns_error() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/v1/messages")
            .with_status(200)
            .with_body(r#"{"content":[]}"#)
            .create_async()
            .await;

        let client = AnthropicClient::with_base(server.url());
        assert!(client.generate_code("sk-test", "hi").await.is_err());
    }

    #[tokio::test]
    async fn non_text_blocks_filtered_out() {
        let mut server = mockito::Server::new_async().await;
        let _m = server
            .mock("POST", "/v1/messages")
            .with_status(200)
            .with_body(r#"{"content":[{"type":"tool_use","text":null},{"type":"text","text":"real text"}]}"#)
            .create_async()
            .await;

        let client = AnthropicClient::with_base(server.url());
        let result = client.generate_code("sk-test", "hi").await.unwrap();
        assert_eq!(result, "real text");
    }
}
