import { useMemo } from 'react';
import { useLocalStorage } from 'usehooks-ts';
import {
  isDesktopBrowser,
  parseLayoutPreference,
  usesFullScreenLayout,
  type LayoutPreference,
} from '@/lib/layoutMode';

/** Kept per device: a TV box and a desktop can use different layouts for the same account. */
export const LAYOUT_PREFERENCE_KEY = 'catalogue-layout';

export function useLayoutMode() {
  const [preference, setPreference] = useLocalStorage<LayoutPreference>(
    LAYOUT_PREFERENCE_KEY,
    'auto',
    {
      serializer: (value) => value,
      deserializer: parseLayoutPreference,
    },
  );
  const desktopBrowser = useMemo(
    () => isDesktopBrowser(navigator.userAgent, navigator.maxTouchPoints),
    [],
  );

  return {
    preference,
    setPreference,
    desktopBrowser,
    fullScreen: usesFullScreenLayout(preference, desktopBrowser),
  };
}
