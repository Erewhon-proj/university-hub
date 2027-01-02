import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, StyleSheet } from "react-native";

import {
  BAR_GAP,
  buttonLeft,
  buttonWidth,
  pageLeft,
  placeLeft,
  type OpenButton,
} from "../features/services/bar";
import { useNativeDriver } from "../ui/animation";

type Zones = {
  /** How many fixed tabs the fixed zone holds, and how wide it is. */
  fixedCount: number;
  fixedWidth: number;
  /** How wide one page of places is. */
  pageWidth: number;
  /** Where the strip of pages sits: it moves with the finger and between pages. */
  position: Animated.Value;
};

/**
 * Where the pill of `open` sits in the row of buttons: `base`, plus the place of the strip when
 * `attached` is 1, so the pill under a place moves with it.
 */
export function pillTarget(
  open: OpenButton,
  { fixedCount, fixedWidth, pageWidth }: Omit<Zones, "position">,
): { base: number; attached: 0 | 1 } {
  if (open.zone === "fixed") {
    return { base: buttonLeft(fixedWidth, fixedCount, open.index), attached: 0 };
  }
  return { base: fixedWidth + BAR_GAP + placeLeft(pageWidth, open.page, open.index), attached: 1 };
}

function springTo(value: Animated.Value, toValue: number) {
  Animated.spring(value, { toValue, useNativeDriver, bounciness: 5, speed: 12 }).start();
}

/**
 * The highlight under the open button of the bar: one pill across the whole row. Under a place
 * it moves with the strip, so it stays under its place while the strip scrolls, and it fades
 * while its page is out of sight. From one button to another it slides, across the border
 * between Home and Services and the places too, as one piece.
 */
export function useBarHighlight(
  open: OpenButton | null,
  zones: Zones,
  color: string,
): { pill: ReactNode; base: Animated.Value; attached: Animated.Value } {
  const { fixedCount, fixedWidth, pageWidth, position } = zones;
  const [base] = useState(() => new Animated.Value(0));
  const [attached] = useState(() => new Animated.Value(0));
  const shown = useRef(false);
  const laidOut = fixedWidth > 0 && pageWidth > 0;

  useEffect(() => {
    if (open === null || !laidOut) {
      shown.current = false;
      return;
    }
    const target = pillTarget(open, { fixedCount, fixedWidth, pageWidth });
    if (shown.current) {
      springTo(base, target.base);
      springTo(attached, target.attached);
    } else {
      // It appears in place the first time, with nothing to slide from.
      base.setValue(target.base);
      attached.setValue(target.attached);
    }
    shown.current = true;
  }, [open, laidOut, fixedCount, fixedWidth, pageWidth, base, attached]);

  if (open === null || !laidOut) {
    return { pill: null, base, attached };
  }
  const width = buttonWidth(fixedWidth, fixedCount);
  const left = Animated.add(base, Animated.multiply(attached, position));
  // How far the strip is from the page of the open place: 0 when that page is in sight.
  const away = Animated.multiply(
    attached,
    Animated.subtract(position, open.zone === "places" ? pageLeft(open.page, pageWidth) : 0),
  );
  const opacity = away.interpolate({
    inputRange: [-pageWidth / 2, 0, pageWidth / 2],
    outputRange: [0, 1, 0],
    extrapolate: "clamp",
  });
  return {
    pill: (
      <Animated.View
        aria-hidden
        style={[
          styles.pill,
          { width, backgroundColor: color, opacity, transform: [{ translateX: left }] },
        ]}
      />
    ),
    base,
    attached,
  };
}

const styles = StyleSheet.create({
  pill: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: 22 },
});
