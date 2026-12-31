//! The dropped files: files dropped from other apps land in `data_dir/files/`;
//! the TSX side feeds the `file:` URLs the view's `onFileDrop` reports into
//! [`Files::handle_drop`].

use nsh_core::prelude::*;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::error::{AppError, guard};
use crate::{db, events};

/// One dropped file: it crosses to TSX natively (a `JsObject`, camelCase
/// keys) and as JSON on the event channel.
#[derive(Serialize, JsObject)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    file: String,
    clipper_path: String,
    file_type: String,
}

/// A `file:` URL to a local path, percent-decoded (Linux hosts them as
/// `file:///path`).
fn file_url_to_path(url: &str) -> Result<PathBuf, AppError> {
    let rest = url
        .strip_prefix("file://")
        .ok_or_else(|| AppError::ValidationError(format!("Not a file URL: {url}")))?;

    // `file:///path` keeps its leading `/`; `file://host/path` drops the
    // host (there is no host to honour on a desktop file drop).
    let path = if let Some(stripped) = rest.strip_prefix('/') {
        format!("/{}", stripped)
    } else {
        match rest.find('/') {
            Some(index) => rest[index..].to_string(),
            None => "/".to_string(),
        }
    };

    let decoded = percent_decode(&path)?;
    Ok(PathBuf::from(decoded))
}

/// Percent-decodes a path (`%20` → space, …); invalid UTF-8 is an error.
fn percent_decode(path: &str) -> Result<String, AppError> {
    let bytes = path.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hi = (bytes[i + 1] as char).to_digit(16);
            let lo = (bytes[i + 2] as char).to_digit(16);
            if let (Some(hi), Some(lo)) = (hi, lo) {
                out.push((hi * 16 + lo) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    Ok(String::from_utf8(out)?)
}

fn get_files() -> Result<Vec<FileEntry>, AppError> {
    let files_path = db::files_dir()?;
    files_json(&files_path)
}

fn files_json(files_path: &Path) -> Result<Vec<FileEntry>, AppError> {
    let mut files: Vec<FileEntry> = vec![];
    for entry in std::fs::read_dir(files_path)? {
        let path = entry?.path();
        let file_name = path.file_name().ok_or_else(|| {
            AppError::IoError(format!("Invalid file entry without filename: {path:?}"))
        })?;
        let file = file_name.to_str().ok_or_else(|| {
            AppError::ValidationError(format!("Invalid UTF-8 filename: {file_name:?}"))
        })?;

        // Skip hidden files and directories.
        if file.starts_with('.') {
            continue;
        }

        files.push(FileEntry {
            file: file.to_string(),
            clipper_path: path.to_string_lossy().to_string(),
            file_type: if path.is_dir() {
                "Directory".into()
            } else {
                "File".into()
            },
        });
    }
    Ok(files)
}

fn get_files_path() -> Result<String, AppError> {
    Ok(db::files_dir()?.to_string_lossy().to_string())
}

fn delete_all_files() -> Result<(), AppError> {
    let files_path = db::files_dir()?;
    if files_path.exists() {
        std::fs::remove_dir_all(&files_path)?;
    }
    std::fs::create_dir_all(&files_path)?;
    Ok(())
}

fn delete_file(file: String) -> Result<(), AppError> {
    let clipper_path = db::files_dir()?.join(file);
    if clipper_path.is_dir() {
        std::fs::remove_dir_all(&clipper_path)?;
    } else {
        std::fs::remove_file(&clipper_path)?;
    }
    Ok(())
}

/// The copy walk, on a blocking thread: resolves every `file:` URL, copies
/// each into `files_path`, and lists what landed. One bad URL fails the whole
/// drop.
fn copy_dropped(files_path: PathBuf, uris: &[String]) -> Result<Vec<FileEntry>, AppError> {
    let mut added_paths: Vec<FileEntry> = Vec::new();
    for uri in uris {
        let source = file_url_to_path(uri)?;
        let file_name = source.file_name().ok_or_else(|| {
            AppError::IoError(format!(
                "Unable to read dropped file name for path: {uri:?}"
            ))
        })?;
        let file_name = file_name.to_str().ok_or_else(|| {
            AppError::ValidationError(format!("Dropped file path is not valid UTF-8: {uri:?}"))
        })?;
        let dest = files_path.join(file_name);

        log::info!("Copying file: {:?} to {:?}", source, dest);
        if source.is_dir() {
            db::copy_dir_recursive(&source, &dest).map_err(AppError::from)?;
            added_paths.push(FileEntry {
                file: file_name.to_string(),
                clipper_path: dest.to_string_lossy().to_string(),
                file_type: "Directory".into(),
            });
        } else {
            std::fs::copy(&source, &dest).map_err(AppError::from)?;
            added_paths.push(FileEntry {
                file: file_name.to_string(),
                clipper_path: dest.to_string_lossy().to_string(),
                file_type: "File".into(),
            });
        }
    }
    Ok(added_paths)
}

/// Copies the dropped files into managed storage and announces what landed.
/// The copies run on blocking threads, so a large drop never holds the engine
/// thread.
async fn handle_drop(uris: Vec<String>) -> Result<(), AppError> {
    log::info!("Dropped some files: {:?}", uris);
    let files_path = db::files_dir()?;
    let dropped = uris.len();

    let added_paths = nsh_core::element::blocking(move || copy_dropped(files_path, &uris))
        .await
        .map_err(|error| AppError::RuntimeError(format!("file drop failed: {error}")))??;

    // Tell the TSX side which dropped paths were copied into managed storage.
    events::emit(
        events::names::FILES_ADDED_PATHS,
        &serde_json::to_string(&added_paths)?,
    );
    log::info!("Dropped {} file(s)", dropped);
    Ok(())
}

/// The files module, as a TSX-facing module.
#[module]
pub struct Files;

#[module]
impl Files {
    /// Every file in managed storage, as the managed store lists it.
    pub fn get_entries() -> Result<Vec<FileEntry>, AppError> {
        guard(get_files())
    }

    /// Where managed storage lives.
    pub fn get_storage_path() -> Result<String, AppError> {
        guard(get_files_path())
    }

    /// Empties managed storage.
    pub fn delete_storage_path() -> Result<(), AppError> {
        guard(delete_all_files())
    }

    /// Deletes one dropped file (or directory).
    pub fn delete_one(file: String) -> Result<(), AppError> {
        guard(delete_file(file))
    }

    /// Copies the dropped `file:` URLs into managed storage and announces
    /// what landed (`files_added_paths`); the copies run off the engine
    /// thread.
    pub async fn handle_drop(uris: Vec<String>) -> Result<(), AppError> {
        guard(handle_drop(uris).await)
    }
}
