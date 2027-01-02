import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import type { SpottedPost } from "../../lib/api/spotted";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import type { IconName } from "../services/catalogueRules";
import { mediaMark } from "./spotted";

const MEDIA_ICONS = {
  photo: "image-outline",
  video: "videocam-outline",
  other: "document-outline",
} as const satisfies Record<string, IconName>;

type PostContentProps = {
  post: SpottedPost;
  channelName: string;
  age: string;
  isNew: boolean;
  /** A larger text, for a story on the whole screen. */
  large?: boolean;
};

/**
 * What a post shows in a card and in a story: its channel and age, the "new" label, its whole
 * text, and what kind of media it has, which only Telegram can open.
 */
export function PostContent({ post, channelName, age, isNew, large = false }: PostContentProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const media = mediaMark(post.media);
  return (
    <View style={styles.content}>
      <View style={styles.top}>
        <Text style={[styles.meta, { color: colors.muted }]}>{`${channelName} · ${age}`}</Text>
        {isNew && (
          <Text
            style={[
              styles.new,
              { color: colors.activeTint, backgroundColor: colors.activeBackground },
            ]}
          >
            {texts.spotted.new}
          </Text>
        )}
      </View>
      {post.text !== "" && (
        <Text style={[large ? styles.largeText : styles.text, { color: colors.ink }]}>
          {post.text}
        </Text>
      )}
      {media !== null && (
        <View style={styles.media}>
          <Ionicons name={MEDIA_ICONS[media]} size={18} color={colors.muted} aria-hidden />
          <Text style={[styles.meta, { color: colors.muted }]}>
            {`${texts.spotted.media[media]} · ${texts.spotted.openOnTelegram}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8 },
  top: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  meta: { fontFamily: fontFamily.regular, fontSize: 13 },
  new: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  text: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 21 },
  largeText: { fontFamily: fontFamily.regular, fontSize: 20, lineHeight: 28 },
  media: { flexDirection: "row", alignItems: "center", gap: 6 },
});
