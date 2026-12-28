import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { CoverProvider } from "../src/cover/CoverContext";
import { loadCover } from "../src/lib/storage/coverStorage";
import { deviceStore } from "../src/lib/storage/keyValueStore";
import { loadSettings } from "../src/lib/storage/settingsStorage";
import { useStored } from "../src/lib/storage/useStored";
import { SettingsProvider } from "../src/settings/SettingsContext";
import { fonts } from "../src/theme/fonts";

// The splash screen stays until the font, the stored settings and the stored cover are ready, so
// no text appears in another font first, and the first screen already has the saved theme,
// language and cover.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  const settings = useStored(deviceStore, loadSettings);
  const cover = useStored(deviceStore, loadCover);
  const ready = (loaded || error !== null) && settings !== null && cover !== null;

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }
  return (
    <SettingsProvider initial={settings} store={deviceStore}>
      <CoverProvider initial={cover} store={deviceStore}>
        <Stack screenOptions={{ headerShown: false }} />
      </CoverProvider>
    </SettingsProvider>
  );
}
