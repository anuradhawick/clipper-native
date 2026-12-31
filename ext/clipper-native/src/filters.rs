//! The clipboard text filters: filters are regexes; text the clipboard
//! watcher matches is dropped (never persisted). Every mutation recompiles
//! the watcher's filter list.

use jiff::Timestamp;
use nsh_core::prelude::*;
use regex::Regex;
use rusqlite::params;

use crate::db;
use crate::error::{AppError, guard};
use crate::events;

/// One filter row; the wire keys stay snake_case.
#[derive(JsObject)]
pub struct FilterItem {
    pub id: String,
    #[prop(rename = "filter_regex")]
    pub filter_regex: String,
    #[prop(rename = "created_date")]
    pub created_date: String,
}

fn create(id: String, filter_regex: String) -> Result<(), AppError> {
    log::info!("Creating filter: {} {}", id, filter_regex);
    db::with_db(|conn| {
        conn.execute(
            "INSERT INTO filters (id, filter_regex, created_date) VALUES (?, ?, ?)",
            params![id, filter_regex, Timestamp::now().to_string()],
        )?;
        Ok(())
    })?;
    refresh_watcher_filters()?;
    events::emit_filters_updated();
    Ok(())
}

fn update(id: String, filter_regex: String) -> Result<(), AppError> {
    log::info!("Updating filter: {} {}", id, filter_regex);
    db::with_db(|conn| {
        conn.execute(
            "UPDATE filters SET filter_regex = ? WHERE id = ?",
            params![filter_regex, id],
        )?;
        Ok(())
    })?;
    refresh_watcher_filters()?;
    events::emit_filters_updated();
    Ok(())
}

fn delete(id: String) -> Result<(), AppError> {
    log::info!("Deleting filter: {}", id);
    db::with_db(|conn| {
        conn.execute("DELETE FROM filters WHERE id = ?", params![id])?;
        Ok(())
    })?;
    refresh_watcher_filters()?;
    events::emit_filters_updated();
    Ok(())
}

fn delete_all_filters() -> Result<(), AppError> {
    log::info!("Deleting all filters");
    db::with_db(|conn| {
        conn.execute("DELETE FROM filters", [])?;
        Ok(())
    })?;
    refresh_watcher_filters()?;
    events::emit_filters_updated();
    Ok(())
}

fn read() -> Result<Vec<FilterItem>, AppError> {
    log::info!("Reading filters");
    let filters = db::with_db(|conn| {
        let mut statement = conn.prepare("SELECT * FROM filters ORDER BY created_date DESC")?;
        let rows = statement.query_map([], |row| {
            Ok(FilterItem {
                id: row.get("id")?,
                filter_regex: row.get("filter_regex")?,
                created_date: row.get("created_date")?,
            })
        })?;

        let mut filters = Vec::new();
        for filter in rows {
            filters.push(filter?);
        }
        Ok(filters)
    })?;
    Ok(filters)
}

fn get(id: &str) -> Result<FilterItem, AppError> {
    log::info!("Getting filter: {}", id);
    db::with_db(|conn| {
        conn.query_row("SELECT * FROM filters WHERE id = ?", params![id], |row| {
            Ok(FilterItem {
                id: row.get("id")?,
                filter_regex: row.get("filter_regex")?,
                created_date: row.get("created_date")?,
            })
        })
        .map_err(Into::into)
    })
}

/// Compiles every saved filter, skipping the ones that do not compile (an
/// invalid regex in the database never takes the watcher down).
pub fn compile_all() -> Result<Vec<Regex>, AppError> {
    Ok(compile_filter_regexes(read()?))
}

fn compile_filter_regexes(filters: Vec<FilterItem>) -> Vec<Regex> {
    filters
        .into_iter()
        .filter_map(|filter| match Regex::new(&filter.filter_regex) {
            Ok(regex) => Some(regex),
            Err(err) => {
                log::warn!(
                    "Skipping invalid filter regex '{}': {}",
                    filter.filter_regex,
                    err
                );
                None
            }
        })
        .collect()
}

/// Recompiles the watcher's filters from the database (separate from the
/// `filters_updated` event, which refetches the UI's list).
fn refresh_watcher_filters() -> Result<(), AppError> {
    match compile_all() {
        Ok(regexes) => {
            crate::clipboard::set_filters(regexes);
            Ok(())
        }
        Err(error) => {
            // The watcher keeps its previous filters; the list still refetches
            // through whatever announced the mutation.
            log::error!(
                "Unable to read filter regexes for watcher update: {}",
                error
            );
            Ok(())
        }
    }
}

/// The filters module, as a TSX-facing module.
#[module]
pub struct Filters;

#[module]
impl Filters {
    /// Creates a filter and returns it; the watcher starts dropping matching
    /// clipboard text.
    pub fn create_entry(id: String, filter_regex: String) -> Result<FilterItem, AppError> {
        guard((|| {
            create(id.clone(), filter_regex)?;
            get(&id)
        })())
    }

    /// Updates a filter's regex and returns it.
    pub fn update_entry(id: String, filter_regex: String) -> Result<FilterItem, AppError> {
        guard((|| {
            update(id.clone(), filter_regex)?;
            get(&id)
        })())
    }

    /// Deletes one filter.
    pub fn delete_one(id: String) -> Result<(), AppError> {
        guard(delete(id))
    }

    /// Deletes every filter.
    pub fn delete_all() -> Result<(), AppError> {
        guard(delete_all_filters())
    }

    /// Every filter, newest first.
    pub fn read_entries() -> Result<Vec<FilterItem>, AppError> {
        guard(read())
    }
}
