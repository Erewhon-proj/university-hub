import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { CoverProvider } from "../src/cover/CoverContext";
import { ConnectionMessage } from "../src/features/connection/ConnectionMessage";
import { NewsProvider } from "../src/features/news/NewsContext";
import { UniversityGate } from "../src/features/university/UniversityGate";
import { loadCover } from "../src/lib/storage/coverStorage";
import { deviceStore } from "../src/lib/storage/keyValueStore";
import { loadSettings } from "../src/lib/storage/settingsStorage";
import { loadStoredUniversity } from "../src/lib/storage/universityStorage";
import { useStored } from "../src/lib/storage/useStored";
import { SettingsProvider } from "../src/settings/SettingsContext";
import { fonts } from "../src/theme/fonts";
import { UniversityProvider } from "../src/university/UniversityContext";

// The splash screen stays until the font and the stored settings, cover and university are ready,
// so no text appears in another font first, and the first screen already has the saved theme,
// language, cover and university.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  const settings = useStored(deviceStore, loadSettings);
  const cover = useStored(deviceStore, loadCover);
  const university = useStored(deviceStore, loadStoredUniversity);
  const ready =
    (loaded || error !== null) &&
    settings !== undefined &&
    cover !== undefined &&
    university !== undefined;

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
      <UniversityProvider initial={university} store={deviceStore}>
        <CoverProvider initial={cover} store={deviceStore}>
          <ConnectionMessage>
            <UniversityGate>
              {/* The news are shared by their list and their detail. */}
              <NewsProvider store={deviceStore}>
                <Stack screenOptions={{ headerShown: false }} />
              </NewsProvider>
            </UniversityGate>
          </ConnectionMessage>
        </CoverProvider>
      </UniversityProvider>
    </SettingsProvider>
  );
}
