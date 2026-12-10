/**
 * How titles and the player open: in dialogs over the library, or as full-screen views.
 * `auto` picks dialogs on desktop browsers and full-screen views everywhere else.
 */
export type LayoutPreference = 'auto' | 'fullscreen' | 'dialogs';

export const layoutPreferences: readonly LayoutPreference[] = ['auto', 'fullscreen', 'dialogs'];

// Phones, tablets, TV boxes and smart TVs. TV browsers often claim to be a phone
// (Android TV boxes often send "Android 14; ... Mobile Safari"), so `Android` alone is enough.
const NON_DESKTOP_AGENT =
  /Android|iPhone|iPad|iPod|Mobile|\bTV\b|SmartTV|SMART-TV|CrKey|BRAVIA|Tizen|Web0S|webOS|NetCast|HbbTV|Viera|Roku/i;
// Amazon Fire TV model codes, such as AFTMM or AFTT. Case matters: in lower case,
// "aft" followed by a letter is ordinary text.
const FIRE_TV_MODEL = /\bAFT[A-Z]/;

export function isDesktopBrowser(userAgent: string, maxTouchPoints = 0): boolean {
  if (NON_DESKTOP_AGENT.test(userAgent) || FIRE_TV_MODEL.test(userAgent)) {
    return false;
  }

  // iPadOS reports itself as a Mac; a Mac with a touch screen is an iPad.
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) {
    return false;
  }

  return true;
}

export function parseLayoutPreference(value: unknown): LayoutPreference {
  return layoutPreferences.includes(value as LayoutPreference)
    ? (value as LayoutPreference)
    : 'auto';
}

export function usesFullScreenLayout(
  preference: LayoutPreference,
  desktopBrowser: boolean,
): boolean {
  if (preference === 'auto') {
    return !desktopBrowser;
  }

  return preference === 'fullscreen';
}
