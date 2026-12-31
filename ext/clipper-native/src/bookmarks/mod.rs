//! The bookmarks: URLs in clipboard text become bookmark rows. `extract` pulls
//! the URLs out of text and fetches their metadata; `repo` holds the rows.

mod extract;
mod repo;

pub use repo::{BookmarkItem, set_history_limit};

use nsh_core::prelude::*;

use crate::error::{AppError, guard};

/// The bookmarks module: the extraction trigger and the rows' reads and
/// deletes, as a TSX-facing module.
#[module]
pub struct Bookmarks;

#[module]
impl Bookmarks {
    /// Extracts the URLs from clipboard text and saves them as bookmarks,
    /// best-effort (fetch failures are logged, not thrown). The TSX side
    /// calls it when the watcher reports a changed text.
    pub async fn extract(text: String) {
        extract::extract_and_save(text).await;
    }

    /// Refreshes a bookmark's metadata and returns it.
    pub async fn update_entry(id: String) -> Result<BookmarkItem, AppError> {
        guard(extract::update_entry(id).await)
    }

    /// Deletes one bookmark (and its tag links).
    pub fn delete_one(id: String) -> Result<(), AppError> {
        guard(repo::delete(&id))
    }

    /// Deletes every bookmark (and their tag links).
    pub fn delete_all() -> Result<(), AppError> {
        guard(repo::delete_all_bookmarks())
    }

    /// Every bookmark, newest first.
    pub fn read_entries() -> Result<Vec<BookmarkItem>, AppError> {
        guard(repo::read())
    }
}
