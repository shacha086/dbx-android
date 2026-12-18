# DBX Android (Tauri 2 Mobile)

DBX Android reuses the existing Vue 3 frontend (`apps/desktop`) and Rust database engine (`crates/dbx-core`) via Tauri 2 Mobile so Android devices can connect directly to databases (MySQL, PostgreSQL, SQLite, Redis, MongoDB, SQL Server, Elasticsearch, MQ/KV consoles, etc.) without an external proxy backend.

## Prerequisites

- Node.js >= 22.13.0 and `pnpm` 10.34.7
- Rust >= 1.88 with Android targets:
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
  ```
- Java 17, Android SDK (API 36), and Android NDK (`27.2.12479018` recommended)
- Environment variables `JAVA_HOME`, `ANDROID_HOME`, and `NDK_HOME` configured

## Local Build

```bash
pnpm install
pnpm android:init
pnpm android:build:arm64   # or: pnpm android:build
```

On memory-constrained hosts, reduce Cargo parallelism instead of disabling
optimizations. An unoptimized native IPC dispatcher can exhaust the Android
WebView JavaBridge thread stack, particularly when connecting to a database.
For example:

```bash
CARGO_BUILD_JOBS=1 CARGO_PROFILE_RELEASE_LTO=false CARGO_PROFILE_RELEASE_CODEGEN_UNITS=32 \
  pnpm android:build:arm64
```

For development on a connected device or emulator:

```bash
pnpm android:dev
```

## GitHub Actions APK Build

Push to `main` or manually trigger **Android APK Build** (`.github/workflows/android-build.yml`) from the Actions tab. The workflow builds and signs the APK (using repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` if present, or an ephemeral debug keystore otherwise) and uploads it as the `dbx-android-apk` artifact.

## Android-Specific Notes

- **Feature set (`android`)**: Built with `--no-default-features --features android` (`sqlite-bundled`, `mq-admin`, `dynamodb`, `sqlserver-native-attention`), excluding desktop-only crates (`duckdb-sidecar`, `os-keyring`, `system-fonts`, `tauri-plugin-updater`, `tauri-plugin-window-state`, `tauri-plugin-single-instance`, `tauri-plugin-shell`).
- **Local storage & encryption**: Uses Android's app-private `app_data_dir` and `SecretKeyPolicy::ManagedDataDir` (`.dbx/secret.key` inside app sandbox storage).
- **Mobile layout**: Preserves DBX's native workbench visual language while adapting safe-area insets (`viewport-fit=cover`), touch target sizes, single-column overlay drawers for left/right panels, Android hardware Back navigation (`dbx:android-back`), and `adjustResize` soft-keyboard handling.

- **Scheduled backups**: Android runs the backup worker while the app process is alive. Desktop service registration is not available on Android; schedules do not run after Android stops the app process.
