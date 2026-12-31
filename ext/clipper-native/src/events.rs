//! The app's event channel: a typed window-event bus; here TSX subscribes
//! through the `Events` module (one `on…` function per event, each returning
//! the stop function), and Rust internals dispatch with the [`emit_…`]
//! functions below.
//!
//! Payloads cross natively — the generated `clipper-native` declarations are
//! the contract — so nothing serializes on this path; events with no payload
//! carry `()`.
//!
//! # Threading
//!
//! [`nsh_core::element::Callback`] is `Rc`-based: it may only be called from
//! the engine thread that owns it. Everything here runs on that one thread —
//! module functions run in the JS call, and the clipboard watcher's 500 ms
//! poll is driven from the TSX side (`state.ts`'s `setInterval` →
//! `Clipboard.pollOnce`, a sync module fn that touches no runtime state) — so
//! [`emit`] posts from the engine thread, as `Callback::post` requires. All
//! of the app's windows share the one engine thread, so listener registration
//! needs no thread affinity. No channel machinery is needed: the registry is
//! thread-local and `Callback::post` is the engine's own cross-turn delivery.

use std::any::Any;
use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};

use nsh_core::element::{Callback, CallbackArgs};
use nsh_core::prelude::*;

use crate::bookmarks::BookmarkItem;
use crate::clipboard::ClipboardEvent;
use crate::error::BackendErrorPayload;
use crate::files::FileEntry;
use crate::settings::SettingsEntry;

// The registry's keys: the `emit_…` functions are the only way in, and each
// pairs its key with the event's payload type, so a mismatch cannot compile.
const CLIPBOARD_ENTRY_ADDED: &str = "clipboard_entry_added";
const CLIPBOARD_STATUS_CHANGED: &str = "clipboard_status_changed";
const CLIPBOARD_UPDATED: &str = "clipboard_updated";
const FILTERS_UPDATED: &str = "filters_updated";
const NOTES_UPDATED: &str = "notes_updated";
const TAGS_UPDATED: &str = "tags_updated";
const TAG_ITEMS_UPDATED: &str = "tag_items_updated";
const BOOKMARKS_UPDATED: &str = "bookmarks_updated";
const BOOKMARK_ENTRY_ADDED: &str = "bookmark_entry_added";
const FILES_ADDED_PATHS: &str = "files_added_paths";
const FILES_UPDATED: &str = "files_updated";
const SETTINGS_CHANGED: &str = "settings_changed";
const BACKEND_ERROR: &str = "backend_error";

static NEXT_SUBSCRIPTION: AtomicU64 = AtomicU64::new(1);

// The registry is thread-local, not a `static`: a `Callback` is `Rc`-based
// and so not `Send`, and everything that touches it runs on the one engine
// thread (see the module docs). Listeners are type-erased per event; [`emit`]
// downcasts them back to their `Callback<Payload, ()>`.
thread_local! {
    static LISTENERS: RefCell<HashMap<&'static str, Vec<(u64, Box<dyn Any>)>>> =
        RefCell::new(HashMap::new());
}

fn with_listeners<T>(
    f: impl FnOnce(&mut HashMap<&'static str, Vec<(u64, Box<dyn Any>)>>) -> T,
) -> T {
    LISTENERS.with(|listeners| f(&mut listeners.borrow_mut()))
}

/// Subscribes to `event`; the returned [`Stop`] unsubscribes, and runs when
/// what called the module function goes (a hot reload's module run, for one).
fn subscribe<P: 'static>(event: &'static str, listener: Callback<P, ()>) -> Stop {
    let id = NEXT_SUBSCRIPTION.fetch_add(1, Ordering::Relaxed);
    with_listeners(|map| {
        map.entry(event).or_default().push((id, Box::new(listener)));
    });
    Stop::new(move || {
        with_listeners(|map| {
            if let Some(subscriptions) = map.get_mut(event) {
                subscriptions.retain(|(subscription_id, _)| *subscription_id != id);
            }
        })
    })
}

/// Calls every listener of `event` on the next JS turn, in order
/// (fire-and-forget; what a listener throws is reported as uncaught).
fn emit<P: CallbackArgs + Clone + 'static>(event: &'static str, payload: P) {
    // The borrow is held while posting: `post` only enqueues (the listeners
    // run on a later JS turn), so no listener can re-enter the registry
    // meanwhile.
    LISTENERS.with(|listeners| {
        if let Some(subscriptions) = listeners.borrow().get(event) {
            for (_, listener) in subscriptions {
                if let Some(listener) = listener.downcast_ref::<Callback<P, ()>>() {
                    listener.post(payload.clone());
                }
            }
        }
    });
}

