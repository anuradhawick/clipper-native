//! The tags' SQL: the tag rows and the `tag_items` join table. Mutations
//! announce `tags_updated` (the tag list) and `tag_items_updated` (the
//! per-item queries).

use jiff::Timestamp;
use rusqlite::params;
use serde::Serialize;
use uuid::Uuid;

use crate::error::AppError;
use crate::{db, events};

/// One tag row; `kind` holds the color name.
#[derive(Serialize)]
struct TagItem {
    id: String,
    tag: String,
    kind: String,
    timestamp: String,
}

/// One tag assignment; its JSON keeps the snake_case keys.
#[derive(Serialize)]
struct TaggedItem {
    id: String,
    tag_id: String,
    item_kind: String,
    item_id: String,
    timestamp: String,
}

fn notify_tags_updated() {
    events::emit(events::names::TAGS_UPDATED, "");
}

fn notify_tag_items_updated() {
    events::emit(events::names::TAG_ITEMS_UPDATED, "");
}

fn validate_tagged_item_kind(kind: &str) -> Result<(), AppError> {
    match kind {
        "clipboard" | "bookmark" | "note" => Ok(()),
        _ => Err(AppError::validation(format!(
            "Unsupported tagged item kind: {}",
            kind
        ))),
    }
}

pub fn create(id: String, tag: String, kind: String) -> Result<(), AppError> {
    log::info!("Creating tag: {} {}", id, tag);
    db::with_db(|conn| {
        conn.execute(
            "INSERT INTO tags (id, tag, kind, timestamp) VALUES (?, ?, ?, ?)",
            params![id, tag, kind, Timestamp::now().to_string()],
        )?;
        Ok(())
    })?;
    notify_tags_updated();
    Ok(())
}

pub fn update(id: String, tag: String, kind: String) -> Result<(), AppError> {
    log::info!("Updating tag: {} {}", id, tag);
    db::with_db(|conn| {
        conn.execute(
            "UPDATE tags SET tag = ?, kind = ?, timestamp = ? WHERE id = ?",
            params![tag, kind, Timestamp::now().to_string(), id],
        )?;
        Ok(())
    })?;
    notify_tags_updated();
    Ok(())
}

pub fn delete(id: String) -> Result<(), AppError> {
    log::info!("Deleting tag: {}", id);
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute("DELETE FROM tag_items WHERE tag_id = ?", params![id])?;
        transaction.execute("DELETE FROM tags WHERE id = ?", params![id])?;
        transaction.commit()?;
        Ok(())
    })?;
    notify_tags_updated();
    notify_tag_items_updated();
    Ok(())
}

pub fn set_item_tags(
    item_kind: String,
    item_id: String,
    tag_ids: Vec<String>,
) -> Result<String, AppError> {
    validate_tagged_item_kind(&item_kind)?;
    log::info!(
        "Setting tags for tagged item: {} {} {:?}",
        item_kind,
        item_id,
        tag_ids
    );
    db::with_db(|conn| {
        let transaction = conn.transaction()?;
        transaction.execute(
            "DELETE FROM tag_items WHERE item_kind = ? AND item_id = ?",
            params![item_kind, item_id],
        )?;

        for tag_id in &tag_ids {
            transaction.execute(
                "INSERT INTO tag_items (id, tag_id, item_kind, item_id, timestamp) \
                 VALUES (?, ?, ?, ?, ?) \
                 ON CONFLICT(tag_id, item_kind, item_id) DO UPDATE SET \
                 timestamp=excluded.timestamp",
                params![
                    Uuid::new_v4().to_string(),
                    tag_id,
                    item_kind,
                    item_id,
                    Timestamp::now().to_string()
                ],
            )?;
        }

        transaction.commit()?;
        Ok(())
    })?;

    notify_tag_items_updated();
    read_item_tags_json(&item_kind, &item_id)
}

