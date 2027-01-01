import { StyleSheet } from "react-native";

import type { SpottedPost } from "../../lib/api/spotted";
import { useTexts } from "../../texts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";
import { useOpener } from "../opening/OpenerContext";
import { telegramOpening } from "../opening/opening";
import { PostContent } from "./PostContent";
import { postSpeech } from "./spotted";

/** What the page says of a post beyond the post itself. */
export type PostDescription = { channelName: string; age: string; isNew: boolean };

type PostCardProps = { post: SpottedPost; description: PostDescription };

/** A post in the list. A tap opens the original post on Telegram, after a confirmation. */
export function PostCard({ post, description }: PostCardProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { open } = useOpener();
  return (
    <PressableScale
      role="button"
      aria-label={postSpeech(post, description, texts.spotted)}
      onPress={() => open(telegramOpening(post.url))}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <PostContent post={post} {...description} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 14 },
});
