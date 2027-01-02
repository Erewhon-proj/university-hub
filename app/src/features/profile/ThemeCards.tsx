import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { THEME_CHOICES, type ThemeChoice } from "../../settings/settings";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { mattina, notte, type Theme } from "../../theme/themes";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

/** The themes each card previews: Automatico shows both, half and half. */
const PREVIEWS: Record<ThemeChoice, readonly Theme[]> = {
  automatic: [mattina, notte],
  mattina: [mattina],
  notte: [notte],
};

/** The theme cards of "Aspetto": each shows the colours of its theme, the chosen one is marked. */
export function ThemeCards() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { settings, updateSettings } = useSettings();
  return (
    <View role="radiogroup" aria-label={texts.profile.appearance} style={styles.row}>
      {THEME_CHOICES.map((choice) => {
        const checked = settings.theme === choice;
        return (
          <PressableScale
            key={choice}
            role="radio"
            aria-checked={checked}
            aria-label={texts.profile.themes[choice]}
            onPress={() => updateSettings({ theme: choice })}
            style={styles.card}
          >
            <View
              style={[
                styles.preview,
                { borderColor: checked ? colors.activeTint : colors.line },
                checked && styles.previewChecked,
              ]}
            >
              {PREVIEWS[choice].map((theme) => (
                <View
                  key={theme.name}
                  style={[styles.half, { backgroundColor: theme.colors.background }]}
                >
                  <View
                    style={[styles.stripe, { backgroundColor: theme.colors.activeBackground }]}
                  />
                  <View style={[styles.stripe, { backgroundColor: theme.colors.surface }]} />
                </View>
              ))}
            </View>
            <Text
              style={[
                styles.label,
                { color: checked ? colors.activeTint : colors.ink },
                checked && styles.labelChecked,
              ]}
            >
              {texts.profile.themes[choice]}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  card: { flex: 1, alignItems: "center", gap: 6 },
  preview: {
    alignSelf: "stretch",
    height: 96,
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  previewChecked: { borderWidth: 2 },
  half: { flex: 1, justifyContent: "flex-end", padding: 8, gap: 6 },
  stripe: { height: 18, borderRadius: 6 },
  label: { fontFamily: fontFamily.regular, fontSize: 14 },
  labelChecked: { fontFamily: fontFamily.semiBold },
});
