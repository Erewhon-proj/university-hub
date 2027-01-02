import { StyleSheet, Text, View } from "react-native";

import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

export type ChoiceItem = {
  id: string;
  name: string;
  /** A second line that helps to tell the items apart. */
  detail: string;
  onChoose: () => void;
};

/** The options of one step of the choice. Pressing one chooses it. */
export function ChoiceList({ items }: { items: ChoiceItem[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {items.map(({ id, name, detail, onChoose }) => (
        <PressableScale
          key={id}
          role="button"
          aria-label={`${name}, ${detail}`}
          onPress={onChoose}
          style={[styles.item, { backgroundColor: colors.surface, borderColor: colors.line }]}
        >
          <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
          <Text style={[styles.detail, { color: colors.muted }]}>{detail}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  item: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 2 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 17 },
  detail: { fontFamily: fontFamily.regular, fontSize: 14 },
});
