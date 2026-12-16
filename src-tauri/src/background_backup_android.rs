use dbx_core::{
    connection::AppState,
    scheduled_backup::{BackupCommand, BackupService},
};
use serde::Serialize;
use std::{path::PathBuf, sync::Arc, time::Duration};
use tokio_util::sync::CancellationToken;

pub struct BackgroundBackup {
    service: BackupService,
    stop: CancellationToken,
    worker: tokio::sync::Mutex<Option<tokio::task::JoinHandle<()>>>,
}

impl BackgroundBackup {
    pub fn new(state: Arc<AppState>, data_dir: PathBuf, _app_identifier: String) -> Result<Self, String> {
        let service = BackupService::new(state, &data_dir, None);
        let stop = CancellationToken::new();
        // Android runs this library in the app process, not as a standalone DBX executable.
        let worker = service.start(stop.clone());
        Ok(Self { service, stop, worker: tokio::sync::Mutex::new(Some(worker)) })
    }

    pub fn resume(&self) -> Result<(), String> {
        Ok(())
    }

    pub async fn shutdown(&self) {
        self.stop.cancel();
        if let Some(worker) = self.worker.lock().await.take() {
            let _ = tokio::time::timeout(Duration::from_secs(60), worker).await;
        }
    }
}

pub fn run_if_requested() -> bool {
    false
}

#[derive(Serialize)]
pub struct BackgroundStatus {
    enabled: bool,
    platform: &'static str,
}

#[tauri::command]
pub async fn database_backup_command(
    state: tauri::State<'_, BackgroundBackup>,
    command: BackupCommand,
) -> Result<serde_json::Value, String> {
    state.service.command(command).await
}

#[tauri::command]
pub async fn database_backup_background(enabled: Option<bool>) -> Result<BackgroundStatus, String> {
    if enabled == Some(true) {
        return Err("Android cannot run DBX backups after the app process stops".into());
    }
    Ok(BackgroundStatus { enabled: false, platform: std::env::consts::OS })
}
