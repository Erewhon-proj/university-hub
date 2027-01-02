import { Ionicons } from "@expo/vector-icons";
import { Animated, Pressable, StyleSheet } from "react-native";

import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { usePop } from "../../ui/animation";

type FavouriteStarProps = {
  starred: boolean;
  onPress: () => void;
  /** The name of the service, for screen readers, when the star is one of many. */
  name?: string;
};

/** The star that adds a service to the favourites, or takes it away. */
export function FavouriteStar({ starred, onPress, name }: FavouriteStarProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { scale, pop } = usePop();
  const label = starred ? texts.services.unstar : texts.services.star;
  return (
    <Pressable
      role="checkbox"
      aria-checked={starred}
      aria-label={name === undefined ? label : `${label}: ${name}`}
      onPress={() => {
        pop();
        onPress();
      }}
      hitSlop={8}
      style={styles.star}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={starred ? "star" : "star-outline"}
          size={22}
          color={starred ? colors.activeTint : colors.muted}
          aria-hidden
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  star: { padding: 4 },
});
