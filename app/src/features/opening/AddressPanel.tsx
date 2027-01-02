import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { copyText } from "../../lib/clipboard";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { FadeIn } from "../../ui/FadeIn";
import { PressableScale } from "../../ui/PressableScale";

/** How long the button says the address is copied, in milliseconds. */
export const COPIED_DURATION = 1500;

/**
 * The whole address of the page in the in-app browser, shown over the page just under the bar,
 * with a button that copies it. The bar shows only the host, which is often not enough.
 */
export function AddressPanel({ url }: { url: string }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPIED_DURATION);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    setCopied(await copyText(url));
  }

  return (
    <FadeIn
      style={[
        styles.panel,
        {
          backgroundColor: colors.background,
          borderColor: colors.line,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <Text selectable numberOfLines={4} style={[styles.address, { color: colors.ink }]}>
        {url}
      </Text>
      <PressableScale
        role="button"
        aria-label={copied ? texts.opening.copied : texts.opening.copyAddress}
        onPress={() => void copy()}
        style={[styles.copy, { backgroundColor: colors.activeBackground }]}
      >
        <View style={styles.copyContent}>
          <Ionicons
            name={copied ? "checkmark" : "copy-outline"}
            size={18}
            color={colors.activeTint}
            aria-hidden
          />
          <Text style={[styles.copyText, { color: colors.activeTint }]}>
            {copied ? texts.opening.copied : texts.opening.copy}
          </Text>
        </View>
      </PressableScale>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    top: "100%",
    left: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderRadius: 16,
    shadowOpacity: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  address: { flex: 1, fontFamily: fontFamily.regular, fontSize: 14 },
  copy: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  copyContent: { flexDirection: "row", alignItems: "center", gap: 6 },
  copyText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
});
