import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useTheme } from "../../theme/useTheme";
import { useGrow, useNativeDriver } from "../../ui/animation";
import { PressableScale } from "../../ui/PressableScale";
import type { IconName } from "./catalogueRules";

const ICON_SIZE = 20;
const PADDING = 6;
const GAP = 4;
/** The side of each button, so the highlight knows how far to slide. */
const BUTTON_SIZE = ICON_SIZE + 2 * PADDING;

type ViewSwitchProps<V extends string> = {
  /** The views, in the order of their buttons. */
  views: readonly V[];
  icons: Record<V, IconName>;
  /** The name of each view, read by a screen reader. */
  labels: Record<V, string>;
  /** The name of the whole choice. */
  label: string;
  view: V;
  onChange: (view: V) => void;
};

/**
 * The buttons that show a page in one of its views, such as the services as a list or a grid. The
 * highlight slides from one to the other, as in the bar, and the icon chosen grows a little. They
 * are a choice and not tabs: the only tabs of a page are those of the bar.
 */
export function ViewSwitch<V extends string>({
  views,
  icons,
  labels,
  label,
  view,
  onChange,
}: ViewSwitchProps<V>) {
  const { colors } = useTheme();
  const [left] = useState(() => new Animated.Value(offsetOf(views.indexOf(view))));
  useEffect(() => {
    Animated.spring(left, {
      toValue: offsetOf(views.indexOf(view)),
      useNativeDriver,
      bounciness: 6,
      speed: 14,
    }).start();
  }, [left, view, views]);
  return (
    <View role="radiogroup" aria-label={label} style={styles.views}>
      <Animated.View
        aria-hidden
        style={[
          styles.highlight,
          { backgroundColor: colors.activeBackground, transform: [{ translateX: left }] },
        ]}
      />
      {views.map((option) => (
        <ViewButton
          key={option}
          icon={icons[option]}
          label={labels[option]}
          active={option === view}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

/** How far the highlight slides to reach the button at `index`. */
function offsetOf(index: number): number {
  return index * (BUTTON_SIZE + GAP);
}

type ViewButtonProps = { icon: IconName; label: string; active: boolean; onPress: () => void };

function ViewButton({ icon, label, active, onPress }: ViewButtonProps) {
  const { colors } = useTheme();
  const scale = useGrow(active);
  return (
    <PressableScale
      role="radio"
      aria-label={label}
      aria-checked={active}
      onPress={onPress}
      style={styles.button}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={icon}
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
