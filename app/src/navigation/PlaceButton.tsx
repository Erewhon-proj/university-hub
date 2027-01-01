import { Animated, StyleSheet, Text } from "react-native";

import type { Service } from "../lib/api/catalogue";
import { ServiceIcon } from "../features/services/ServiceIcon";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { useGrow } from "../ui/animation";
import { PressableScale } from "../ui/PressableScale";

type PlaceButtonProps = {
  service: Service;
  name: string;
  locked: boolean;
  /** Whether it is on screen, as in the in-app browser: the bar draws its pill under it. */
  open?: boolean;
  onPress: () => void;
};

/**
 * A favourite service in the bar, which opens it as Services does. Its icon carries the badge of
 * its kind, so the bar tells a web app from Telegram. It is a button and not a tab: it opens
 * no page of the app.
 */
export function PlaceButton({ service, name, locked, open = false, onPress }: PlaceButtonProps) {
  const { colors } = useTheme();
  const scale = useGrow(open);
  return (
    <PressableScale
      role="button"
      aria-label={name}
      aria-selected={open}
      onPress={onPress}
      style={styles.place}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <ServiceIcon
          service={service}
          locked={locked}
          size={BAR_ICON_SIZE}
          glyphSize={BAR_GLYPH_SIZE}
        />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.label, { color: colors.muted }]}>
        {name}
      </Text>
    </PressableScale>
  );
}

/** The size of the symbols of the bar, the same for Home, a module and a favourite. */
export const BAR_GLYPH_SIZE = 24;

/** The coloured square around the symbol of a service in the bar. */
export const BAR_ICON_SIZE = 34;

const styles = StyleSheet.create({
  place: { flex: 1, alignItems: "center", paddingVertical: 4, borderRadius: 22, gap: 2 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 12 },
});
