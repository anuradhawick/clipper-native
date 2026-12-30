//! The app's event channel: a window-event bus; here TSX subscribes through the `Events` module
//! (`Events.on(name, listener)` / `Events.off(id)`), and Rust internals
//! dispatch with [`emit`].
//!
//! Payloads cross as JSON strings (the one shape that cannot lose anything in
//! conversion); events with no payload carry `""`.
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
//! needs no thread affinity.

use nsh_core::prelude::*;
use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};

use nsh_core::element::Callback;

/// A listener: one JSON-string payload, no result.
type Listener = Callback<String, ()>;

static NEXT_SUBSCRIPTION: AtomicU64 = AtomicU64::new(1);

// The registry is thread-local, not a `static`: a `Callback` is `Rc`-based
// and so not `Send`, and everything that touches it runs on the one engine
// thread (see the module docs).
thread_local! {
    static LISTENERS: RefCell<HashMap<String, Vec<(u64, Listener)>>> =
        RefCell::new(HashMap::new());
}

fn with_listeners<T>(f: impl FnOnce(&mut HashMap<String, Vec<(u64, Listener)>>) -> T) -> T {
    LISTENERS.with(|listeners| f(&mut listeners.borrow_mut()))
}

/// Subscribes to `event`; the returned id unsubscribes through
/// [`Events::off`]. The listener takes the event's JSON payload (`""` when
/// the event carries none).
pub fn subscribe(event: &str, listener: Listener) -> u64 {
    let id = NEXT_SUBSCRIPTION.fetch_add(1, Ordering::Relaxed);
    with_listeners(|map| {
        map.entry(event.to_string())
            .or_default()
            .push((id, listener))
    });
    id
}

/// Removes the subscription `id` made, whatever event it was for.
pub fn unsubscribe(id: u64) {
    with_listeners(|map| {
        map.retain(|_, subscriptions| {
            subscriptions.retain(|(subscription_id, _)| *subscription_id != id);
            !subscriptions.is_empty()
        });
    });
}

/// Calls every listener of `event` on the next JS turn, in order
/// (fire-and-forget; what a listener throws is reported as uncaught).
pub fn emit(event: &str, payload: &str) {
    let subscriptions = with_listeners(|map| map.get(event).cloned());
    let Some(subscriptions) = subscriptions else {
        return;
    };
    for (_, listener) in subscriptions {
        listener.post(payload.to_string());
    }
}

/// The app's event channel, as a TSX module: `Events.on(name, listener)`
/// subscribes and returns the subscription's id, `Events.off(id)` removes it.
/// Listeners take the event's JSON payload as one string (`""` when the
/// event carries none).
#[module]
pub struct Events;

// The subscribe/unsubscribe pair: the id identifies the subscription.
#[module]
impl Events {
    /// Subscribes to `event`; the listener takes the event's JSON payload.
    /// Returns the subscription's id ([`Events::off`] removes it).
    pub fn on(event: String, listener: Listener) -> u64 {
        subscribe(&event, listener)
    }

    /// Removes the subscription `on` made.
    pub fn off(id: u64) {
        unsubscribe(id);
    }
}

/// The event names. TSX mirrors these as its event union; kept here so
/// Rust internals emit the same strings.
pub mod names {
    /// A clipboard entry was captured: its `{id, entry, kind, timestamp}` JSON.
    pub const CLIPBOARD_ENTRY_ADDED: &str = "clipboard_entry_added";
    /// Persisted clipboard history changed: refetch the list.
    pub const CLIPBOARD_UPDATED: &str = "clipboard_updated";
    /// The watcher's running state changed: `true`/`false`.
    pub const CLIPBOARD_STATUS_CHANGED: &str = "clipboard_status_changed";
    /// Notes changed: refetch the list.
    pub const NOTES_UPDATED: &str = "notes_updated";
    /// Tags changed: refetch the tag list.
    pub const TAGS_UPDATED: &str = "tags_updated";
    /// Tag assignments changed: refetch per-item tags.
    pub const TAG_ITEMS_UPDATED: &str = "tag_items_updated";
    /// Bookmarks changed: refetch the list.
    pub const BOOKMARKS_UPDATED: &str = "bookmarks_updated";
    /// A bookmark was captured or refreshed: its JSON.
    pub const BOOKMARK_ENTRY_ADDED: &str = "bookmark_entry_added";
    /// Dropped files were copied into managed storage: `FileEntry[]` JSON.
    pub const FILES_ADDED_PATHS: &str = "files_added_paths";
    /// Settings changed: the `{color, lighting, …}` JSON.
    pub const SETTINGS_CHANGED: &str = "settings_changed";
    /// A backend function failed: `{code, message}` JSON.
    pub const BACKEND_ERROR: &str = "backend_error";
}
