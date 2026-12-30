//! Startup: open the database, seed settings and start the clipboard watcher,
//! as one idempotent [`Clipper::startup`] the app calls once when the widget
//! mounts.

use nsh_core::prelude::*;
use std::sync::OnceLock;

use crate::error::{self, AppError, guard};
use crate::{clipboard, db, settings};

static STARTED: OnceLock<()> = OnceLock::new();

/// Opens the database (running the migrations), seeds the settings row,
/// loads the filters into the watcher and starts the clipboard watcher.
/// Idempotent: every later call is a no-op.
pub fn startup() -> Result<(), AppError> {
    let result = startup_inner();
    if let Err(error) = &result {
        // The setup error is saved for the UI to read once; the backend-error
        // channel reads it too.
        error::store_startup_error(error);
    }
    guard(result)
}

fn startup_inner() -> Result<(), AppError> {
    if STARTED.set(()).is_err() {
        return Ok(());
    }

    // The connection runs the migrations on first use; fail early here so a
    // broken database surfaces at startup.
    db::connection()?;

    // Seed the settings row, then start the clipboard watcher.
    settings::seed()?;
    clipboard::start_watcher()?;

    // The global shortcut and the autolaunch are wired TSX-side (the
    // settings_changed listener and the startup read).

    log::info!("Clipper startup complete");
    Ok(())
}

/// The app's startup, as a TSX module.
#[module]
pub struct Clipper;

#[module]
impl Clipper {
    /// Opens the database, seeds the settings, loads the filters and starts
    /// the clipboard watcher. Idempotent; the widget calls it once at mount.
    pub fn startup() -> Result<(), AppError> {
        startup()
    }

    /// The saved startup error, if a startup failed: its `{code, message}`
    /// JSON, or "".
    pub fn read_startup_error() -> String {
        match error::read_startup_error() {
            Some(payload) => serde_json::to_string(payload).unwrap_or_default(),
            None => String::new(),
        }
    }
}
