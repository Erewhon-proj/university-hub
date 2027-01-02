import { useState } from "react";
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useNativeDriver } from "./animation";

/** How small a button gets while a finger presses it. */
const PRESSED_SCALE = 0.95;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
};

/**
 * A `Pressable` that shrinks a little while it is pressed and springs back when it is let go, so
 * every tap is felt. It takes the same props, and passes its press events on.
 */
export function PressableScale({ style, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const [scale] = useState(() => new Animated.Value(1));

  function springTo(toValue: number) {
    Animated.spring(scale, { toValue, useNativeDriver, speed: 40, bounciness: 6 }).start();
  }

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event: GestureResponderEvent) => {
        springTo(PRESSED_SCALE);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        springTo(1);
        onPressOut?.(event);
      }}
      style={[style, { transform: [{ scale }] }]}
    />
  );
}
