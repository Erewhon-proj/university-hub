import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PageSheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { useUniversity } from "../../university/UniversityContext";

/**
 * Says that the backend cannot be reached and that the saved data is shown. It opens by itself
 * once for each opening of the app, then from the icon. An answer of the backend closes it.
 * `children` are the pages it covers.
 */
export function ConnectionMessage({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { messageOpen, closeMessage, refresh } = useUniversity();
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    setRetrying(true);
    await refresh();
    setRetrying(false);
  }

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
      <PageSheet visible={messageOpen} onClose={closeMessage}>
        <SheetTitle text={texts.connection.unreachable} />
        <Text style={[styles.text, { color: colors.muted }]}>{texts.connection.savedData}</Text>
        <SheetButton label={texts.connection.ok} primary onPress={closeMessage} />
        <SheetButton
          label={retrying ? texts.common.loading : texts.dataSource.retry}
          disabled={retrying}
          onPress={() => void retry()}
        />
      </PageSheet>
    </>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1 },
  text: { fontFamily: fontFamily.regular, fontSize: 15, marginBottom: 6 },
});
