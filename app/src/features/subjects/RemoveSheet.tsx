import { StyleSheet, Text } from "react-native";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";

type RemoveSheetProps = {
  /** The name of the subject to remove. */
  name: string;
  /** Whether a result is lost with the subject: it exists only on this device. */
  hasResult: boolean;
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Asks before removing a chosen subject. */
export function RemoveSheet({ name, hasResult, visible, onCancel, onConfirm }: RemoveSheetProps) {
  const { colors } = useTheme();
  const { removal } = useTexts().booklet;
  return (
    <Sheet visible={visible} onClose={onCancel}>
      <SheetTitle text={removal.title(name)} />
      {hasResult && <Text style={[styles.lost, { color: colors.ink }]}>{removal.resultLost}</Text>}
      <SheetButton label={removal.confirm} primary onPress={onConfirm} />
      <SheetButton label={removal.cancel} onPress={onCancel} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  lost: { fontFamily: fontFamily.regular, fontSize: 16, marginBottom: 4 },
});
