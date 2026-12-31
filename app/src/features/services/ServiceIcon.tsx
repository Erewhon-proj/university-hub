import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import type { Service } from "../../lib/api/catalogue";
import { useTheme } from "../../theme/useTheme";
import { CATEGORY_COLORS, CATEGORY_INK, KIND_BADGES, serviceIcon } from "./catalogueRules";

/**
 * Logos are drawn for a light background, as the icons of apps are, so a logo stands on white
 * in both themes; a transparent one would vanish on a dark colour.
 */
export const LOGO_BACKGROUND = "#ffffff";

type ServiceIconProps = {
  service: Service;
  /** Draws a lock in place of the badge, for a service that needs a higher access. */
  locked: boolean;
  size?: number;
  /** The size of the symbol, half of `size` unless given: the bar matches its other icons. */
  glyphSize?: number;
};

/**
 * The large icon of a service: its official logo on white when it has one, else its symbol on the
 * colour of its category, with the badge of its kind, or a lock, at its corner. A logo that does not load
 * gives way to the symbol.
 */
export function ServiceIcon({
  service,
  locked,
  size = 48,
  glyphSize = size / 2,
}: ServiceIconProps) {
  const { colors } = useTheme();
  const badge = Math.round(size * 0.45);
  const [logoFailed, setLogoFailed] = useState(false);
  const logo = service.logo === null || logoFailed ? null : service.logo;
  return (
    <View
      aria-hidden
      testID="service-icon"
      style={[
        styles.icon,
        {
          width: size,
          height: size,
          borderRadius: size / 3,
          backgroundColor: logo === null ? CATEGORY_COLORS[service.category] : LOGO_BACKGROUND,
        },
      ]}
    >
      {logo === null ? (
        <Ionicons name={serviceIcon(service)} size={glyphSize} color={CATEGORY_INK} />
      ) : (
        <Image
          // The icon is hidden from screen readers, so tests find the logo by this id.
          testID="service-logo"
          source={{ uri: logo }}
          onError={() => setLogoFailed(true)}
          style={{ width: size, height: size, borderRadius: size / 3 }}
        />
      )}
      <View
        style={[
          styles.badge,
          {
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            backgroundColor: colors.background,
            borderColor: colors.line,
          },
        ]}
      >
        <Ionicons
          name={locked ? "lock-closed" : KIND_BADGES[service.kind]}
          size={Math.round(badge * 0.55)}
          color={colors.ink}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
