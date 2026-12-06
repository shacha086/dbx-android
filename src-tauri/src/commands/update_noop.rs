pub use dbx_core::update::UpdateChannel;
pub use dbx_core::update::UpdateInfo;
use serde::{Deserialize, Serialize};
use tauri::AppHandle;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadedUpdate {
    pub cache_id: String,
    pub version: String,
    pub channel: UpdateChannel,
    pub release_notes: Option<String>,
    pub portable_mode: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum UpdateDownloadSource {
    Official,
    Cnb,
}

#[derive(Clone, Debug, Serialize)]
pub struct UpdateDownloadProgress {
    pub downloaded: u64,
    pub total: Option<u64>,
    pub attempt_id: String,
    pub version: String,
}

#[derive(Serialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum UpdateDownloadState {
    Idle,
    #[allow(dead_code)]
    Downloading { attempt_id: String, version: String, progress: Option<UpdateDownloadProgress> },
    #[allow(dead_code)]
    Ready { update: DownloadedUpdate },
    #[allow(dead_code)]
    Installing,
}

#[derive(Default)]
pub struct PendingUpdateState;

#[tauri::command]
pub async fn check_for_updates(
    locale: Option<String>,
    source: Option<dbx_core::DownloadSource>,
    channel: Option<UpdateChannel>,
) -> Result<UpdateInfo, String> {
    let locale = locale.unwrap_or_else(|| "zh-CN".to_string());
    let channel = channel.unwrap_or_default();
    let release =
        dbx_core::update::fetch_latest_release_for_channel(&locale, source.unwrap_or_default(), channel).await?;
    let current_version = env!("CARGO_PKG_VERSION");
    let mut info = dbx_core::update::build_update_info(release, current_version);
    info.portable_mode = false;
    info.manual_update_only = true;
    Ok(info)
}

#[tauri::command]
pub async fn fetch_changelog(lang: Option<String>) -> Result<dbx_core::changelog::ChangelogData, String> {
    let lang = lang.unwrap_or_else(|| "en".to_string());
    dbx_core::changelog::fetch_changelog(&lang).await
}

#[tauri::command]
pub async fn fetch_changelog_index(lang: Option<String>) -> Result<dbx_core::changelog::ChangelogIndex, String> {
    let lang = lang.unwrap_or_else(|| "en".to_string());
    dbx_core::changelog::fetch_changelog_index(&lang).await
}

#[tauri::command]
pub async fn fetch_changelog_release(
    lang: Option<String>,
    tag: String,
) -> Result<dbx_core::changelog::ChangelogRelease, String> {
    let lang = lang.unwrap_or_else(|| "en".to_string());
    dbx_core::changelog::fetch_changelog_release(&lang, &tag).await
}

#[tauri::command]
pub async fn get_system_proxy_url() -> Option<String> {
    None
}

#[tauri::command]
pub fn cancel_update_download(_state: tauri::State<'_, PendingUpdateState>, _attempt_id: String) {}

#[tauri::command(async)]
pub fn get_update_download_state(
    _state: tauri::State<'_, PendingUpdateState>,
) -> Result<UpdateDownloadState, String> {
    Ok(UpdateDownloadState::Idle)
}

#[tauri::command(async)]
pub fn get_downloaded_update(
    _app: AppHandle,
    _state: tauri::State<'_, PendingUpdateState>,
) -> Result<Option<DownloadedUpdate>, String> {
    Ok(None)
}

#[tauri::command(async)]
pub fn discard_downloaded_update(
    _app: AppHandle,
    _state: tauri::State<'_, PendingUpdateState>,
    _cache_id: String,
) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
pub async fn download_update(
    _app: AppHandle,
    _state: tauri::State<'_, PendingUpdateState>,
    _source: UpdateDownloadSource,
    _channel: UpdateChannel,
    _latest_version: String,
    _attempt_id: String,
    _release_notes: Option<String>,
    _release_tag: Option<String>,
) -> Result<DownloadedUpdate, String> {
    Err("In-app binary updates are not supported on Android. Please install the latest APK release.".to_string())
}

#[tauri::command(async)]
pub fn install_downloaded_update(
    _app: AppHandle,
    _state: tauri::State<'_, PendingUpdateState>,
    _cache_id: String,
    _expected_version: String,
) -> Result<(), String> {
    Err("In-app binary updates are not supported on Android. Please install the latest APK release.".to_string())
}
