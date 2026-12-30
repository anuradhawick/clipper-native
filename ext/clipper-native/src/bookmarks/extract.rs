//! The bookmark extraction: URL detection in clipboard text and the metadata
//! fetching (best-effort: a failed fetch stores the URL with empty text).

use std::collections::HashSet;
use std::hash::{DefaultHasher, Hash, Hasher};

use jiff::Timestamp;
use regex::Regex;

use super::repo::{self, BookmarkItem};
use crate::error::AppError;
use crate::events;

static BOOKMARK_URL_REGEX: std::sync::OnceLock<Regex> = std::sync::OnceLock::new();

fn bookmark_url_regex() -> &'static Regex {
    BOOKMARK_URL_REGEX.get_or_init(|| {
        Regex::new(
            r#"(?i)\b((?:https?://|www\d{0,3}[.]|[a-z0-9.\-]+[.][a-z]{2,4}/)(?:[^\s()<>]+|\(([^\s()<>]+|(\([^\s()<>]+\)))*\))+(?:\(([^\s()<>]+|(\([^\s()<>]+\)))*\)|[^\s`!()\[\]{};:'".,<>?«»""'']))"#,
        )
        .expect("bookmark URL regex must compile")
    })
}

fn extract_urls(text: &str) -> Vec<String> {
    bookmark_url_regex()
        .find_iter(text)
        .map(|mat| mat.as_str().to_string())
        .collect::<HashSet<_>>()
        .into_iter()
        .collect()
}

/// The bookmark's id: the URL's hash, so re-copying the same URL updates its
/// row instead of adding one.
fn url_id(url: &str) -> String {
    let mut hasher = DefaultHasher::new();
    url.hash(&mut hasher);
    hasher.finish().to_string()
}

fn normalize_url(url: &str) -> String {
    let mut normalized = url.trim().to_string();
    if normalized.starts_with("www.") {
        normalized = format!("https://{}", normalized);
    }
    if !normalized.starts_with("http://") && !normalized.starts_with("https://") {
        normalized = format!("https://{}", normalized);
    }
    normalized
}

/// The page's `<title>` text, whitespace collapsed.
fn extract_title_tag(html: &str) -> Option<String> {
    let title_regex = Regex::new(r"(?is)<title[^>]*>(.*?)</title>").ok()?;
    title_regex
        .captures(html)
        .map(|caps| caps[1].trim().to_string())
        .filter(|title| !title.is_empty())
}

/// One `<meta>` tag's attributes, as lower-cased name → value pairs.
fn meta_attributes(tag: &str) -> Vec<(String, String)> {
    let attr_regex =
        Regex::new(r#"([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')"#).expect("attribute regex");
    attr_regex
        .captures_iter(tag)
        .filter_map(|caps| {
            let name = caps.get(1)?.as_str().to_ascii_lowercase();
            let value = caps
                .get(2)
                .or_else(|| caps.get(3))
                .map(|value| value.as_str().trim().to_string())
                .unwrap_or_default();
            Some((name, value))
        })
        .collect()
}

/// A `<meta name|property="key" content="…">` value.
fn extract_meta(html: &str, key: &str) -> Option<String> {
    let meta_tag_regex = Regex::new(r"(?is)<meta\b[^>]*>").ok()?;
    for tag in meta_tag_regex.find_iter(html) {
        let attributes = meta_attributes(tag.as_str());
        let matches = attributes.iter().any(|(name, value)| {
            (name == "property" || name == "name") && value.eq_ignore_ascii_case(key)
        });
        if !matches {
            continue;
        }
        if let Some((_, content)) = attributes
            .iter()
            .find(|(name, _)| name == "content")
            .filter(|(_, content)| !content.is_empty())
        {
            return Some(content.clone());
        }
    }
    None
}

/// Resolves a possibly-relative URL against the page it came from.
fn resolve_url(base: &str, raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        return trimmed.to_string();
    }
    if let Some(rest) = trimmed.strip_prefix("//") {
        let scheme = base.split("://").next().unwrap_or("https");
        return format!("{}://{}", scheme, rest);
    }
    if trimmed.starts_with('/') {
        return format!("{}{}", origin(base), trimmed);
    }
    match base.rfind('/') {
        Some(index) => format!("{}/{}", &base[..index], trimmed),
        None => trimmed.to_string(),
    }
}

