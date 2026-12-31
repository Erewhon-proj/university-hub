import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

import { useNativeDriver } from "./animation";

/** How far below its place the content waits, in points: past the foot of the screen. */
const TRAVEL = 160;

/** How long the content takes to go down, in milliseconds. */
const LEAVE_MS = 200;

type SlideUpProps = { shown: boolean; children: ReactNode };

/**
 * Content over the foot of the screen that rises into place when shown and sinks away when
 * hidden. It leaves the page only once it is out of sight.
 */
export function SlideUp({ shown, children }: SlideUpProps) {
  const [offset] = useState(() => new Animated.Value(TRAVEL));
  const [away, setAway] = useState(!shown);
  // Shown again: it is drawn at once, below the screen, and the effect lifts it.
  if (shown && away) {
    setAway(false);
  }

  useEffect(() => {
    if (shown) {
      Animated.spring(offset, { toValue: 0, useNativeDriver, bounciness: 5, speed: 14 }).start();
      return;
    }
    Animated.timing(offset, {
      toValue: TRAVEL,
      duration: LEAVE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver,
    }).start(({ finished }) => {
      if (finished) {
        setAway(true);
      }
    });
  }, [shown, offset]);

  if (away) {
    return null;
  }
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { transform: [{ translateY: offset }] }]}
    >
      {children}
    </Animated.View>
  );
}
