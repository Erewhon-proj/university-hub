import { Ionicons } from "@expo/vector-icons";
import { StyleSheet } from "react-native";

import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { useUniversity } from "../../university/UniversityContext";
import { useOffline } from "./useOffline";
import { PressableScale } from "../../ui/PressableScale";

/**
 * The icon shown on every screen, and in the in-app browser, while a backend cannot be reached and
 * saved data may be shown. It opens the message.
 */
export function ConnectionBadge() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { openMessage } = useUniversity();
  const { offline } = useOffline();
  if (!offline) {
    return null;
  }
  return (
    <PressableScale
      role="button"
      aria-label={texts.connection.unreachable}
      onPress={openMessage}
      style={[styles.badge, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <Ionicons name="cloud-offline-outline" size={22} color={colors.ink} aria-hidden />
    </PressableScale>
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
