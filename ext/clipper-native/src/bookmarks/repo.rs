//! The bookmark rows: the history limit, the SQL and the change announcements.

use std::sync::atomic::{AtomicU32, Ordering};

use jiff::Timestamp;
use nsh_core::prelude::*;
use rusqlite::params;

use crate::error::AppError;
use crate::{db, events};

/// The bookmark history limit (the settings page edits it).
static BOOKMARK_HISTORY_LIMIT: AtomicU32 = AtomicU32::new(1000);

pub fn set_history_limit(history_limit: u32) {
    BOOKMARK_HISTORY_LIMIT.store(history_limit, Ordering::Relaxed);
    log::info!("Bookmarks manager updated history limit: {}", history_limit);
}

/// One bookmark row; `image` is the favicon's bytes.
#[derive(JsObject, Clone)]
pub struct BookmarkItem {
    pub id: String,
    pub url: String,
    pub text: String,
    pub image: Vec<u8>,
    pub timestamp: String,
}

fn notify_bookmarks_updated() {
    events::emit_bookmarks_updated();
}

// The deletes also clean up the tag items: announce that too, or the UI's
// assignment list keeps the removed entries until an unrelated tag change.
fn notify_tag_items_updated() {
    events::emit_tag_items_updated();
}

/// Inserts or refreshes the bookmark, trims the history to the limit and
/// cleans up the tag items of trimmed ones — one transaction.
pub fn create(bookmark: &BookmarkItem) -> Result<(), AppError> {
    let history_limit = BOOKMARK_HISTORY_LIMIT.load(Ordering::Relaxed);
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute(
            "INSERT INTO bookmarks (id, url, text, image, timestamp) \
             VALUES (?, ?, ?, ?, ?) \
             ON CONFLICT(id) DO UPDATE SET \
             text=excluded.text, image=excluded.image, timestamp=excluded.timestamp",
            params![
                bookmark.id,
                bookmark.url,
                bookmark.text,
                bookmark.image,
                Timestamp::now().to_string()
            ],
        )?;

        // Enforce history limit by deleting oldest entries exceeding the limit.
        transaction.execute(
            "DELETE FROM bookmarks WHERE id NOT IN ( \
                SELECT id FROM bookmarks ORDER BY timestamp DESC LIMIT ? \
             )",
            params![history_limit],
        )?;

        // Clean up tag items for deleted bookmarks.
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = 'bookmark' \
             AND item_id NOT IN (SELECT id FROM bookmarks)",
            [],
        )?;

        transaction.commit()?;
        Ok(())
    })
}

pub fn get(id: &str) -> Result<BookmarkItem, AppError> {
    log::info!("Getting bookmark: {}", id);
    db::with_db(|conn| {
        conn.query_row("SELECT * FROM bookmarks WHERE id = ?", params![id], |row| {
            Ok(BookmarkItem {
                id: row.get("id")?,
                url: row.get("url")?,
                text: row.get("text")?,
                image: row.get("image")?,
                timestamp: row.get("timestamp")?,
            })
        })
        .map_err(Into::into)
    })
}

pub fn update(bookmark: &BookmarkItem) -> Result<(), AppError> {
    log::info!("Updating bookmark: {}", bookmark.url);
    db::with_db(|conn| {
        conn.execute(
            "UPDATE bookmarks SET url = ?, text = ?, image = ?, timestamp = ? WHERE id = ?",
            params![
                bookmark.url,
                bookmark.text,
                bookmark.image,
                bookmark.timestamp,
                bookmark.id
            ],
        )?;
        Ok(())
    })?;
    notify_bookmarks_updated();
    Ok(())
}

pub fn delete(id: &str) -> Result<(), AppError> {
    log::info!("Deleting bookmark: {}", id);
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM bookmarks WHERE id = ?", params![id])?;
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = 'bookmark' AND item_id = ?",
            params![id],
        )?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_bookmarks_updated();
    notify_tag_items_updated();
    Ok(())
}

pub fn delete_all_bookmarks() -> Result<(), AppError> {
    log::info!("Deleting all bookmarks");
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM bookmarks", [])?;
        transaction.execute("DELETE FROM tag_items WHERE item_kind = 'bookmark'", [])?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_bookmarks_updated();
    notify_tag_items_updated();
    Ok(())
}

pub fn read() -> Result<Vec<BookmarkItem>, AppError> {
    log::info!("Reading bookmarks");
    let bookmarks = db::with_db(|conn| {
        let mut statement = conn.prepare("SELECT * FROM bookmarks ORDER BY timestamp DESC")?;
        let rows = statement.query_map([], |row| {
            Ok(BookmarkItem {
                id: row.get("id")?,
                url: row.get("url")?,
                text: row.get("text")?,
                image: row.get("image")?,
                timestamp: row.get("timestamp")?,
            })
        })?;

        let mut bookmarks = Vec::new();
        for bookmark in rows {
            bookmarks.push(bookmark?);
        }
        Ok(bookmarks)
    })?;
    Ok(bookmarks)
}
