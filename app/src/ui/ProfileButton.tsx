import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { StyleSheet } from "react-native";

import { useTexts } from "../texts";
import { useTheme } from "../theme/useTheme";
import { PressableScale } from "./PressableScale";

/** The round avatar at the top right of every main page, which opens the profile, as in the prototype. */
export function ProfileButton() {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <Link href="/profile" asChild>
      <PressableScale
        role="link"
        aria-label={texts.profile.open}
        // Link passes the style on to the Pressable, and it accepts only one style object.
        style={StyleSheet.flatten([
          styles.button,
          { backgroundColor: colors.surface, borderColor: colors.line },
        ])}
      >
        <Ionicons name="person-outline" size={22} color={colors.activeTint} aria-hidden />
      </PressableScale>
    </Link>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
