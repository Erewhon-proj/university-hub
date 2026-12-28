import { StyleSheet, Text, View } from "react-native";

import { ACCESS_LEVELS, type AccessLevel } from "../../settings/settings";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

type LevelBarProps = { level: AccessLevel };

/** The three steps Ospite, Verificato and Ufficiale, filled up to the current level. */
export function LevelBar({ level }: LevelBarProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const reached = ACCESS_LEVELS.indexOf(level);
  return (
    <View style={styles.bar}>
      {ACCESS_LEVELS.map((step, index) => (
        <View key={step} style={styles.step}>
          <View
            style={[
              styles.segment,
              { backgroundColor: index <= reached ? colors.ink : colors.line },
            ]}
          />
          <Text style={[styles.label, { color: colors.ink }]}>
            {texts.profile.levels[step].short}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", gap: 6 },
  step: { flex: 1, alignItems: "center", gap: 6 },
  segment: { alignSelf: "stretch", height: 6, borderRadius: 3 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 13 },
});
