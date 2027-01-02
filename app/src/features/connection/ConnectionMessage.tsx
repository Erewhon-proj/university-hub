import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PageSheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { useUniversity } from "../../university/UniversityContext";
import { savedAtText } from "../services/savedCopy";
import { useOffline } from "./useOffline";

/**
 * Says that the backend cannot be reached and that the saved data is shown. It opens by itself
 * once for each opening of the app, then from the icon. An answer of the backend closes it.
 * `children` are the pages it covers.
 */
export function ConnectionMessage({ children }: { children: ReactNode }) {
  const { messageOpen } = useUniversity();
  return (
    <>
      {/* The sheet is a part of the page, so on Android the screen reader must be told to skip
          what is behind it. iOS and the web know it from the sheet itself. */}
      <View
        collapsable={false}
        importantForAccessibility={messageOpen ? "no-hide-descendants" : "auto"}
        style={styles.pages}
      >
        {children}
      </View>
      <ConnectionSheet />
    </>
  );
}

/**
 * The message itself, with when the lists of the department were saved, if they are a saved copy.
 * The in-app browser draws it too, since it covers the pages of the app.
 */
export function ConnectionSheet() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { messageOpen, closeMessage } = useUniversity();
  const { savedAt, retry } = useOffline();
  const [retrying, setRetrying] = useState(false);

  async function retryAll() {
    setRetrying(true);
    await retry();
    setRetrying(false);
  }

  return (
    <PageSheet visible={messageOpen} onClose={closeMessage}>
      <SheetTitle text={texts.connection.unreachable} />
      <Text style={[styles.text, { color: colors.muted }]}>{texts.connection.savedData}</Text>
      {savedAt !== null && (
        <Text style={[styles.text, { color: colors.muted }]}>
          {texts.connection.savedAt(savedAtText(savedAt))}
        </Text>
      )}
      <SheetButton label={texts.connection.ok} primary onPress={closeMessage} />
      <SheetButton
        label={retrying ? texts.common.loading : texts.dataSource.retry}
        disabled={retrying}
        onPress={() => void retryAll()}
      />
    </PageSheet>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1 },
  text: { fontFamily: fontFamily.regular, fontSize: 15, marginBottom: 6 },
});
