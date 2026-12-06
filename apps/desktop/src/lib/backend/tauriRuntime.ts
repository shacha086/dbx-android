export function isTauriRuntime(globalObject: Record<string, unknown> = globalThis as Record<string, unknown>): boolean {
  return Boolean(globalObject.__TAURI_INTERNALS__ || globalObject.__TAURI__);
}

export function isAndroidUserAgent(userAgent: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Android/i.test(userAgent);
}

export function isMobileUserAgent(userAgent: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Android|iPhone|iPad|iPod/i.test(userAgent);
}

export function isAndroidTauriRuntime(
  globalObject: Record<string, unknown> = globalThis as Record<string, unknown>,
  userAgent?: string,
): boolean {
  return isTauriRuntime(globalObject) && isAndroidUserAgent(userAgent);
}

export function isMobileTauriRuntime(
  globalObject: Record<string, unknown> = globalThis as Record<string, unknown>,
  userAgent?: string,
): boolean {
  return isTauriRuntime(globalObject) && isMobileUserAgent(userAgent);
}

export function isDesktopTauriRuntime(
  globalObject: Record<string, unknown> = globalThis as Record<string, unknown>,
  userAgent?: string,
): boolean {
  return isTauriRuntime(globalObject) && !isMobileUserAgent(userAgent);
}
