import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { coverHeight } from "../../cover/cover";
import { useCover } from "../../cover/CoverContext";
import { CoverPicture } from "../../cover/CoverPicture";
import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { ProfileButton } from "../../ui/ProfileButton";
import { Screen } from "../../ui/Screen";
import { CoverSheet } from "../cover/CoverSheet";
import { InfoShortcut } from "../info/InfoShortcut";
import { UniversitySwitcher } from "../university/UniversitySwitcher";

export function HomeScreen() {
  const texts = useTexts();
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <Screen
      title={texts.tabs.home}
      heading={<UniversitySwitcher />}
      action={<ProfileButton />}
      cover={<HomeCover onChange={() => setSheetOpen(true)} />}
    >
      <InfoShortcut />
      <CoverSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </Screen>
  );
}

/** The chosen cover, with a round button in its corner that opens the cover choices. */
function HomeCover({ onChange }: { onChange: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { cover } = useCover();
  // The cover spans the whole width of the screen.
  const screen = useWindowDimensions();
  return (
    <View>
      <CoverPicture
        cover={cover}
        height={coverHeight(screen.width, screen.height)}
        style={styles.picture}
      />
      <Pressable
        role="button"
        aria-label={texts.cover.change}
        onPress={onChange}
        style={[styles.change, { backgroundColor: colors.overlay }]}
      >
        <Ionicons name="image-outline" size={20} color={colors.ink} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  change: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
