// SQLite-backed storage for API keys and transcription history.
//
// The database lives at <app data dir>/voice.db on disk. In tests we use
// in-memory connections for speed and isolation.

use crate::error::Error;
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transcription {
    pub id: i64,
    pub kind: String,
    pub language: Option<String>,
    pub text: String,
    pub duration_seconds: f64,
    pub word_count: i64,
    pub used_anthropic: bool,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stats {
    pub minutes_month: f64,
    pub words_week: i64,
    pub code_count_month: i64,
    pub words_total: i64,
    pub code_count_total: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyStatus {
    pub groq_set: bool,
    pub anthropic_set: bool,
    pub groq_mask: String,
    pub anthropic_mask: String,
}

pub struct Db {
    conn: Connection,
}

impl Db {
    pub fn open<P: AsRef<Path>>(path: P) -> Result<Self, Error> {
        let conn = Connection::open(path)?;
        let db = Db { conn };
        db.migrate()?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, Error> {
        let conn = Connection::open_in_memory()?;
        let db = Db { conn };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> Result<(), Error> {
        self.conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS api_keys (
                provider    TEXT PRIMARY KEY,
                key         TEXT NOT NULL,
                updated_at  INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transcriptions (
                id                INTEGER PRIMARY KEY AUTOINCREMENT,
                kind              TEXT NOT NULL CHECK (kind IN ('prose', 'code')),
                language          TEXT,
                text              TEXT NOT NULL,
                duration_seconds  REAL NOT NULL,
                word_count        INTEGER NOT NULL,
                used_anthropic    INTEGER NOT NULL DEFAULT 0,
                created_at        INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_transcriptions_created
                ON transcriptions(created_at DESC);
            "#,
        )?;
        Ok(())
    }

    // --- API keys ----------------------------------------------------------

    pub fn set_api_key(&self, provider: &str, key: &str) -> Result<(), Error> {
        let key = key.trim();
        if key.is_empty() {
            return Err(Error::InvalidInput("empty key".into()));
        }
        if !matches!(provider, "groq" | "anthropic") {
            return Err(Error::InvalidInput(format!("unknown provider: {provider}")));
        }
        self.conn.execute(
            "INSERT OR REPLACE INTO api_keys (provider, key, updated_at) VALUES (?1, ?2, ?3)",
            params![provider, key, now_ms()],
        )?;
        Ok(())
    }

    pub fn get_api_key(&self, provider: &str) -> Result<Option<String>, Error> {
        let mut stmt = self
            .conn
            .prepare("SELECT key FROM api_keys WHERE provider = ?1")?;
        let mut rows = stmt.query(params![provider])?;
        if let Some(row) = rows.next()? {
            Ok(Some(row.get::<_, String>(0)?))
        } else {
            Ok(None)
        }
    }

    pub fn delete_api_key(&self, provider: &str) -> Result<(), Error> {
        self.conn
            .execute("DELETE FROM api_keys WHERE provider = ?1", params![provider])?;
        Ok(())
    }

    pub fn get_key_status(&self) -> Result<KeyStatus, Error> {
        let groq = self.get_api_key("groq")?;
        let anth = self.get_api_key("anthropic")?;
        Ok(KeyStatus {
            groq_set: groq.is_some(),
            anthropic_set: anth.is_some(),
            groq_mask: mask(groq.as_deref()),
            anthropic_mask: mask(anth.as_deref()),
        })
    }

    // --- Transcriptions ----------------------------------------------------

    pub fn insert_transcription(
        &self,
        kind: &str,
        language: Option<&str>,
        text: &str,
        duration_seconds: f64,
        word_count: i64,
        used_anthropic: bool,
    ) -> Result<i64, Error> {
        if !matches!(kind, "prose" | "code") {
            return Err(Error::InvalidInput(format!("unknown kind: {kind}")));
        }
        self.conn.execute(
            "INSERT INTO transcriptions
                (kind, language, text, duration_seconds, word_count, used_anthropic, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![kind, language, text, duration_seconds, word_count, used_anthropic as i64, now_ms()],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn get_history(&self, limit: u32) -> Result<Vec<Transcription>, Error> {
        let mut stmt = self.conn.prepare(
            "SELECT id, kind, language, text, duration_seconds, word_count, used_anthropic, created_at
             FROM transcriptions
             ORDER BY created_at DESC
             LIMIT ?1",
        )?;
        let rows = stmt.query_map(params![limit], |row| {
            Ok(Transcription {
                id: row.get(0)?,
                kind: row.get(1)?,
                language: row.get(2)?,
                text: row.get(3)?,
                duration_seconds: row.get(4)?,
                word_count: row.get(5)?,
                used_anthropic: row.get::<_, i64>(6)? != 0,
                created_at: row.get(7)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn delete_transcription(&self, id: i64) -> Result<(), Error> {
        self.conn
            .execute("DELETE FROM transcriptions WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn get_stats(&self) -> Result<Stats, Error> {
        let minutes_month: f64 = self.conn.query_row(
            "SELECT COALESCE(SUM(duration_seconds), 0) / 60.0
             FROM transcriptions
             WHERE created_at > strftime('%s', 'now', 'start of month') * 1000",
            [],
            |row| row.get(0),
        )?;
        let words_week: i64 = self.conn.query_row(
            "SELECT COALESCE(SUM(word_count), 0)
             FROM transcriptions
             WHERE created_at > strftime('%s', 'now', '-7 days') * 1000",
            [],
            |row| row.get(0),
        )?;
        let code_count_month: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM transcriptions
             WHERE used_anthropic = 1
               AND created_at > strftime('%s', 'now', 'start of month') * 1000",
            [],
            |row| row.get(0),
        )?;
        let words_total: i64 = self.conn.query_row(
            "SELECT COALESCE(SUM(word_count), 0) FROM transcriptions",
            [],
            |row| row.get(0),
        )?;
        let code_count_total: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM transcriptions WHERE used_anthropic = 1",
            [],
            |row| row.get(0),
        )?;
        Ok(Stats {
            minutes_month,
            words_week,
            code_count_month,
            words_total,
            code_count_total,
        })
    }
}

fn mask(key: Option<&str>) -> String {
    match key {
        None => String::new(),
        Some(k) if k.len() <= 4 => "****".into(),
        Some(k) => format!("{}{}", "\u{2022}\u{2022}\u{2022}\u{2022}", &k[k.len() - 4..]),
    }
}

fn now_ms() -> i64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

// =============================================================================
// Tests
// =============================================================================

#[cfg(test)]
mod tests {
    use super::*;

    fn fresh_db() -> Db {
        Db::open_in_memory().expect("failed to open in-memory db")
    }

    #[test]
    fn migrate_is_idempotent() {
        let db = fresh_db();
        db.migrate().unwrap();
        db.migrate().unwrap();
    }

    #[test]
    fn set_and_get_key_roundtrip() {
        let db = fresh_db();
        db.set_api_key("groq", "sk-test-12345abc").unwrap();
        assert_eq!(
            db.get_api_key("groq").unwrap(),
            Some("sk-test-12345abc".into())
        );
    }

    #[test]
    fn set_key_trims_whitespace() {
        let db = fresh_db();
        db.set_api_key("groq", "  sk-key  ").unwrap();
        assert_eq!(db.get_api_key("groq").unwrap(), Some("sk-key".into()));
    }

    #[test]
    fn empty_key_rejected() {
        let db = fresh_db();
        assert!(db.set_api_key("groq", "   ").is_err());
        assert!(db.set_api_key("groq", "").is_err());
    }

    #[test]
    fn unknown_provider_rejected() {
        let db = fresh_db();
        assert!(db.set_api_key("openai", "sk-key").is_err());
    }

    #[test]
    fn set_overwrites_previous() {
        let db = fresh_db();
        db.set_api_key("groq", "old-key").unwrap();
        db.set_api_key("groq", "new-key").unwrap();
        assert_eq!(db.get_api_key("groq").unwrap(), Some("new-key".into()));
    }

    #[test]
    fn key_status_returns_masked_keys_only() {
        let db = fresh_db();
        db.set_api_key("groq", "sk-test-12345abc").unwrap();
        let status = db.get_key_status().unwrap();
        assert!(status.groq_set);
        assert!(!status.anthropic_set);
        assert!(status.groq_mask.ends_with("5abc"));
        assert!(!status.groq_mask.contains("sk-test"));
        assert_eq!(status.anthropic_mask, "");
    }

    #[test]
    fn delete_key_works() {
        let db = fresh_db();
        db.set_api_key("groq", "sk-key").unwrap();
        db.delete_api_key("groq").unwrap();
        assert_eq!(db.get_api_key("groq").unwrap(), None);
    }

    #[test]
    fn insert_and_get_history() {
        let db = fresh_db();
        let id1 = db
            .insert_transcription("prose", None, "hello world", 1.5, 2, false)
            .unwrap();
        std::thread::sleep(std::time::Duration::from_millis(2));
        let id2 = db
            .insert_transcription("code", Some("ts"), "let x = 1", 3.0, 3, true)
            .unwrap();
        assert!(id2 > id1);

        let history = db.get_history(10).unwrap();
        assert_eq!(history.len(), 2);
        // Most recent first
        assert_eq!(history[0].id, id2);
        assert_eq!(history[0].kind, "code");
        assert!(history[0].used_anthropic);
        assert_eq!(history[0].language, Some("ts".into()));
        assert_eq!(history[1].kind, "prose");
    }

    #[test]
    fn insert_rejects_unknown_kind() {
        let db = fresh_db();
        assert!(db
            .insert_transcription("not-a-kind", None, "x", 1.0, 1, false)
            .is_err());
    }

    #[test]
    fn stats_aggregate_correctly() {
        let db = fresh_db();
        db.insert_transcription("prose", None, "one two three", 60.0, 3, false)
            .unwrap();
        db.insert_transcription("prose", None, "four five", 60.0, 2, false)
            .unwrap();
        db.insert_transcription("code", Some("ts"), "let x", 30.0, 1, true)
            .unwrap();
        let stats = db.get_stats().unwrap();
        assert_eq!(stats.words_total, 6);
        assert_eq!(stats.code_count_total, 1);
        // 60 + 60 + 30 seconds = 2.5 minutes
        assert!((stats.minutes_month - 2.5).abs() < 0.001);
    }

    #[test]
    fn delete_transcription_removes_row() {
        let db = fresh_db();
        let id = db
            .insert_transcription("prose", None, "hi", 1.0, 1, false)
            .unwrap();
        db.delete_transcription(id).unwrap();
        assert_eq!(db.get_history(10).unwrap().len(), 0);
    }

    #[test]
    fn mask_handles_short_and_missing_keys() {
        assert_eq!(mask(None), "");
        assert_eq!(mask(Some("abc")), "****");
        assert_eq!(mask(Some("abcd")), "****");
        assert!(mask(Some("abcde")).ends_with("bcde"));
        assert!(!mask(Some("sk-secret-abcd")).contains("sk-secret"));
    }
}
