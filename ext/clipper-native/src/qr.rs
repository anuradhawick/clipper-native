//! The QR viewer's code generation: the `qrcode` crate encodes the content
//! and the PNG crosses to TSX as a base64 data URI (`Qr.pngBase64`).

use base64::Engine;
use image::{DynamicImage, ImageFormat, Luma};
use qrcode::{EcLevel, QrCode};
use std::io::Cursor;

use nsh_core::prelude::*;

use crate::error::{AppError, guard};

/// The QR image's width (pixels).
const QR_PX: u32 = 400;

/// Encodes `content` as a QR code's PNG, base64-encoded (the data URI's
/// payload; TSX prefixes `data:image/png;base64,`).
///
/// ECC M (the crate's `QrCode::new` default), the spec's quiet zone on,
/// and the image scaled to at least [`QR_PX`] square: the module size is
/// whatever integer keeps the image that big, so a longer URL (more
/// modules) renders a slightly larger image than a short one.
fn png_base64(content: &str) -> Result<String, AppError> {
    let code = QrCode::with_error_correction_level(content.as_bytes(), EcLevel::M)
        .map_err(|error| AppError::ValidationError(error.to_string()))?;
    let luma = code
        .render::<Luma<u8>>()
        .quiet_zone(true)
        .min_dimensions(QR_PX, QR_PX)
        .build();
    let mut png: Vec<u8> = Vec::new();
    DynamicImage::from(luma).write_to(&mut Cursor::new(&mut png), ImageFormat::Png)?;
    Ok(base64::engine::general_purpose::STANDARD.encode(png))
}

/// The QR module, as a TSX-facing module.
#[module]
pub struct Qr;

#[module]
impl Qr {
    /// The QR code for `content` as a base64 PNG (ECC M, ~400px).
    pub fn png_base64(content: String) -> Result<String, AppError> {
        guard(png_base64(&content))
    }
}
