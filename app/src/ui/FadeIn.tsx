import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";

import { useNativeDriver } from "./animation";

/** How long the content takes to appear, in milliseconds. */
const FADE_DURATION = 220;

/** How far below its place the content starts, in points. */
const RISE = 8;

type FadeInProps = { children: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Content that fades in and rises a little into its place when it appears. Give it a `key` that
 * changes to play it again, as when a list shows another view.
 */
export function FadeIn({ children, style }: FadeInProps) {
  const [shown] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: FADE_DURATION,
      easing: Easing.out(Easing.quad),
      useNativeDriver,
    }).start();
  }, [shown]);
  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] });
  return (
    <Animated.View style={[style, { opacity: shown, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
