import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { useUniversity } from "../../university/UniversityContext";

/** The icon shown on every tab while the backend cannot be reached. It opens the message. */
export function ConnectionBadge() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { connection, openMessage } = useUniversity();
  if (connection !== "unreachable") {
    return null;
  }
  return (
    <Pressable
      role="button"
      aria-label={texts.connection.unreachable}
      onPress={openMessage}
      style={[styles.badge, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <Ionicons name="cloud-offline-outline" size={22} color={colors.ink} aria-hidden />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
