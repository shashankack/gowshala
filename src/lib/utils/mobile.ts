/** True for phones. False for desktop, tablets, and common DevTools spoofs. */

const MOBILE_UA =
  /Android.+Mobile|iPhone|iPod|webOS|BlackBerry|IEMobile|Opera Mini|Mobile(?:\s+Safari)?|Windows Phone/i;

const TABLET_UA = /iPad|Tablet|Kindle|Silk|PlayBook|Android(?!.*Mobile)/i;

const DESKTOP_PLATFORM =
  /^(Win32|Win64|Windows|MacIntel|Linux x86_64|Linux i686|Linux amd64|x86_64)$/i;

export function isMobileUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  if (TABLET_UA.test(ua) && !/iPhone|iPod/.test(ua)) return false;
  return MOBILE_UA.test(ua);
}

/**
 * Client-side: reject resized desktop windows and DevTools device mode.
 * DevTools often spoofs a mobile UA while platform stays Win32/MacIntel.
 */
export function isRealMobileClient(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";

  if (!isMobileUserAgent(ua)) return false;
  if (TABLET_UA.test(ua)) return false;

  // Desktop OS platform + "mobile" UA ≈ browser device emulation
  if (DESKTOP_PLATFORM.test(platform)) {
    return false;
  }

  // Extra: huge physical screen with tiny viewport ≈ emulation / docked DevTools
  if (typeof window !== "undefined") {
    const screenMin = Math.min(window.screen.width, window.screen.height);
    const viewMax = Math.max(window.innerWidth, window.innerHeight);
    if (screenMin >= 900 && viewMax <= 850) {
      return false;
    }
  }

  return true;
}
