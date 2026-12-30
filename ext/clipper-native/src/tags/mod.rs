//! The tags: labels for clipboard entries, bookmarks and notes through the
//! `tag_items` join table. `repo` holds the SQL; this file is the facade.

mod repo;

use nsh_core::prelude::*;

use crate::error::{AppError, guard};

/// The tags module: the tags' CRUD and the item assignments, as a TSX-facing
/// module. Mutations announce `tags_updated` (the tag list) and
/// `tag_items_updated` (the per-item queries).
#[module]
pub struct Tags;

#[module]
impl Tags {
    /// Creates a tag and returns it (`{id, tag, kind, timestamp}` JSON).
    pub fn create_entry(id: String, tag: String, kind: String) -> Result<String, AppError> {
        guard((|| {
            repo::create(id.clone(), tag, kind)?;
            repo::get_json(&id)
        })())
    }

    /// Updates a tag and returns it.
    pub fn update_entry(id: String, tag: String, kind: String) -> Result<String, AppError> {
        guard((|| {
            repo::update(id.clone(), tag, kind)?;
            repo::get_json(&id)
        })())
    }

    /// Deletes a tag (and its assignments).
    pub fn delete_one(id: String) -> Result<(), AppError> {
        guard(repo::delete(id))
    }

    /// Every tag, newest first, as a JSON array.
    pub fn read_entries() -> Result<String, AppError> {
        guard(repo::read())
    }

    /// Every tag assignment, newest first, as a JSON array.
    pub fn read_items() -> Result<String, AppError> {
        guard(repo::read_tagged_items())
    }

    /// Replaces an item's tag assignments; returns the item's tags (JSON
    /// array). `item_kind` is `clipboard`, `bookmark` or `note`.
    pub fn set_item_tags(
        item_kind: String,
        item_id: String,
        tag_ids: Vec<String>,
    ) -> Result<String, AppError> {
        guard(repo::set_item_tags(item_kind, item_id, tag_ids))
    }

    /// Assigns one tag to an item; returns the assignment (JSON).
    pub fn assign_item(
        tag_id: String,
        item_kind: String,
        item_id: String,
    ) -> Result<String, AppError> {
        guard(repo::assign_item_tag(tag_id, item_kind, item_id))
    }

    /// Removes one tag from an item.
    pub fn remove_item(tag_id: String, item_kind: String, item_id: String) -> Result<(), AppError> {
        guard(repo::remove_item_tag(tag_id, item_kind, item_id))
    }

    /// An item's tags, by name, as a JSON array.
    pub fn read_item_tags(item_kind: String, item_id: String) -> Result<String, AppError> {
        guard(repo::read_item_tags_json(&item_kind, &item_id))
    }
}
