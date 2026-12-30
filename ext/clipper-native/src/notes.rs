//! The notes: plain text rows; every mutation announces `notes_updated` so
//! the list refetches.

use nsh_core::prelude::*;
use jiff::Timestamp;
use rusqlite::params;
use serde::Serialize;

use crate::error::{AppError, guard};
use crate::{db, events};

/// One note; its JSON keeps the snake_case `created_time`/`updated_time`
/// keys.
#[derive(Serialize)]
struct NoteItem {
    id: String,
    entry: String,
    created_time: String,
    updated_time: String,
}

fn notify_notes_updated() {
    events::emit(events::names::NOTES_UPDATED, "");
}

fn create(id: String, entry: String) -> Result<(), AppError> {
    log::info!("Creating note: {}", id);
    db::with_db(|conn| {
        conn.execute(
            "INSERT INTO notes (id, entry, created_time, updated_time) VALUES (?, ?, ?, ?)",
            params![id, entry, Timestamp::now().to_string(), String::new()],
        )?;
        Ok(())
    })?;
    notify_notes_updated();
    Ok(())
}

fn update(id: String, entry: String) -> Result<(), AppError> {
    log::info!("Updating note: {}", id);
    db::with_db(|conn| {
        conn.execute(
            "UPDATE notes SET entry = ?, updated_time = ? WHERE id = ?",
            params![entry, Timestamp::now().to_string(), id],
        )?;
        Ok(())
    })?;
    notify_notes_updated();
    Ok(())
}

fn delete(id: String) -> Result<(), AppError> {
    log::info!("Deleting note: {}", id);
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM notes WHERE id = ?", params![id])?;
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = 'note' AND item_id = ?",
            params![id],
        )?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_notes_updated();
    Ok(())
}

fn delete_all_notes() -> Result<(), AppError> {
    log::info!("Deleting all notes");
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM notes", [])?;
        transaction.execute("DELETE FROM tag_items WHERE item_kind = 'note'", [])?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_notes_updated();
    Ok(())
}

fn read() -> Result<String, AppError> {
    log::info!("Reading notes");
    let json = db::with_db(|conn| {
        let mut statement = conn.prepare("SELECT * FROM notes ORDER BY created_time DESC")?;
        let rows = statement.query_map([], |row| {
            Ok(NoteItem {
                id: row.get("id")?,
                entry: row.get("entry")?,
                created_time: row.get("created_time")?,
                updated_time: row.get("updated_time")?,
            })
        })?;

        let mut notes = Vec::new();
        for note in rows {
            notes.push(note?);
        }
        Ok(serde_json::to_string(&notes)?)
    })?;
    Ok(json)
}

fn get(id: &str) -> Result<NoteItem, AppError> {
    log::info!("Getting note: {}", id);
    db::with_db(|conn| {
        conn.query_row(
            "SELECT * FROM notes WHERE id = ?",
            params![id],
            |row| {
                Ok(NoteItem {
                    id: row.get("id")?,
                    entry: row.get("entry")?,
                    created_time: row.get("created_time")?,
                    updated_time: row.get("updated_time")?,
                })
            },
        )
        .map_err(Into::into)
    })
}

fn get_json(id: &str) -> Result<String, AppError> {
    Ok(serde_json::to_string(&get(id)?)?)
}

/// Copies a note's text to the system clipboard, syncing the watcher so it
/// does not re-capture it. The write goes through arboard, not the ambient
/// `set_clipboard_text`: a module call runs with no reactive runtime entered,
/// and the ambient one needs it.
fn clipboard_add_entry(id: String) -> Result<(), AppError> {
    log::info!("Notes clipboard add entry: {}", id);
    let entry = get(&id)?;
    crate::clipboard::set_last_text_from_notes(entry.entry.clone());
    if let Err(error) = crate::clipboard::write_clipboard_text(&entry.entry) {
        log::warn!("Unable to copy the note to the clipboard: {}", error);
    }
    Ok(())
}

/// The notes module, as a TSX-facing module.
#[module]
pub struct Notes;

#[module]
impl Notes {
    /// Creates a note and returns it (`{id, entry, created_time,
    /// updated_time}` JSON).
    pub fn create_entry(id: String, entry: String) -> Result<String, AppError> {
        guard((|| {
            create(id.clone(), entry)?;
            get_json(&id)
        })())
    }

    /// Updates a note's text and returns it.
    pub fn update_entry(id: String, entry: String) -> Result<String, AppError> {
        guard((|| {
            update(id.clone(), entry)?;
            get_json(&id)
        })())
    }

    /// Deletes one note (and its tag links).
    pub fn delete_one(id: String) -> Result<(), AppError> {
        guard(delete(id))
    }

    /// Deletes every note (and their tag links).
    pub fn delete_all() -> Result<(), AppError> {
        guard(delete_all_notes())
    }

    /// Every note, newest first, as a JSON array.
    pub fn read_entries() -> Result<String, AppError> {
        guard(read())
    }

    /// Copies a note's text to the system clipboard.
    pub fn clipboard_add_entry(id: String) -> Result<(), AppError> {
        guard(clipboard_add_entry(id))
    }
}