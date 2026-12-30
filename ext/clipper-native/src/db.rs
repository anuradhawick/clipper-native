//! The SQLite database: one connection at the app's data directory
//! (`~/.local/share/com.anuradhawick.clipper-native/clipper.db`). The
//! migrations run on every start — idempotent DDL, so a fresh or an existing
//! database both come up whole.

use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use rusqlite::Connection;

// The app_dirs `data_dir`, not the element/ambient one: a module call runs
// with no reactive runtime entered, and the ambient `data_dir` panics there.
use nsh_core::data_dir;

use crate::error::{AppError, AppResult, guard};

// Idempotent DDL (`IF NOT EXISTS` throughout), safe to re-run on every start.
const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/20260423190000_initial_schema.sql"),
    include_str!("../migrations/20260424120000_tag_items.sql"),
    include_str!("../migrations/20260426130000_add_sorted_timestamp_indexes.sql"),
];

static DB: OnceLock<Mutex<Connection>> = OnceLock::new();

/// Where the database file lives (the app's data directory, per the app id).
pub fn db_file_path() -> AppResult<PathBuf> {
    let dir = data_dir()
        .ok_or_else(|| AppError::IoError("the app has no data directory".to_string()))?;
    Ok(dir.join("clipper.db"))
}

/// The connection, opening and migrating it on first use.
pub fn connection() -> AppResult<&'static Mutex<Connection>> {
    if let Some(db) = DB.get() {
        return Ok(db);
    }
    let path = db_file_path()?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|error| {
            AppError::IoError(format!(
                "failed to create parent directory for database: {error}"
            ))
        })?;
    }
    log::info!("Clipper db path: {:?}", path);
    let conn = Connection::open(&path)
        .map_err(|error| AppError::IoError(format!("failed to open database: {error}")))?;
    for (index, migration) in MIGRATIONS.iter().enumerate() {
        conn.execute_batch(migration).map_err(|error| {
            AppError::DbError(format!(
                "migration {} failed: {error}. To recover, open Settings, select \
                 Delete database, and restart Clipper. This will delete all data \
                 saved in the database.",
                index + 1
            ))
        })?;
    }
    log::info!("Clipper db connected");
    // Another caller may have won the race; either way the first one stands.
    let _ = DB.set(Mutex::new(conn));
    Ok(DB.get().expect("the connection was just set"))
}

/// Runs `query` on the connection, locking it for the call. The lock is never
/// held across an await point: query functions take no futures.
pub fn with_db<T>(query: impl FnOnce(&mut Connection) -> AppResult<T>) -> AppResult<T> {
    let db = connection()?;
    let mut conn = db
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());
    query(&mut conn)
}

/// The directory dropped files are copied into (`data_dir/files/`).
pub fn files_dir() -> AppResult<PathBuf> {
    let dir = data_dir()
        .ok_or_else(|| AppError::IoError("the app has no data directory".to_string()))?;
    let path = dir.join("files");
    std::fs::create_dir_all(&path)?;
    Ok(path)
}

/// Recursively copies `src` into `dst`.
pub fn copy_dir_recursive(src: &Path, dst: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let path = entry.path();
        let dest_path = dst.join(entry.file_name());
        if path.is_dir() {
            copy_dir_recursive(&path, &dest_path)?;
        } else {
            std::fs::copy(&path, &dest_path)?;
        }
    }
    Ok(())
}

/// The database file commands, as a TSX-facing module.
#[module]
pub struct Db;

#[module]
impl Db {
    /// Deletes the database file and quits the app; the next start comes up
    /// fresh, migrations and all.
    pub fn delete_dbfile() -> Result<(), AppError> {
        guard(delete_dbfile())
    }

    /// Where the database file lives.
    pub fn get_dbfile_path() -> Result<String, AppError> {
        guard(get_dbfile_path())
    }
}

/// Deletes the database file and quits.
fn delete_dbfile() -> Result<(), AppError> {
    let path = db_file_path()?;
    if path.exists() {
        std::fs::remove_file(&path)?;
    }
    // The open connection dies with the process; the next start recreates
    // the file.
    nsh_core::element::desktop::quit();
    Ok(())
}

fn get_dbfile_path() -> Result<String, AppError> {
    Ok(db_file_path()?.to_string_lossy().to_string())
}