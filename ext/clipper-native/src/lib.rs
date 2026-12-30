//! The app's Rust, an nshm of its own (`nsh.json` `"dependencies"`): what
//! `App.tsx` imports from `clipper-native`. Their TypeScript declarations are
//! generated from these types into `.nsh/types/clipper-native.d.ts`.
//!
//! The module functions are the Rust-side API (Rust's snake_case names are
//! TSX's camelCase ones), and the window events go through the [`events`]
//! channel. The data layer — SQLite, the clipboard watcher, the regex
//! filters, the dropped files — all lives here; the TSX side is state and
//! views over it.

use nsh_core::prelude::*;

mod app;
mod bookmarks;
mod clipboard;
mod db;
mod error;
mod events;
mod files;
mod filters;
mod notes;
mod qr;
mod settings;
mod tags;

pub use error::{AppError, AppResult};

/// What the nshm exports to TSX, imported from `clipper-native`.
#[native_module("clipper-native")]
fn native(registry: &mut Registry) {
    registry
        .module::<app::Clipper>()
        .module::<db::Db>()
        .module::<clipboard::Clipboard>()
        .module::<notes::Notes>()
        .module::<files::Files>()
        .module::<filters::Filters>()
        .module::<tags::Tags>()
        .module::<bookmarks::Bookmarks>()
        .module::<qr::Qr>()
        .module::<settings::Settings>()
        .module::<events::Events>();
}
