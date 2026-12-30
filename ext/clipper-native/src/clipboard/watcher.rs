//! The clipboard watcher: the system clipboard's reads, the change detection
//! and the poll loop. The TSX side drives the poll from a 500 ms interval —
//! a sync module fn runs with no reactive runtime entered, so the owner-scoped
//! `set_interval` would panic here.

use std::borrow::Cow;
use std::cell::RefCell;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io::{BufReader, Cursor};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};

use arboard::Clipboard as ArboardClipboard;
use image::codecs::png::{PngDecoder, PngEncoder};
use image::{ExtendedColorType, ImageDecoder, ImageEncoder};
use jiff::Timestamp;
use regex::Regex;
use uuid::Uuid;

use super::{ClipboardEvent, ClipboardEventKind, repo};
use crate::error::AppError;
use crate::events;

/// The watcher's mutable state.
struct WatcherState {
    running: bool,
    last_text: String,
    last_image: u64,
    filters: Vec<Regex>,
    history_limit: u32,
}

static WATCHER: OnceLock<Mutex<WatcherState>> = OnceLock::new();

fn watcher() -> &'static Mutex<WatcherState> {
    WATCHER.get_or_init(|| {
        Mutex::new(WatcherState {
            running: true,
            last_text: String::new(),
            last_image: 0,
            filters: Vec::new(),
            history_limit: 100,
        })
    })
}

// A poisoned lock means a JS listener threw mid-poll; the watcher state is
// plain data, so recover rather than stop watching.
fn lock() -> std::sync::MutexGuard<'static, WatcherState> {
    watcher()
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

thread_local! {
    /// The arboard handle, created on first use and kept.
    static CLIPBOARD: RefCell<Option<ArboardClipboard>> = const { RefCell::new(None) };
}

fn buffer_hash(buffer: &[u8]) -> u64 {
    let mut hasher = DefaultHasher::new();
    buffer.hash(&mut hasher);
    hasher.finish()
}

fn image_to_png(image: arboard::ImageData) -> Result<Vec<u8>, AppError> {
    let mut buffer: Vec<u8> = Vec::new();
    PngEncoder::new(&mut buffer)
        .write_image(
            &image.bytes,
            image.width as u32,
            image.height as u32,
            ExtendedColorType::Rgba8,
        )
        .map_err(|error| {
            crate::error::AppError::IoError(format!("Unable to encode image to PNG: {error}"))
        })?;
    Ok(buffer)
}

fn is_filtered(filters: &[Regex], text: &str) -> bool {
    filters.iter().any(|regex| regex.is_match(text))
}

/// Reads the clipboard's text, creating the arboard handle on first use.
pub fn read_clipboard_text() -> Result<Option<String>, AppError> {
    let text = CLIPBOARD.with(|clipboard| {
        let mut clipboard = clipboard.borrow_mut();
        if clipboard.is_none() {
            *clipboard = match ArboardClipboard::new() {
                Ok(handle) => Some(handle),
                Err(error) => {
                    log::warn!("Clipboard unavailable: {}", error);
                    None
                }
            };
        }
        clipboard.as_mut().and_then(|handle| handle.get_text().ok())
    });
    Ok(text)
}

/// Writes text to the system clipboard (arboard, direct). The ambient
/// `set_clipboard_text` needs the entered reactive runtime, which a module
/// call does not have; arboard does not.
pub fn write_clipboard_text(text: &str) -> Result<(), AppError> {
    CLIPBOARD.with(|clipboard| {
        let mut clipboard = clipboard.borrow_mut();
        if clipboard.is_none() {
            *clipboard = ArboardClipboard::new().ok();
        }
        match clipboard.as_mut() {
            Some(handle) => handle.set_text(text.to_string()).map_err(Into::into),
            None => Err(AppError::runtime("the clipboard is unavailable")),
        }
    })
}

/// Reads the clipboard's image, if there is one.
fn read_clipboard_image() -> Result<Option<arboard::ImageData<'static>>, AppError> {
    let image = CLIPBOARD.with(|clipboard| {
        let mut clipboard = clipboard.borrow_mut();
        if clipboard.is_none() {
            *clipboard = match ArboardClipboard::new() {
                Ok(handle) => Some(handle),
                Err(error) => {
                    log::warn!("Clipboard unavailable: {}", error);
                    None
                }
            };
        }
        clipboard
            .as_mut()
            .and_then(|handle| handle.get_image().ok())
    });
    Ok(image)
}

fn capture_text_change(text: &str) -> bool {
    let mut state = lock();
    if text.trim().is_empty() || !state.running || text == state.last_text {
        return false;
    }

    state.last_text = text.to_string();
    if is_filtered(&state.filters, text) {
        log::info!("Clipboard text skipped by active filters");
        return false;
    }

    true
}

fn capture_image_change(hash: u64) -> bool {
    let mut state = lock();
    if !state.running || hash == state.last_image {
        return false;
    }

    state.last_image = hash;
    true
}

fn set_last_text(text: String) {
    lock().last_text = text;
}

/// Syncs the watcher's change detection from outside the clipboard (the notes
/// page copies a note's text to the clipboard; the watcher must not re-capture
/// it as a "change").
pub fn set_last_text_from_notes(text: String) {
    set_last_text(text);
}

fn clear_last_text() {
    lock().last_text.clear();
}

/// Re-seeds the change detection from the current clipboard, so resuming
/// does not re-capture the entry already there.
pub fn reseed() -> Result<(), AppError> {
    match read_clipboard_text()? {
        Some(text) => set_last_text(text),
        None => clear_last_text(),
    }
    Ok(())
}

