import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import type { ServiceView } from "../../lib/storage/catalogueStorage";
import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { useGrow, useNativeDriver } from "../../ui/animation";
import { PressableScale } from "../../ui/PressableScale";

const VIEWS = ["list", "grid"] as const satisfies readonly ServiceView[];

const VIEW_ICONS = { list: "list-outline", grid: "grid-outline" } as const;

const ICON_SIZE = 20;
const PADDING = 6;
const GAP = 4;
/** The side of each button, so the highlight knows how far to slide. */
const BUTTON_SIZE = ICON_SIZE + 2 * PADDING;

type ViewSwitchProps = { view: ServiceView; onChange: (view: ServiceView) => void };

/**
 * The two buttons that show the services as a list or a grid. The highlight slides from one to
 * the other, as in the bar, and the icon chosen grows a little. They are a choice and not tabs:
 * the only tabs of a page are those of the bar.
 */
export function ViewSwitch({ view, onChange }: ViewSwitchProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const [left] = useState(() => new Animated.Value(VIEWS.indexOf(view) * (BUTTON_SIZE + GAP)));
  useEffect(() => {
    Animated.spring(left, {
      toValue: VIEWS.indexOf(view) * (BUTTON_SIZE + GAP),
      useNativeDriver,
      bounciness: 6,
      speed: 14,
    }).start();
  }, [left, view]);
  return (
    <View role="radiogroup" aria-label={texts.services.view} style={styles.views}>
      <Animated.View
        aria-hidden
        style={[
          styles.highlight,
          { backgroundColor: colors.activeBackground, transform: [{ translateX: left }] },
        ]}
      />
      {VIEWS.map((option) => (
        <ViewButton
          key={option}
          option={option}
          active={option === view}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

type ViewButtonProps = { option: ServiceView; active: boolean; onPress: () => void };

function ViewButton({ option, active, onPress }: ViewButtonProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const scale = useGrow(active);
  return (
    <PressableScale
      role="radio"
      aria-label={texts.services.views[option]}
      aria-checked={active}
      onPress={onPress}
      style={styles.button}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={VIEW_ICONS[option]}
          size={ICON_SIZE}
          color={active ? colors.activeTint : colors.muted}
          aria-hidden
        />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  views: { flexDirection: "row", gap: GAP },
  highlight: {
    position: "absolute",
    top: 0,
    left: 0,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: 10,
  },
  button: { padding: PADDING, borderRadius: 10 },
});