/// The app's event channel, as a TSX module: one typed subscription per
/// event. Each `on…` returns the stop function; the subscriptions live as
/// long as the app holds them (`state/events.ts` keeps them for its life).
#[module]
pub struct Events;

#[module]
impl Events {
    /// A clipboard entry was captured: its `{id, entry, kind, timestamp}`,
    /// natively (the entry's bytes cross as a `Uint8Array`).
    pub fn on_clipboard_entry_added(listener: Callback<ClipboardEvent, ()>) -> Stop {
        subscribe(CLIPBOARD_ENTRY_ADDED, listener)
    }

    /// The watcher's running state changed.
    pub fn on_clipboard_status_changed(listener: Callback<bool, ()>) -> Stop {
        subscribe(CLIPBOARD_STATUS_CHANGED, listener)
    }

    /// Persisted clipboard history changed: refetch the list.
    pub fn on_clipboard_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(CLIPBOARD_UPDATED, listener)
    }

    /// Filters changed: refetch the list.
    pub fn on_filters_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(FILTERS_UPDATED, listener)
    }

    /// Notes changed: refetch the list.
    pub fn on_notes_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(NOTES_UPDATED, listener)
    }

    /// Tags changed: refetch the tag list.
    pub fn on_tags_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(TAGS_UPDATED, listener)
    }

    /// Tag assignments changed: refetch per-item tags.
    pub fn on_tag_items_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(TAG_ITEMS_UPDATED, listener)
    }

    /// Bookmarks changed: refetch the list.
    pub fn on_bookmarks_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(BOOKMARKS_UPDATED, listener)
    }

    /// A bookmark was captured or refreshed: its row, natively.
    pub fn on_bookmark_entry_added(listener: Callback<BookmarkItem, ()>) -> Stop {
        subscribe(BOOKMARK_ENTRY_ADDED, listener)
    }

    /// Dropped files were copied into managed storage.
    pub fn on_files_added_paths(listener: Callback<Vec<FileEntry>, ()>) -> Stop {
        subscribe(FILES_ADDED_PATHS, listener)
    }

    /// Managed storage changed: refetch the list.
    pub fn on_files_updated(listener: Callback<(), ()>) -> Stop {
        subscribe(FILES_UPDATED, listener)
    }

    /// Settings changed: the saved row.
    pub fn on_settings_changed(listener: Callback<SettingsEntry, ()>) -> Stop {
        subscribe(SETTINGS_CHANGED, listener)
    }

    /// A backend function failed: its `{code, message}`.
    pub fn on_backend_error(listener: Callback<BackendErrorPayload, ()>) -> Stop {
        subscribe(BACKEND_ERROR, listener)
    }
}

/// Pushes the new clipboard entry to the UI without waiting for a refetch.
pub fn emit_clipboard_entry_added(entry: ClipboardEvent) {
    emit(CLIPBOARD_ENTRY_ADDED, entry);
}

/// The watcher's running state changed.
pub fn emit_clipboard_status_changed(running: bool) {
    emit(CLIPBOARD_STATUS_CHANGED, running);
}

/// Persisted clipboard history changed.
pub fn emit_clipboard_updated() {
    emit(CLIPBOARD_UPDATED, ());
}

/// The filters changed.
pub fn emit_filters_updated() {
    emit(FILTERS_UPDATED, ());
}

/// Notes changed.
pub fn emit_notes_updated() {
    emit(NOTES_UPDATED, ());
}

/// Tags changed.
pub fn emit_tags_updated() {
    emit(TAGS_UPDATED, ());
}

/// Tag assignments changed.
pub fn emit_tag_items_updated() {
    emit(TAG_ITEMS_UPDATED, ());
}

/// Bookmarks changed.
pub fn emit_bookmarks_updated() {
    emit(BOOKMARKS_UPDATED, ());
}

/// A bookmark was captured or refreshed.
pub fn emit_bookmark_entry_added(bookmark: BookmarkItem) {
    emit(BOOKMARK_ENTRY_ADDED, bookmark);
}

/// Dropped files were copied into managed storage.
pub fn emit_files_added_paths(files: Vec<FileEntry>) {
    emit(FILES_ADDED_PATHS, files);
}

/// Managed storage changed.
pub fn emit_files_updated() {
    emit(FILES_UPDATED, ());
}

/// The saved settings changed.
pub fn emit_settings_changed(settings: SettingsEntry) {
    emit(SETTINGS_CHANGED, settings);
}

/// A backend function failed.
pub fn emit_backend_error(payload: BackendErrorPayload) {
    emit(BACKEND_ERROR, payload);
}