fn set_last_image(hash: u64) {
    lock().last_image = hash;
}

/// The watcher's history limit (the settings page edits it).
pub fn set_history_limit(history_limit: u32) {
    lock().history_limit = history_limit;
    log::info!("Clipboard watcher updated history limit: {}", history_limit);
}

/// Replaces the watcher's filters (the filters page edits them).
pub fn set_filters(filters: Vec<Regex>) {
    log::info!("Clipboard watcher refreshed filters: {}", filters.len());
    lock().filters = filters;
}

/// One poll: capture a text or image change, persist it, announce it. Returns
/// the changed clipboard text ("" when nothing changed, or only an image did)
/// — the TSX side triggers the bookmark extraction off it.
pub fn poll_once() -> String {
    if !lock().running {
        return String::new();
    }

    let history_limit = lock().history_limit;
    let mut changed_text = String::new();

    // Text.
    let text = read_clipboard_text().ok().flatten();
    if let Some(text) = text
        && capture_text_change(&text)
    {
        let entry = ClipboardEvent {
            id: Uuid::new_v4().to_string(),
            entry: text.as_bytes().to_vec(),
            kind: ClipboardEventKind::Text,
            timestamp: Timestamp::now().to_string(),
        };
        log::info!("Clipboard text changed: {}", entry.id);
        announce_entry(&entry);
        if let Err(error) = repo::save(entry, history_limit) {
            log::error!("Unable to save clipboard entry: {}", error);
        }
        // URLs in the new text become bookmarks — the TSX side runs the
        // extraction off the returned text.
        changed_text = text;
    }

    // Image.
    let image = read_clipboard_image().ok().flatten();
    if let Some(image) = image {
        let hash = buffer_hash(&image.bytes);
        if capture_image_change(hash) {
            let png = match image_to_png(image) {
                Ok(png) => png,
                Err(error) => {
                    log::error!("Unable to encode clipboard image: {}", error);
                    return changed_text;
                }
            };
            let entry = ClipboardEvent {
                id: Uuid::new_v4().to_string(),
                entry: png,
                kind: ClipboardEventKind::Image,
                timestamp: Timestamp::now().to_string(),
            };
            log::info!("Clipboard image changed: hash {}", hash);
            announce_entry(&entry);
            if let Err(error) = repo::save(entry, history_limit) {
                log::error!("Unable to save clipboard entry: {}", error);
            }
        }
    }

    changed_text
}

/// Pushes the new entry to the UI without waiting for a refetch.
fn announce_entry(entry: &ClipboardEvent) {
    match serde_json::to_string(&entry.json()) {
        Ok(json) => events::emit(events::names::CLIPBOARD_ENTRY_ADDED, &json),
        Err(error) => log::error!("Unable to serialize clipboard entry: {}", error),
    }
}

/// Seeds the change detection from the current clipboard and loads the saved
/// filters, so the entry already there is not re-captured. Idempotent.
pub fn start_watcher() -> Result<(), AppError> {
    if STARTED.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    // Seed the change detection from whatever is on the clipboard now.
    if let Ok(Some(text)) = read_clipboard_text() {
        set_last_text(text);
    }
    if let Ok(Some(image)) = read_clipboard_image() {
        set_last_image(buffer_hash(&image.bytes));
    }

    // Load the saved filters into the watcher (the filters page edits them
    // from here on, directly).
    let filters = crate::filters::compile_all()?;
    set_filters(filters);

    log::info!("Clipboard watcher started");
    Ok(())
}

static STARTED: AtomicBool = AtomicBool::new(false);

pub fn pause() {
    lock().running = false;
    log::info!("Clipboard watcher paused");
}

pub fn resume() {
    lock().running = true;
    log::info!("Clipboard watcher resumed");
}

pub fn read_status() -> bool {
    lock().running
}

/// Sets the clipboard to the entry's content and syncs the watcher's change
/// detection, so the watcher does not re-capture what was just put there.
pub fn add_entry(id: String) -> Result<(), AppError> {
    let (entry_bytes, kind) = repo::fetch_entry(&id)?;
    match kind {
        ClipboardEventKind::Text => {
            let text = String::from_utf8(entry_bytes)?;
            set_last_text(text.clone());
            CLIPBOARD.with(|clipboard| {
                let mut clipboard = clipboard.borrow_mut();
                if clipboard.is_none() {
                    *clipboard = ArboardClipboard::new().ok();
                }
                if let Some(handle) = clipboard.as_mut() {
                    handle.set_text(text)?;
                }
                Ok(())
            })
        }
        ClipboardEventKind::Image => {
            let decoder =
                PngDecoder::new(BufReader::new(Cursor::new(entry_bytes))).map_err(|error| {
                    crate::error::AppError::IoError(format!(
                        "Unable to decode PNG clipboard entry: {error}"
                    ))
                })?;
            let (width, height) = decoder.dimensions();
            let mut buffer = vec![0; width as usize * height as usize * 4];
            decoder.read_image(&mut buffer).map_err(|error| {
                crate::error::AppError::IoError(format!(
                    "Unable to read decoded PNG image: {error}"
                ))
            })?;
            let hash = buffer_hash(&buffer);
            set_last_image(hash);
            CLIPBOARD.with(|clipboard| {
                let mut clipboard = clipboard.borrow_mut();
                if clipboard.is_none() {
                    *clipboard = ArboardClipboard::new().ok();
                }
                if let Some(handle) = clipboard.as_mut() {
                    handle.set_image(arboard::ImageData {
                        width: width as usize,
                        height: height as usize,
                        bytes: Cow::from(buffer),
                    })?;
                }
                Ok(())
            })
        }
    }
}
