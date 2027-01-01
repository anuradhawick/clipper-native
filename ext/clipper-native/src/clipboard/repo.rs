//! The clipboard history's SQL: the entry rows, the history trimming and the
//! tag-item cleanup, one transaction per write.

use std::env::temp_dir;
use std::io::Write;

use nsh_core::{cache_dir, data_dir};
use rusqlite::params;

use super::{ClipboardEvent, ClipboardEventKind};
use crate::error::AppError;
use crate::{db, events};

/// One entry's bytes and kind, by id.
pub fn fetch_entry(id: &str) -> Result<(Vec<u8>, ClipboardEventKind), AppError> {
    let (entry_bytes, kind) = db::with_db(|conn| {
        conn.query_row(
            "SELECT entry, kind FROM clipboard WHERE id = ?",
            params![id],
            |row| {
                let entry: Vec<u8> = row.get("entry")?;
                let kind: String = row.get("kind")?;
                Ok((entry, kind))
            },
        )
        .map_err(Into::into)
    })?;
    Ok((entry_bytes, ClipboardEventKind::from_str(&kind)?))
}

/// Inserts the entry, trims the history to the limit and cleans up the tag
/// items of trimmed entries — one transaction.
pub fn save(entry: ClipboardEvent, history_limit: u32) -> Result<(), AppError> {
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute(
            "INSERT INTO clipboard (id, entry, kind, timestamp) VALUES (?, ?, ?, ?)",
            params![entry.id, entry.entry, entry.kind.as_str(), entry.timestamp],
        )?;

        // Enforce history limit by deleting oldest entries exceeding the limit.
        transaction.execute(
            "DELETE FROM clipboard WHERE id in \
             (SELECT id FROM clipboard ORDER BY timestamp DESC LIMIT -1 OFFSET ?)",
            params![history_limit],
        )?;

        // Clean up tag items for deleted clipboard entries.
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = 'clipboard' \
             AND item_id NOT IN (SELECT id FROM clipboard)",
            [],
        )?;

        transaction.commit()?;
        Ok(())
    })
}

fn notify_clipboard_updated() {
    events::emit_clipboard_updated();
}

// The deletes also clean up the tag items: announce that too, or the UI's
// assignment list keeps the removed entries until an unrelated tag change.
fn notify_tag_items_updated() {
    events::emit_tag_items_updated();
}

/// Reads the newest `count` entries, newest first.
pub fn read_entries(count: u32) -> Result<Vec<ClipboardEvent>, AppError> {
    let events = db::with_db(|conn| {
        let mut statement =
            conn.prepare("SELECT * FROM clipboard ORDER BY timestamp DESC LIMIT ?")?;
        let rows = statement.query_map(params![count], |row| {
            let id: String = row.get("id")?;
            let entry: Vec<u8> = row.get("entry")?;
            let kind: String = row.get("kind")?;
            let timestamp: String = row.get("timestamp")?;
            Ok((id, entry, kind, timestamp))
        })?;

        let mut events = Vec::new();
        for row in rows {
            let (id, entry, kind, timestamp) = row?;
            let kind = ClipboardEventKind::from_str(&kind)?;
            events.push(ClipboardEvent {
                id,
                entry,
                kind,
                timestamp,
            });
        }
        log::info!("Read clipboard entries: {}", events.len());
        Ok(events)
    })?;
    Ok(events)
}

pub fn delete_one(id: String) -> Result<(), AppError> {
    log::info!("Deleted clipboard entry: {}", id);
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM clipboard WHERE id = ?", params![id])?;
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = 'clipboard' AND item_id = ?",
            params![id],
        )?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_clipboard_updated();
    notify_tag_items_updated();
    Ok(())
}

pub fn delete_all() -> Result<(), AppError> {
    log::info!("Deleted all clipboard entries");
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM clipboard", [])?;
        transaction.execute("DELETE FROM tag_items WHERE item_kind = 'clipboard'", [])?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_clipboard_updated();
    notify_tag_items_updated();
    Ok(())
}

/// Writes an image entry to a file under a root the manifest's `fs.read`
/// grants — the app's cache dir, in an `open` subdirectory of its own (the
/// engine's disk cache shares the cache root) — and returns its path for the
/// TSX side to open with `openPath`. The system temp dir is no granted root:
/// the host denies opening what sits outside one. Text entries return "".
pub fn open_entry(id: String) -> Result<String, AppError> {
    let (entry_bytes, kind) = fetch_entry(&id)?;
    if kind == ClipboardEventKind::Image {
        // The cache dir is the granted home for regenerated files; the data
        // dir stands in when the engine keeps no cache, and the system temp
        // dir only as the last resort.
        let mut dir = cache_dir().or_else(data_dir).unwrap_or_else(temp_dir);
        dir.push("open");
        std::fs::create_dir_all(&dir)?;
        let temp_file_path = dir.join(format!("{id}.png"));
        // The newest opened image is the only one kept: a viewer holding an
        // unlinked file keeps its loaded copy, and reopening the entry
        // rewrites its file.
        for old in std::fs::read_dir(&dir)? {
            let old = old?;
            if old.path() != temp_file_path {
                std::fs::remove_file(old.path())?;
            }
        }
        let mut temp_file = std::fs::File::create(&temp_file_path)?;
        temp_file.write_all(&entry_bytes)?;
        temp_file.flush()?;
        log::info!("Image opened successfully");
        return Ok(temp_file_path.to_string_lossy().into_owned());
    }
    Ok(String::new())
}
