import { useEffect, useState } from "react";
import { Animated, Platform, type GestureResponderEvent } from "react-native";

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

/** How small an element gets while a finger presses it. */
export const PRESSED_SCALE = 0.95;

type PressHandler = ((event: GestureResponderEvent) => void) | null | undefined;

/**
 * The shrink of an element while a finger presses it, and the spring back when it is let go, so
 * every tap is felt. Returns the value to put in a `scale` transform, and the press handlers for
 * the `Pressable` that is pressed, which call the ones given after the animation starts. The
 * scaled element can be the `Pressable` itself or a card around it.
 */
export function usePressScale(
  onPressIn?: PressHandler,
  onPressOut?: PressHandler,
): {
  scale: Animated.Value;
  onPressIn: (event: GestureResponderEvent) => void;
  onPressOut: (event: GestureResponderEvent) => void;
} {
  const [scale] = useState(() => new Animated.Value(1));
  function springTo(toValue: number) {
    Animated.spring(scale, { toValue, useNativeDriver, speed: 40, bounciness: 6 }).start();
  }
  return {
    scale,
    onPressIn: (event) => {
      springTo(PRESSED_SCALE);
      onPressIn?.(event);
    },
    onPressOut: (event) => {
      springTo(1);
      onPressOut?.(event);
    },
  };
}
