import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { UniversitySheet } from "./UniversitySheet";
import { PressableScale } from "../../ui/PressableScale";

/** The pill at the top of Home: where the student studies. Pressing it opens the choice. */
export function UniversitySwitcher() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { language } = useSettings();
  const { university, department } = useUniversity();
  const [open, setOpen] = useState(false);
  const name = university?.shortName ?? texts.university.none;
  const departmentName =
    university && department && localizedText(department.name, language, university.language);
  const parts = [texts.university.switch, name, departmentName];

  return (
    <>
      <PressableScale
        role="button"
        aria-label={parts.filter((part) => part !== null).join(", ")}
        onPress={() => setOpen(true)}
        style={[styles.pill, { backgroundColor: colors.overlay }]}
      >
        <View style={styles.names}>
          <Text style={[styles.university, { color: colors.ink }]}>{name}</Text>
          {departmentName !== null && (
            <Text numberOfLines={2} style={[styles.department, { color: colors.ink }]}>
              {departmentName}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.ink} aria-hidden />
      </PressableScale>
      <UniversitySheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    maxWidth: "100%",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  names: { flexShrink: 1 },
  university: { fontFamily: fontFamily.bold, fontSize: 18 },
  department: { fontFamily: fontFamily.regular, fontSize: 13 },
});
