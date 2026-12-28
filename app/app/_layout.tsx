import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { deviceStore } from "../src/lib/storage/keyValueStore";
import { SettingsProvider } from "../src/settings/SettingsContext";
import { useStoredSettings } from "../src/settings/useStoredSettings";
import { fonts } from "../src/theme/fonts";

// The splash screen stays until the font and the stored settings are ready, so no text
// appears in another font first, and the first screen already has the saved theme and
// language.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  const settings = useStoredSettings(deviceStore);
  const ready = (loaded || error !== null) && settings !== null;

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
      <Stack screenOptions={{ headerShown: false }} />
    </SettingsProvider>
  );
}
