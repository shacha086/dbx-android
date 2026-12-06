import { describe, expect, it } from "vitest";
import { isAndroidTauriRuntime, isDesktopTauriRuntime, isMobileTauriRuntime } from "../mobileRuntime";

const ANDROID_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36";
const DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";

describe("mobileRuntime", () => {
  it("classifies Android Tauri as mobile and not desktop", () => {
    const tauriGlobal = { __TAURI_INTERNALS__: {} };
    expect(isAndroidTauriRuntime(tauriGlobal, ANDROID_UA)).toBe(true);
    expect(isMobileTauriRuntime(tauriGlobal, ANDROID_UA)).toBe(true);
    expect(isDesktopTauriRuntime(tauriGlobal, ANDROID_UA)).toBe(false);
  });

  it("classifies desktop Tauri as desktop and not mobile", () => {
    const tauriGlobal = { __TAURI_INTERNALS__: {} };
    expect(isAndroidTauriRuntime(tauriGlobal, DESKTOP_UA)).toBe(false);
    expect(isMobileTauriRuntime(tauriGlobal, DESKTOP_UA)).toBe(false);
    expect(isDesktopTauriRuntime(tauriGlobal, DESKTOP_UA)).toBe(true);
  });

  it("returns false for all Tauri checks in a plain web browser", () => {
    expect(isAndroidTauriRuntime({}, ANDROID_UA)).toBe(false);
    expect(isMobileTauriRuntime({}, ANDROID_UA)).toBe(false);
    expect(isDesktopTauriRuntime({}, DESKTOP_UA)).toBe(false);
  });
});
