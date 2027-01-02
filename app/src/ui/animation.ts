import { useEffect, useState } from "react";
import { Animated, Platform } from "react-native";

// The web has no native animation driver: there the animations run in JavaScript.
export const useNativeDriver = Platform.OS !== "web";

/** How much larger the icon of the open tab grows. */
const GROWN = 1.15;

/**
 * The scale of an icon that grows while `on`, as the icon of the open tab, and shrinks back when
 * it is not. It springs, so it moves while the highlight slides to it.
 */
export function useGrow(on: boolean): Animated.Value {
  const [scale] = useState(() => new Animated.Value(on ? GROWN : 1));
  useEffect(() => {
    Animated.spring(scale, {
      toValue: on ? GROWN : 1,
      useNativeDriver,
      bounciness: 10,
      speed: 12,
    }).start();
  }, [on, scale]);
  return scale;
}

/**
 * The pop of a star or a toggle when it is pressed: it grows and springs back. Returns the value
 * to put in a `scale` transform, and the function that runs the pop.
 */
export function usePop(): { scale: Animated.Value; pop: () => void } {
  const [scale] = useState(() => new Animated.Value(1));
  function pop() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.35, duration: 110, useNativeDriver }),
      Animated.spring(scale, { toValue: 1, useNativeDriver, bounciness: 12 }),
    ]).start();
  }
  return { scale, pop };
}