pub fn assign_item_tag(
    tag_id: String,
    item_kind: String,
    item_id: String,
) -> Result<String, AppError> {
    validate_tagged_item_kind(&item_kind)?;
    log::info!(
        "Assigning tag to item: {} {} {}",
        tag_id,
        item_kind,
        item_id
    );
    db::with_db(|conn| {
        conn.execute(
            "INSERT INTO tag_items (id, tag_id, item_kind, item_id, timestamp) \
             VALUES (?, ?, ?, ?, ?) \
             ON CONFLICT(tag_id, item_kind, item_id) DO UPDATE SET \
             timestamp=excluded.timestamp",
            params![
                Uuid::new_v4().to_string(),
                tag_id,
                item_kind,
                item_id,
                Timestamp::now().to_string()
            ],
        )?;
        Ok(())
    })?;

    notify_tag_items_updated();
    db::with_db(|conn| {
        conn.query_row(
            "SELECT * FROM tag_items WHERE tag_id = ? AND item_kind = ? AND item_id = ?",
            params![tag_id, item_kind, item_id],
            |row| {
                Ok(TaggedItem {
                    id: row.get("id")?,
                    tag_id: row.get("tag_id")?,
                    item_kind: row.get("item_kind")?,
                    item_id: row.get("item_id")?,
                    timestamp: row.get("timestamp")?,
                })
            },
        )
        .map_err(Into::into)
    })
    .map(|item| serde_json::to_string(&item).unwrap_or_default())
}

pub fn remove_item_tag(
    tag_id: String,
    item_kind: String,
    item_id: String,
) -> Result<(), AppError> {
    validate_tagged_item_kind(&item_kind)?;
    log::info!(
        "Removing tag from item: {} {} {}",
        tag_id,
        item_kind,
        item_id
    );
    db::with_db(|conn| {
        conn.execute(
            "DELETE FROM tag_items WHERE tag_id = ? AND item_kind = ? AND item_id = ?",
            params![tag_id, item_kind, item_id],
        )?;
        Ok(())
    })?;
    notify_tag_items_updated();
    Ok(())
}

fn read_item_tags(item_kind: &str, item_id: &str) -> Result<Vec<TagItem>, AppError> {
    log::info!("Reading item tags: {} {}", item_kind, item_id);
    db::with_db(|conn| {
        let mut statement = conn.prepare(
            "SELECT tags.* FROM tags \
             INNER JOIN tag_items ON tag_items.tag_id = tags.id \
             WHERE tag_items.item_kind = ? AND tag_items.item_id = ? \
             ORDER BY tags.tag ASC",
        )?;
        let rows = statement.query_map(params![item_kind, item_id], |row| {
            Ok(TagItem {
                id: row.get("id")?,
                tag: row.get("tag")?,
                kind: row.get("kind")?,
                timestamp: row.get("timestamp")?,
            })
        })?;

        let mut items = Vec::new();
        for item in rows {
            items.push(item?);
        }
        Ok(items)
    })
}

pub fn read_item_tags_json(item_kind: &str, item_id: &str) -> Result<String, AppError> {
    Ok(serde_json::to_string(&read_item_tags(item_kind, item_id)?)?)
}

pub fn read_tagged_items() -> Result<String, AppError> {
    log::info!("Reading tagged items");
    let json = db::with_db(|conn| {
        let mut statement = conn.prepare("SELECT * FROM tag_items ORDER BY timestamp DESC")?;
        let rows = statement.query_map([], |row| {
            Ok(TaggedItem {
                id: row.get("id")?,
                tag_id: row.get("tag_id")?,
                item_kind: row.get("item_kind")?,
                item_id: row.get("item_id")?,
                timestamp: row.get("timestamp")?,
            })
        })?;

        let mut items = Vec::new();
        for item in rows {
            items.push(item?);
        }
        Ok(serde_json::to_string(&items)?)
    })?;
    Ok(json)
}

pub fn read() -> Result<String, AppError> {
    log::info!("Reading tags");
    let json = db::with_db(|conn| {
        let mut statement = conn.prepare("SELECT * FROM tags ORDER BY timestamp DESC")?;
        let rows = statement.query_map([], |row| {
            Ok(TagItem {
                id: row.get("id")?,
                tag: row.get("tag")?,
                kind: row.get("kind")?,
                timestamp: row.get("timestamp")?,
            })
        })?;

        let mut items = Vec::new();
        for item in rows {
            items.push(item?);
        }
        Ok(serde_json::to_string(&items)?)
    })?;
    Ok(json)
}

pub fn get_json(id: &str) -> Result<String, AppError> {
    log::info!("Getting tag: {}", id);
    let json = db::with_db(|conn| {
        conn.query_row("SELECT * FROM tags WHERE id = ?", params![id], |row| {
            Ok(TagItem {
                id: row.get("id")?,
                tag: row.get("tag")?,
                kind: row.get("kind")?,
                timestamp: row.get("timestamp")?,
            })
        })
        .map_err(Into::into)
    })
    .map(|item| serde_json::to_string(&item).unwrap_or_default())?;
    Ok(json)
}