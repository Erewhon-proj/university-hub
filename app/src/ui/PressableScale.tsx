import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { usePressScale } from "./animation";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
};

/**
 * A `Pressable` that shrinks a little while it is pressed and springs back when it is let go, so
 * every tap is felt. It takes the same props, and passes its press events on.
 */
export function PressableScale({ style, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const press = usePressScale(onPressIn, onPressOut);
  return (
    <AnimatedPressable
      {...props}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[style, { transform: [{ scale: press.scale }] }]}
    />
  );
}
