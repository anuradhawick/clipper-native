//! The app's error type: the codes the UI's backend-error channel expects,
//! surfaced to TSX as a `backend_error` event (`{code, message}`) whenever a
//! module function fails.

use nsh_core::prelude::*;
use serde::Serialize;
use std::sync::OnceLock;

use crate::events;

pub type AppResult<T> = Result<T, AppError>;

/// The error variants; the UI keys on their codes.
#[derive(Debug)]
pub enum AppError {
    DbError(String),
    IoError(String),
    ValidationError(String),
    NetworkError(String),
    RuntimeError(String),
}

impl AppError {
    /// The code the UI's backend-error channel shows.
    pub fn code(&self) -> &'static str {
        match self {
            AppError::DbError(_) => "DBERROR",
            AppError::IoError(_) => "IOERROR",
            AppError::ValidationError(_) => "VALIDATIONERROR",
            AppError::NetworkError(_) => "NETWORKERROR",
            AppError::RuntimeError(_) => "RUNTIMEERROR",
        }
    }

    pub fn runtime(message: impl Into<String>) -> Self {
        Self::RuntimeError(message.into())
    }

    pub fn validation(message: impl Into<String>) -> Self {
        Self::ValidationError(message.into())
    }
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AppError::DbError(m)
            | AppError::IoError(m)
            | AppError::ValidationError(m)
            | AppError::NetworkError(m)
            | AppError::RuntimeError(m) => f.write_str(m),
        }
    }
}

impl std::error::Error for AppError {}

impl From<rusqlite::Error> for AppError {
    fn from(error: rusqlite::Error) -> Self {
        AppError::DbError(error.to_string())
    }
}

impl From<std::io::Error> for AppError {
    fn from(error: std::io::Error) -> Self {
        AppError::IoError(error.to_string())
    }
}

impl From<regex::Error> for AppError {
    fn from(error: regex::Error) -> Self {
        AppError::ValidationError(error.to_string())
    }
}

impl From<serde_json::Error> for AppError {
    fn from(error: serde_json::Error) -> Self {
        AppError::ValidationError(error.to_string())
    }
}

impl From<arboard::Error> for AppError {
    fn from(error: arboard::Error) -> Self {
        AppError::IoError(error.to_string())
    }
}

impl From<image::ImageError> for AppError {
    fn from(error: image::ImageError) -> Self {
        AppError::IoError(error.to_string())
    }
}

impl From<std::string::FromUtf8Error> for AppError {
    fn from(error: std::string::FromUtf8Error) -> Self {
        AppError::ValidationError(error.to_string())
    }
}

impl From<uuid::Error> for AppError {
    fn from(error: uuid::Error) -> Self {
        AppError::RuntimeError(error.to_string())
    }
}

impl From<jiff::Error> for AppError {
    fn from(error: jiff::Error) -> Self {
        AppError::RuntimeError(error.to_string())
    }
}

/// The `{code, message}` payload of the `backend_error` event.
#[derive(Debug, Serialize, JsObject, Clone)]
#[serde(rename_all = "camelCase")]
pub struct BackendErrorPayload {
    pub code: String,
    pub message: String,
}

impl From<&AppError> for BackendErrorPayload {
    fn from(value: &AppError) -> Self {
        Self {
            code: value.code().to_string(),
            message: value.to_string(),
        }
    }
}

/// Reports `error` on the `backend_error` event channel and returns it, so a
/// module function's `Err` both reaches the UI's toasts and rejects on the
/// JS side.
pub fn report(error: AppError) -> AppError {
    let payload = BackendErrorPayload::from(&error);
    match serde_json::to_string(&payload) {
        Ok(json) => events::emit(events::names::BACKEND_ERROR, &json),
        Err(emit_error) => {
            log::error!(
                "Failed to serialize backend_error. original={}, serialize={}",
                error,
                emit_error
            );
        }
    }
    log::error!("{}", error);
    error
}

/// [`report`]s on an `Err`, passes an `Ok` through.
pub fn guard<T>(result: AppResult<T>) -> AppResult<T> {
    match result {
        Ok(value) => Ok(value),
        Err(error) => Err(report(error)),
    }
}

/// The startup error, saved the first time startup fails; the backend-error
/// channel reads it once at initialization, deduping against the events.
static STARTUP_ERROR: OnceLock<BackendErrorPayload> = OnceLock::new();

/// Saves the first startup error.
pub fn store_startup_error(error: &AppError) {
    let _ = STARTUP_ERROR.set(BackendErrorPayload::from(error));
}

/// The saved startup error, if a startup failed.
pub fn read_startup_error() -> Option<&'static BackendErrorPayload> {
    STARTUP_ERROR.get()
}
