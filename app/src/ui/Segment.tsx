import { StyleSheet, Text, View } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { PressableScale } from "./PressableScale";

type SegmentOption<T extends string> = {
  value: T;
  label: string;
  /** Read by screen readers in place of a label that is only a sign, such as "–". */
  name?: string;
};

type SegmentProps<T extends string> = {
  /** Read by screen readers as the name of the group. */
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Two or more options side by side, one chosen, as the "Lingua" switch of the prototype. */
export function Segment<T extends string>({ label, options, value, onChange }: SegmentProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      role="radiogroup"
      aria-label={label}
      style={[styles.group, { backgroundColor: colors.surface }]}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <PressableScale
            key={option.value}
            role="radio"
            aria-checked={checked}
            aria-label={option.name ?? option.label}
            onPress={() => onChange(option.value)}
            style={[styles.option, checked && { backgroundColor: colors.background }]}
          >
            <Text style={[styles.text, { color: checked ? colors.activeTint : colors.ink }]}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: "row", borderRadius: 14, padding: 4, gap: 4 },
  option: { flex: 1, alignItems: "center", borderRadius: 10, paddingVertical: 10 },
  text: { fontFamily: fontFamily.semiBold, fontSize: 15 },
});