/// `scheme://authority` of a URL.
fn origin(base: &str) -> String {
    match base.find("://") {
        Some(scheme_end) => {
            let rest = &base[scheme_end + 3..];
            let authority_end = rest.find('/').unwrap_or(rest.len());
            base[..scheme_end + 3 + authority_end].to_string()
        }
        None => String::new(),
    }
}

/// Fetches a page's title, description and image. Best-effort: the callers
/// decide what a failure means.
async fn fetch_meta(url: &str) -> Result<(String, String, Vec<u8>), AppError> {
    let normalized = normalize_url(url);
    let response = nsh_core::element::fetch(normalized.as_str())
        .await
        .map_err(|error| {
            AppError::NetworkError(format!("Failed to fetch URL {}: {}", normalized, error))
        })?;
    if !response.ok() {
        return Err(AppError::NetworkError(format!(
            "Non-success status: {}",
            response.status()
        )));
    }

    let base_url = response.head.url.clone();
    let html = response.text();

    let title = extract_meta(&html, "og:title")
        .or_else(|| extract_meta(&html, "twitter:title"))
        .or_else(|| extract_title_tag(&html))
        .unwrap_or_default();

    let description = extract_meta(&html, "og:description")
        .or_else(|| extract_meta(&html, "twitter:description"))
        .or_else(|| extract_meta(&html, "description"))
        .unwrap_or_default();

    let image_url = extract_meta(&html, "og:image")
        .or_else(|| extract_meta(&html, "twitter:image"))
        .or_else(|| extract_meta(&html, "twitter:image:src"));

    // Fetch the image after the page is gone; a failure here is not worth
    // failing the bookmark over.
    let mut image_bytes = Vec::new();
    if let Some(raw) = image_url {
        let image_url = resolve_url(&base_url, &raw);
        if let Ok(image_response) = nsh_core::element::fetch(image_url.as_str()).await
            && image_response.ok()
        {
            image_bytes = image_response.body;
        }
    }

    Ok((title, description, image_bytes))
}

/// Every URL in new clipboard text becomes a bookmark, its metadata fetched
/// best-effort. The watcher reports the changed text; the TSX side calls the
/// module's `extract`, which lands here as a spawned task (the fetches must
/// not hold the engine thread).
pub async fn extract_and_save(text: String) {
    let urls = extract_urls(&text);
    if urls.is_empty() {
        return;
    }
    log::info!("Extracted {} URLs from clipboard text", urls.len());

    for url in urls {
        let id = url_id(&url);
        log::info!("Extracted URL: {}", url);

        let bookmark = match fetch_meta(&url).await {
            Ok((title, description, image)) => {
                log::info!(
                    "Fetched metadata - Title: {}, Description: {}, Image size: {} bytes",
                    title,
                    description,
                    image.len()
                );
                BookmarkItem {
                    id,
                    url: url.clone(),
                    text: format!("{}\n{}", title, description),
                    image,
                    timestamp: Timestamp::now().to_string(),
                }
            }
            Err(error) => {
                log::warn!("Failed to fetch metadata for URL {}: {}", url, error);
                BookmarkItem {
                    id,
                    url: url.clone(),
                    text: String::new(),
                    image: Vec::new(),
                    timestamp: Timestamp::now().to_string(),
                }
            }
        };

        match repo::create(&bookmark) {
            Ok(()) => {
                // Push newly discovered bookmark metadata to open windows.
                if let Ok(json) = serde_json::to_string(&bookmark) {
                    events::emit(events::names::BOOKMARK_ENTRY_ADDED, &json);
                }
                log::info!("Bookmark saved for URL: {}", url);
            }
            Err(error) => log::error!("Failed to save bookmark for URL {}: {}", url, error),
        }
    }
}

/// Re-fetches a bookmark's metadata and refreshes it; unlike the watcher's
/// hop, a fetch failure here reaches the UI as an error.
pub async fn update_entry(id: String) -> Result<String, AppError> {
    log::info!("Updating bookmark: {}", id);
    let existing = repo::get(&id)?;

    let (title, description, image) = fetch_meta(&existing.url)
        .await
        .map_err(|error| AppError::NetworkError(error.to_string()))?;

    let updated = BookmarkItem {
        id: existing.id,
        url: existing.url,
        text: format!("{}\n{}", title, description),
        image,
        timestamp: Timestamp::now().to_string(),
    };
    repo::update(&updated)?;

    // Push refreshed bookmark metadata to open windows.
    if let Ok(json) = serde_json::to_string(&updated) {
        events::emit(events::names::BOOKMARK_ENTRY_ADDED, &json);
    }

    serde_json::to_string(&updated).map_err(Into::into)
}
