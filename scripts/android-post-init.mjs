#!/usr/bin/env node
/**
 * Applies DBX-specific Android patches after `tauri android init` generates
 * `src-tauri/gen/android/`. Safe to re-run idempotently.
 *
 * Patches:
 * 1. AndroidManifest.xml:
 *    - Ensures INTERNET and ACCESS_NETWORK_STATE permissions.
 *    - Enables `android:usesCleartextTraffic="true"` for LAN databases & HTTP drivers
 *      (ClickHouse, Elasticsearch, Nacos, Consul, etcd, Ollama, etc.).
 *    - Configures `android:windowSoftInputMode="adjustResize"` so the software keyboard
 *      resizes the WebView instead of covering the SQL editor or dialogs.
 *    - Registers the `dbx://` custom URI scheme intent-filter for deep links.
 * 2. MainActivity.kt:
 *    - Bridges Android hardware/gesture Back press to `window.dispatchEvent(new CustomEvent('dbx:android-back'))`
 *      so open drawers/dialogs close before minimizing the app.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const androidRoot = path.join(repoRoot, "src-tauri", "gen", "android");
const manifestPath = path.join(androidRoot, "app", "src", "main", "AndroidManifest.xml");
const mainActivityPath = path.join(
  androidRoot,
  "app",
  "src",
  "main",
  "java",
  "com",
  "dbx",
  "app",
  "MainActivity.kt",
);

if (!fs.existsSync(androidRoot)) {
  console.error("[android-post-init] src-tauri/gen/android not found. Run `pnpm tauri android init` first.");
  process.exit(1);
}

// 1. Patch AndroidManifest.xml
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf8");

  if (!manifest.includes("android.permission.ACCESS_NETWORK_STATE")) {
    manifest = manifest.replace(
      /<uses-permission android:name="android\.permission\.INTERNET"\s*\/>/,
      `<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />`,
    );
  }

  // Tauri also emits a placeholder for this flag. Replacing it avoids a
  // duplicate XML attribute when adding DBX's LAN cleartext policy.
  manifest = manifest.replace(/<application\b[^>]*>/, (tag) =>
    tag
      .replace(/\s+android:usesCleartextTraffic\s*=\s*(?:"[^"]*"|'[^']*')/g, "")
      .replace("<application", '<application\n        android:usesCleartextTraffic="true"'),
  );

  if (!manifest.includes("android:windowSoftInputMode=")) {
    manifest = manifest.replace(
      /<activity\b/,
      `<activity\n            android:windowSoftInputMode="adjustResize"`,
    );
  }

  if (!manifest.includes('android:scheme="dbx"')) {
    manifest = manifest.replace(
      /<\/activity>/,
      `            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="dbx" />
            </intent-filter>
        </activity>`,
    );
  }

  fs.writeFileSync(manifestPath, manifest, "utf8");
  console.log("[android-post-init] Patched AndroidManifest.xml");
}

// 2. Patch MainActivity.kt for Android back-button bridge + edge-to-edge inset support
if (fs.existsSync(mainActivityPath)) {
  const activitySource = `package com.dbx.app

import android.os.Bundle
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat

class MainActivity : TauriActivity() {
  private var tauriWebView: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowCompat.setDecorFitsSystemWindows(window, true)

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          val webView = tauriWebView
          if (webView == null) {
            moveTaskToBack(true)
            return
          }
          webView.evaluateJavascript(
            "(function(){try{var e=new CustomEvent('dbx:android-back',{cancelable:true});return !window.dispatchEvent(e);}catch(_){return false;}})()"
          ) { handled ->
            if (handled != "true") {
              runOnUiThread { moveTaskToBack(true) }
            }
          }
        }
      },
    )
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    tauriWebView = webView
  }
}
`;
  fs.writeFileSync(mainActivityPath, activitySource, "utf8");
  console.log("[android-post-init] Patched MainActivity.kt");
}
