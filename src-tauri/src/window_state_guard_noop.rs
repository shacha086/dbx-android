use tauri::{AppHandle, Runtime};

pub(crate) fn enforce_main_window_bounds<R: Runtime>(_app: &AppHandle<R>) {}

pub(crate) fn restore_main_window_state<R: Runtime>(_app: &AppHandle<R>) {}

pub(crate) fn remember_main_window_geometry<R: Runtime>(_app: &AppHandle<R>) {}

#[allow(dead_code)]
pub(crate) fn save_current_main_window_geometry<R: Runtime>(_app: &AppHandle<R>) {}

pub(crate) fn track_main_window_geometry<R: Runtime>(_app: &AppHandle<R>) {}
