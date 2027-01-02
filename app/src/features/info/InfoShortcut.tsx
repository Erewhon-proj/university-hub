import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { PressableScale } from "../../ui/PressableScale";

/** The card of Home that opens the contacts of the chosen department. */
export function InfoShortcut() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { language } = useSettings();
  const { university, department } = useUniversity();
  if (university === null || department === null) {
    return null;
  }
  const departmentName = localizedText(department.name, language, university.language);
  return (
    <Link href="/info" asChild>
      <PressableScale
        role="link"
        aria-label={`${texts.info.title}, ${departmentName}`}
        // Link passes the style on to the Pressable, and it accepts only one style object.
        style={StyleSheet.flatten([styles.card, { backgroundColor: colors.surface }])}
      >
        <Ionicons name="call-outline" size={24} color={colors.activeTint} aria-hidden />
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.ink }]}>{texts.info.title}</Text>
          <Text style={[styles.department, { color: colors.muted }]}>{departmentName}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} aria-hidden />
      </PressableScale>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 16, padding: 16 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.semiBold, fontSize: 17 },
  department: { fontFamily: fontFamily.regular, fontSize: 14 },
});
