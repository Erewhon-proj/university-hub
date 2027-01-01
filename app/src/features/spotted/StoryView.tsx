import { useMemo, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";

import type { SpottedPost } from "../../lib/api/spotted";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";
import { useOpener } from "../opening/OpenerContext";
import { telegramOpening } from "../opening/opening";
import { PostContent } from "./PostContent";
import type { PostDescription } from "./PostCard";
import { storyIndex, swipeStep } from "./spotted";

type StoryViewProps = {
  posts: readonly SpottedPost[];
  describe: (post: SpottedPost) => PostDescription;
};

/**
 * One post at a time, newest first. A tap on the left or the right side, or a swipe, shows the
 * previous or the next one. Nothing moves by itself: a post is read at its own pace.
 */
export function StoryView({ posts, describe }: StoryViewProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { open } = useOpener();
  const [index, setIndex] = useState(0);
  const count = posts.length;
  const swipe = useMemo(
    () =>
      PanResponder.create({
        // Only a sideways move is a swipe, so a tap still reaches the sides.
        onMoveShouldSetPanResponder: (_event, move) => Math.abs(move.dx) > Math.abs(move.dy),
        onPanResponderRelease: (_event, move) => {
          const step = swipeStep(move.dx, move.dy);
          if (step !== null) {
            setIndex((current) => storyIndex(current, count, step));
          }
        },
      }),
    [count],
  );
  const post = posts[index];
  if (post === undefined) {
    return null;
  }
  const description = describe(post);
  return (
    <View style={styles.story} {...swipe.panHandlers}>
      <View style={styles.progress}>
        <View style={styles.segments} aria-hidden>
          {posts.map((shown, position) => (
            <View
              key={`${shown.channel}/${shown.number}`}
              style={[
                styles.segment,
                { backgroundColor: position <= index ? colors.activeTint : colors.line },
              ]}
            />
          ))}
        </View>
        <Text role="status" style={[styles.position, { color: colors.muted }]}>
          {texts.spotted.position(index + 1, count)}
        </Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <PostContent post={post} {...description} large />
        <PressableScale
          role="button"
          aria-label={texts.spotted.openOnTelegram}
          onPress={() => open(telegramOpening(post.url))}
          style={[styles.open, { borderColor: colors.line }]}
        >
          <Text style={[styles.openText, { color: colors.ink }]}>
            {texts.spotted.openOnTelegram}
          </Text>
        </PressableScale>
        <Pressable
          role="button"
          aria-label={texts.spotted.previous}
          onPress={() => setIndex(storyIndex(index, count, -1))}
          style={[styles.side, styles.left]}
        />
        <Pressable
          role="button"
          aria-label={texts.spotted.next}
          onPress={() => setIndex(storyIndex(index, count, 1))}
          style={[styles.side, styles.right]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  story: { gap: 12 },
  progress: { gap: 6 },
  segments: { flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 3, borderRadius: 2 },
  position: { fontFamily: fontFamily.regular, fontSize: 13, alignSelf: "flex-end" },
  card: {
    minHeight: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 72,
    justifyContent: "center",
  },
  open: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    // Above the tap areas of the sides, so it can be pressed.
    zIndex: 1,
  },
  openText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  // The tap areas cover a third of the card each, above the text and under the open button.
  side: { position: "absolute", top: 0, bottom: 64, width: "33%" },
  left: { left: 0 },
  right: { right: 0 },
});
