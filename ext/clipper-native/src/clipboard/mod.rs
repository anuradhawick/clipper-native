//! The clipboard history: `watcher` captures the system clipboard's changes,
//! `repo` persists them; this file is the module's face — the TSX-facing
//! surface and the row shapes both halves share.

mod repo;
mod watcher;

pub use watcher::{
    set_filters, set_history_limit, set_last_text_from_notes, start_watcher,
    write_clipboard_text,
};

use nsh_core::prelude::*;
use serde::Serialize;

use crate::error::{AppError, guard};
use crate::events;

/// The entry's kind, as stored (`"text"`/`"image"`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ClipboardEventKind {
    Text,
    Image,
}

impl ClipboardEventKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            ClipboardEventKind::Text => "text",
            ClipboardEventKind::Image => "image",
        }
    }

    pub fn from_str(value: &str) -> Result<Self, AppError> {
        match value {
            "text" => Ok(ClipboardEventKind::Text),
            "image" => Ok(ClipboardEventKind::Image),
            _ => Err(crate::error::AppError::DbError(format!(
                "Unexpected clipboard event kind in database: {}",
                value
            ))),
        }
    }
}

/// One clipboard history row.
#[derive(Clone)]
pub struct ClipboardEvent {
    pub id: String,
    pub entry: Vec<u8>,
    pub kind: ClipboardEventKind,
    pub timestamp: String,
}

impl ClipboardEvent {
    pub fn json(&self) -> ClipboardEventJson {
        let entry = match self.kind {
            ClipboardEventKind::Text => EntryJson::Text(self.entry.clone()),
            ClipboardEventKind::Image => {
                use base64::Engine;
                EntryJson::Image(base64::engine::general_purpose::STANDARD.encode(&self.entry))
            }
        };
        ClipboardEventJson {
            id: self.id.clone(),
            entry,
            kind: match self.kind {
                ClipboardEventKind::Text => "Text",
                ClipboardEventKind::Image => "Image",
            },
            timestamp: self.timestamp.clone(),
        }
    }
}

/// The event payload: text entries carry their bytes as a JSON number array,
/// image entries their PNG as base64.
#[derive(Serialize)]
pub struct ClipboardEventJson {
    id: String,
    entry: EntryJson,
    kind: &'static str,
    timestamp: String,
}

#[derive(Serialize)]
#[serde(untagged)]
enum EntryJson {
    Text(Vec<u8>),
    Image(String),
}

/// The clipboard module: the watcher's controls and the history's reads and
/// deletes, as a TSX-facing module (Rust's snake_case names are the TSX
/// side's camelCase ones).
#[module]
pub struct Clipboard;

#[module]
impl Clipboard {
    /// Starts the clipboard watcher (idempotent; the app calls it at startup).
    pub fn start_watcher() -> Result<(), AppError> {
        guard(watcher::start_watcher())
    }

    /// One watcher poll: captures any clipboard change, persists and announces
    /// it. Returns the changed text ("" when none) — the TSX side triggers
    /// the bookmark extraction off it. The app drives this from a 500 ms
    /// `setInterval` (a sync module fn runs with no reactive runtime entered,
    /// so the poll loop lives on the JS side).
    pub fn poll_once() -> String {
        watcher::poll_once()
    }

    /// Pauses the watcher; the UI keeps its controls in sync from the
    /// `clipboard_status_changed` event.
    pub fn pause_watcher() -> Result<(), AppError> {
        guard((|| {
            watcher::pause();
            events::emit(events::names::CLIPBOARD_STATUS_CHANGED, "false");
            Ok(())
        })())
    }

    /// Resumes the watcher, re-seeding its change detection from the current
    /// clipboard so the entry already there is not re-captured.
    pub fn resume_watcher() -> Result<(), AppError> {
        guard((|| {
            watcher::reseed()?;
            watcher::resume();
            events::emit(events::names::CLIPBOARD_STATUS_CHANGED, "true");
            Ok(())
        })())
    }

    /// Whether the watcher is running.
    pub fn read_status() -> Result<bool, AppError> {
        guard(Ok(watcher::read_status()))
    }

    /// The newest `count` clipboard entries, newest first, as a JSON array
    /// of `{id, entry, kind, timestamp}` (`entry` is a number array for
    /// text, a base64 string for images).
    pub fn read_entries(count: u32) -> Result<String, AppError> {
        guard(repo::read_entries(count))
    }

    /// Deletes one entry (and its tag links), announcing the change.
    pub fn delete_one(id: String) -> Result<(), AppError> {
        guard(repo::delete_one(id))
    }

    /// Deletes every entry (and their tag links), announcing the change.
    pub fn delete_all() -> Result<(), AppError> {
        guard(repo::delete_all())
    }

    /// Copies an entry to the system clipboard (and syncs the watcher, so it
    /// does not re-capture it).
    pub fn add_entry(id: String) -> Result<(), AppError> {
        guard(watcher::add_entry(id))
    }

    /// Writes an image entry to a temp file and returns its path ("" for
    /// text entries, which do nothing); the TSX side opens the path with
    /// `openPath` — the ambient `open_path` needs the reactive runtime a
    /// module call does not enter.
    pub fn open_entry(id: String) -> Result<String, AppError> {
        guard(repo::open_entry(id))
    }
}