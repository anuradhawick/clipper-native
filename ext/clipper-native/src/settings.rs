//! The settings: one row (id 1) holds the colour, the lighting, the history
//! limits and the global shortcut. Autolaunch and the global shortcut are
//! wired TSX-side (the system owns them); the row carries the mirror.

use nsh_core::prelude::*;
use rusqlite::params;
use serde::{Deserialize, Serialize};

use crate::error::{AppError, guard};
use crate::{bookmarks, clipboard, db, events};

/// The default global shortcut, in nsh's menu-item spelling (the TSX side
/// normalizes other spellings before registering, so a migrated row works).
#[cfg(target_os = "macos")]
pub fn default_global_shortcut() -> &'static str {
    "super+alt+c"
}
#[cfg(not(target_os = "macos"))]
pub fn default_global_shortcut() -> &'static str {
    "ctrl+alt+c"
}

/// The settings row; its JSON uses camelCase keys.
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SettingsEntry {
    pub color: String,
    pub lighting: String,
    pub clipboard_history_size: u32,
    pub bookmark_history_size: u32,
    pub autolaunch: bool,
    pub global_shortcut: Option<String>,
}

/// Seeds the settings row on a fresh database.
pub fn seed() -> Result<(), AppError> {
    db::with_db(|conn| {
        let inserted = conn.execute(
            "INSERT INTO settings (id, color, lighting, clipboardHistorySize, bookmarkHistorySize, globalShortcut) \
             SELECT 1, 'default', 'system', 100, 100, ? \
             WHERE NOT EXISTS (SELECT 1 FROM settings WHERE id = 1)",
            params![default_global_shortcut()],
        )?;
        if inserted > 0 {
            log::info!("Settings initialized");
        } else {
            log::info!("Settings already exist");
        }
        Ok(())
    })
}

fn read() -> Result<String, AppError> {
    log::info!("Reading settings");
    let json = db::with_db(|conn| {
        conn.query_row("SELECT * FROM settings LIMIT 1", [], |row| {
            Ok(SettingsEntry {
                color: row.get("color")?,
                lighting: row.get("lighting")?,
                clipboard_history_size: row.get("clipboardHistorySize")?,
                bookmark_history_size: row.get("bookmarkHistorySize")?,
                // The autolaunch state lives in the system; the TSX side owns
                // the real value and patches the mirror, so this is a
                // placeholder.
                autolaunch: false,
                global_shortcut: row.get("globalShortcut")?,
            })
        })
        .map_err(Into::into)
    })
    .and_then(|settings| serde_json::to_string(&settings).map_err(Into::into))?;
    Ok(json)
}

fn update(settings: SettingsEntry) -> Result<(), AppError> {
    log::info!("Updating settings: {:?}", settings);
    db::with_db(|conn| {
        conn.execute(
            "UPDATE settings SET color = ?, lighting = ?, clipboardHistorySize = ?, bookmarkHistorySize = ?, globalShortcut = ? WHERE id = 1",
            params![
                settings.color,
                settings.lighting,
                settings.clipboard_history_size,
                settings.bookmark_history_size,
                settings.global_shortcut
            ],
        )?;
        Ok(())
    })?;

    // The watcher and the bookmarks manager pick the new limits up at once;
    // autolaunch and the global shortcut follow the settings_changed event
    // TSX-side.
    clipboard::set_history_limit(settings.clipboard_history_size);
    bookmarks::set_history_limit(settings.bookmark_history_size);

    // Broadcast saved settings so every window applies theme/preference
    // changes immediately.
    if let Ok(json) = serde_json::to_string(&settings) {
        events::emit(events::names::SETTINGS_CHANGED, &json);
    }

    Ok(())
}

/// The settings module, as a TSX-facing module.
#[module]
pub struct Settings;

#[module]
impl Settings {
    /// Saves the settings (its `{color, lighting, …}` JSON) and announces
    /// them (`settings_changed`).
    pub fn update(settings: String) -> Result<(), AppError> {
        guard((|| {
            let settings: SettingsEntry = serde_json::from_str(&settings)?;
            update(settings)
        })())
    }

    /// The saved settings, as JSON.
    pub fn read() -> Result<String, AppError> {
        guard(read())
    }
}
