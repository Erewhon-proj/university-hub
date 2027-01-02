import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";

import type { SpottedPost } from "../../lib/api/spotted";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { useNativeDriver } from "../../ui/animation";
import { PressableScale } from "../../ui/PressableScale";
import { useOpener } from "../opening/OpenerContext";
import { telegramOpening } from "../opening/opening";
import { PostContent } from "./PostContent";
import type { PostDescription } from "./PostCard";
import { postKey, postSpeech, storyIndex, storyProgress, swipeStep } from "./spotted";

/** How far a post slides in when the story changes. */
const SLIDE = 32;

type StoryViewProps = {
  /** The posts oldest first, so the stories go forward in time. */
  stories: readonly SpottedPost[];
  index: number;
  onIndex: (index: number) => void;
  describe: (post: SpottedPost) => PostDescription;
};

/**
 * One post at a time. The arrows on the left and the right, or a swipe, show the previous or the
 * next one, and the post slides in from that side. Nothing moves by itself: a post is read at its
 * own pace. The page keeps the index, so going to the list and back keeps the place.
 */
export function StoryView({ stories, index, onIndex, describe }: StoryViewProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { open } = useOpener();
  const count = stories.length;
  // Made at each render, as the bar of the places does, so it always moves from the index shown.
  const swipe = PanResponder.create({
    // Only a sideways move is a swipe, so a tap still reaches the arrows.
    onMoveShouldSetPanResponder: (_event, move) => Math.abs(move.dx) > Math.abs(move.dy),
    onPanResponderRelease: (_event, move) => {
      const step = swipeStep(move.dx, move.dy);
      if (step !== null) {
        onIndex(storyIndex(index, count, step));
      }
    },
  });
  const post = stories[index];
  if (post === undefined) {
    return null;
  }
  const description = describe(post);
  const atStart = index === 0;
  const atEnd = index === count - 1;
  return (
    <View style={styles.story} {...swipe.panHandlers}>
      <View style={styles.progress}>
        <Progress stories={stories} index={index} />
        <View style={styles.progressText}>
          <Text style={[styles.hint, { color: colors.muted }]}>{texts.spotted.storyHint}</Text>
          <Text role="status" style={[styles.hint, { color: colors.muted }]}>
            {texts.spotted.position(index + 1, count)}
          </Text>
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <Slide index={index} postKey={postKey(post)}>
          <View accessible role="article" aria-label={postSpeech(post, description, texts.spotted)}>
            <PostContent post={post} {...description} large />
          </View>
        </Slide>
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
        <Arrow
          side="left"
          label={texts.spotted.previous}
          disabled={atStart}
          onPress={() => onIndex(storyIndex(index, count, -1))}
        />
        <Arrow
          side="right"
          label={texts.spotted.next}
          disabled={atEnd}
          onPress={() => onIndex(storyIndex(index, count, 1))}
        />
      </View>
    </View>
  );
}

type ProgressProps = { stories: readonly SpottedPost[]; index: number };

/**
 * One segment per story, or a single bar that fills up when the segments would be too thin. A new
 * story fills its segment, or empties the one left behind, with a short animation.
 */
function Progress({ stories, index }: ProgressProps) {
  const { colors } = useTheme();
  const filled = useFilled(index + 1);
  const fill = (from: number, to: number) => (
    <Animated.View
      style={[
        styles.filled,
        {
          backgroundColor: colors.activeTint,
          transform: [
            {
              scaleX: filled.interpolate({
                inputRange: [from, to],
                outputRange: [0, 1],
                extrapolate: "clamp",
              }),
            },
          ],
        },
      ]}
    />
  );
  if (storyProgress(stories.length) === "bar") {
    return (
      <View
        testID="story-bar"
        style={[styles.segment, { backgroundColor: colors.line }]}
        aria-hidden
      >
        {fill(0, stories.length)}
      </View>
    );
  }
  return (
    <View style={styles.segments} aria-hidden>
      {stories.map((shown, position) => (
        <View key={postKey(shown)} style={[styles.segment, { backgroundColor: colors.line }]}>
          {fill(position, position + 1)}
        </View>
      ))}
    </View>
  );
}

/** How many stories are filled in the progress, which moves to `count` when it changes. */
function useFilled(count: number): Animated.Value {
  const [filled] = useState(() => new Animated.Value(count));
  useEffect(() => {
    Animated.timing(filled, { toValue: count, duration: 250, useNativeDriver }).start();
  }, [count, filled]);
  return filled;
}

type SlideProps = { index: number; postKey: string; children: ReactNode };

/**
 * The post, which slides in from the side it comes from each time another post is shown, and
 * stays still at first. The same post at another index, after a new load or a new filter, stays
 * still too.
 */
function Slide({ index, postKey: key, children }: SlideProps) {
  const [x] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));
  const previous = useRef({ index, key });
  useEffect(() => {
    const before = previous.current;
    previous.current = { index, key };
    if (before.key === key) {
      return;
    }
    x.setValue(index > before.index ? SLIDE : -SLIDE);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(x, { toValue: 0, useNativeDriver, bounciness: 4, speed: 16 }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver }),
    ]).start();
  }, [index, key, x, opacity]);
  return (
    <Animated.View style={[styles.post, { opacity, transform: [{ translateX: x }] }]}>
      {children}
    </Animated.View>
  );
}

type ArrowProps = {
  side: "left" | "right";
  label: string;
  disabled: boolean;
  onPress: () => void;
};

/** The tap area of one side of a story, with its arrow, faded where there is no post. */
function Arrow({ side, label, disabled, onPress }: ArrowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={[styles.side, side === "left" ? styles.left : styles.right]}
    >
      <Ionicons
        name={side === "left" ? "chevron-back" : "chevron-forward"}
        size={28}
        color={colors.muted}
        style={{ opacity: disabled ? 0.25 : 0.8 }}
        aria-hidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  story: { gap: 12 },
  progress: { gap: 6 },
  segments: { flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 3, borderRadius: 2, overflow: "hidden" },
  // The fill grows from the left edge of its segment.
  filled: { height: 3, transformOrigin: "left" },
  progressText: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  hint: { fontFamily: fontFamily.regular, fontSize: 13, flexShrink: 1 },
  card: {
    minHeight: 360,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 20,
    // Room for the arrows on the sides and for the open button at the bottom.
    paddingHorizontal: 48,
    paddingBottom: 72,
    justifyContent: "center",
    overflow: "hidden",
  },
  post: { gap: 8 },
  open: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  openText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  // The tap areas are the two edges of the card, with their arrows, beside the text.
  side: { position: "absolute", top: 0, bottom: 64, width: 44, justifyContent: "center" },
  left: { left: 0, alignItems: "flex-start", paddingLeft: 6 },
  right: { right: 0, alignItems: "flex-end", paddingRight: 6 },
});
