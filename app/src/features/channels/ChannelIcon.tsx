import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import type { Channel } from "../../lib/api/catalogue";
import { CATEGORY_INK, CHANNEL_CATEGORY_COLORS, PLATFORM_ICONS } from "../services/catalogueRules";

const SIZE = 44;

/** The icon of a link: the symbol of its platform on the colour of its category. */
export function ChannelIcon({ channel }: { channel: Channel }) {
  return (
    <View
      aria-hidden
      style={[styles.icon, { backgroundColor: CHANNEL_CATEGORY_COLORS[channel.category] }]}
    >
      <Ionicons name={PLATFORM_ICONS[channel.platform]} size={SIZE / 2} color={CATEGORY_INK} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 3,
    alignItems: "center",
    justifyContent: "center",
  },
});
