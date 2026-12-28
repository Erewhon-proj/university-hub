import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

type SheetProps = {
  visible: boolean;
  /** Called by the back gesture and by a tap on the dimmed page behind the sheet. */
  onClose: () => void;
  children: ReactNode;
};

/** A panel that slides up from the bottom over the page, as in the prototype. */
export function Sheet({ visible, onClose, children }: SheetProps) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.shadow }]}
          onPress={onClose}
        />
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>{children}</View>
      </View>
    </Modal>
  );
}

/** The title of a sheet. */
export function SheetTitle({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Text role="heading" style={[styles.title, { color: colors.ink }]}>
      {text}
    </Text>
  );
}

type SheetButtonProps = { label: string; primary?: boolean; onPress: () => void };

/** A full-width button of a sheet. The primary one stands out. */
export function SheetButton({ label, primary = false, onPress }: SheetButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: primary ? colors.activeBackground : colors.surface },
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? colors.activeTint : colors.ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    gap: 10,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  title: { fontFamily: fontFamily.bold, fontSize: 26, marginBottom: 4 },
  button: { alignItems: "center", borderRadius: 16, paddingVertical: 14 },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});
