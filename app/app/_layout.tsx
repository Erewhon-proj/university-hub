import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { CoverProvider } from "../src/cover/CoverContext";
import { ConnectionMessage } from "../src/features/connection/ConnectionMessage";
import { NewsProvider } from "../src/features/news/NewsContext";
import { OpenerProvider } from "../src/features/opening/OpenerContext";
import { CatalogueProvider } from "../src/features/services/CatalogueContext";
import { SpottedProvider } from "../src/features/spotted/SpottedContext";
import { UniversityGate } from "../src/features/university/UniversityGate";
import { loadStoredCatalogue } from "../src/lib/storage/catalogueStorage";
import { loadCover } from "../src/lib/storage/coverStorage";
import { deviceStore } from "../src/lib/storage/keyValueStore";
import { loadSettings } from "../src/lib/storage/settingsStorage";
import { loadSubjectLists } from "../src/lib/storage/subjectStorage";
import { loadStoredUniversity } from "../src/lib/storage/universityStorage";
import { useStored } from "../src/lib/storage/useStored";
import { BrowserAppBar } from "../src/navigation/BrowserAppBar";
import { SettingsProvider } from "../src/settings/SettingsContext";
import { SubjectsProvider } from "../src/subjects/SubjectsContext";
import { fonts } from "../src/theme/fonts";
import { UniversityProvider } from "../src/university/UniversityContext";

// The splash screen stays until the font and the stored settings, cover, university, catalogue and
// subjects are ready, so no text appears in another font first, and the first screen already has
// the saved theme, language, cover, university, favourites, bar and subjects.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  const settings = useStored(deviceStore, loadSettings);
  const cover = useStored(deviceStore, loadCover);
  const university = useStored(deviceStore, loadStoredUniversity);
  const catalogue = useStored(deviceStore, loadStoredCatalogue);
  const subjects = useStored(deviceStore, loadSubjectLists);
  const ready =
    (loaded || error !== null) &&
    settings !== undefined &&
    cover !== undefined &&
    university !== undefined &&
    catalogue !== undefined &&
    subjects !== undefined;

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
        <CatalogueProvider initial={catalogue} store={deviceStore}>
          <SubjectsProvider initial={subjects} store={deviceStore}>
            <CoverProvider initial={cover} store={deviceStore}>
              <ConnectionMessage>
                <UniversityGate>
                  {/* The news are shared by their list and their detail. */}
                  <NewsProvider store={deviceStore}>
                    {/* The Spotted page and the marks of the posts seen, read once from the device. */}
                    <SpottedProvider store={deviceStore}>
                      <OpenerProvider
                        appBar={(openTab, serviceId) => (
                          <BrowserAppBar openTab={openTab} serviceId={serviceId} />
                        )}
                      >
                        <Stack screenOptions={{ headerShown: false }} />
                      </OpenerProvider>
                    </SpottedProvider>
                  </NewsProvider>
                </UniversityGate>
              </ConnectionMessage>
            </CoverProvider>
          </SubjectsProvider>
        </CatalogueProvider>
      </UniversityProvider>
    </SettingsProvider>
  );
}
