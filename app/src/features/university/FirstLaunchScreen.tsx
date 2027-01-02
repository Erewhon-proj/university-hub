import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

/** The page that welcomes the student and holds the choice, before the app itself. */
export function FirstLaunchScreen({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <LanguageButton />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
          {texts.university.firstLaunch.title}
        </Text>
        <Text style={[styles.text, { color: colors.muted }]}>
          {texts.university.firstLaunch.text}
        </Text>
        <View style={styles.choice}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Switches between the two languages. It shows the one it switches to. */
function LanguageButton() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { language, updateSettings } = useSettings();
  const other = language === "it" ? "en" : "it";
  return (
    <PressableScale
      role="button"
      onPress={() => updateSettings({ language: other })}
      style={[styles.language, { borderColor: colors.line }]}
    >
      <Text style={[styles.languageText, { color: colors.ink }]}>
        {texts.profile.languageNames[other]}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 10, width: "100%", maxWidth: 560, alignSelf: "center" },
  language: {
    alignSelf: "flex-end",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  languageText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  title: { fontFamily: fontFamily.bold, fontSize: 34 },
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
  choice: { gap: 14, marginTop: 12 },
});
