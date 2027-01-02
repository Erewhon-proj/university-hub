import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { SpottedChannel, SpottedFeed, SpottedPost } from "../../lib/api/spotted";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { CategorySheet } from "../../ui/CategorySheet";
import { FilterButton, FilterRow } from "../../ui/FilterRow";
import { LoadedData } from "../../ui/LoadedData";
import { PressableScale } from "../../ui/PressableScale";
import { Screen } from "../../ui/Screen";
import { useOpener } from "../opening/OpenerContext";
import { telegramOpening } from "../opening/opening";
import {
  loadedData,
  toggleAllCategories,
  toggleCategory,
  type IconName,
} from "../services/catalogueRules";
import { useCatalogueText } from "../services/useCatalogueText";
import { useModuleInfo } from "../services/useModuleInfo";
import { ViewSwitch } from "../services/ViewSwitch";
import { ChannelSheet } from "./ChannelSheet";
import { PostCard, type PostDescription } from "./PostCard";
import {
  botChoice,
  channelOf,
  type BotChoice,
  isNew,
  postAgeText,
  postKey,
  postsOf,
  showsChannelFilter,
  storyAt,
  storyOrder,
  type SeenMarks,
  type SpottedView,
} from "./spotted";
import { useSpotted } from "./SpottedContext";
import { StoryView } from "./StoryView";

const VIEWS = ["list", "stories"] as const satisfies readonly SpottedView[];

const VIEW_ICONS: Record<SpottedView, IconName> = {
  list: "list-outline",
  stories: "albums-outline",
};

/**
 * The posts of the Spotted channels of the department and of its university, as cards or as
 * stories. The app only reads them: the button at the bottom opens the bot of a channel.
 */
export function SpottedScreen() {
  const texts = useTexts();
  const onScreen = useIsFocused();
  const { result, reload, refresh, seenBefore } = useSpotted(onScreen);
  const { settings } = useSettings();
  const info = useModuleInfo("spotted");
  // The view and the filter are not stored: they start again each time the app opens.
  const [view, setView] = useState<SpottedView>("list");
  const [picked, setPicked] = useState<string[] | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  // The story reached, by its post, so the list and back, or a new load, keep the place.
  const [reached, setReached] = useState<string | null>(null);
  // The filter and the story reached belong to one department: another one starts afresh, since
  // a channel of the university is in both and would hide the channels of the new department.
  const place = `${settings.universityId}/${settings.departmentId}`;
  const [choicePlace, setChoicePlace] = useState(place);
  if (choicePlace !== place) {
    setChoicePlace(place);
    setPicked(null);
    setReached(null);
  }
  useLoadAgainWhenShownAgain(onScreen, refresh);
  const feed = loadedData(result);
  const write = feed === null ? null : botChoice(feed.channels);
  const usernames = feed?.channels.map((channel) => channel.username) ?? [];
  const chosen = picked;
  const chosenNow = chosen ?? usernames;
  const setChosenNow = (next: string[]) =>
    setPicked(next.length === usernames.length ? null : next);
  const shown = feed === null ? [] : postsOf(feed.posts, chosen === null ? null : new Set(chosen));
  const stories = storyOrder(shown);
  const storyNow = storyAt(stories, reached, seenBefore ?? null);
  const start = stories[storyNow];
  // The first story shown stays the one reached, so a later load, whose new posts are others,
  // does not move the stories away from it.
  if (view === "stories" && reached === null && seenBefore !== undefined && start !== undefined) {
    setReached(postKey(start));
  }
  return (
    <Screen
      title={texts.spotted.title}
      info={info}
      action={
        <ViewSwitch
          views={VIEWS}
          icons={VIEW_ICONS}
          labels={texts.spotted.views}
          label={texts.spotted.view}
          view={view}
          onChange={setView}
        />
      }
      header={
        feed !== null && showsChannelFilter(feed.channels) ? (
          <FilterRow>
            <FilterButton
              name={texts.spotted.channel}
              value={chosen === null ? null : String(chosen.length)}
              onPress={() => setFilterOpen(true)}
            />
          </FilterRow>
        ) : undefined
      }
      footer={write !== null && write.kind !== "none" ? <WriteButton choice={write} /> : undefined}
    >
      <View style={styles.page}>
        <LoadedData result={result} onRetry={reload}>
          {(data) => (
            <Posts
              feed={data}
              posts={shown}
              view={view}
              seenBefore={seenBefore}
              stories={stories}
              storyNow={storyNow}
              onStory={(index) => {
                const story = stories[index];
                if (story !== undefined) {
                  setReached(postKey(story));
                }
              }}
            />
          )}
        </LoadedData>
      </View>
      {feed !== null && (
        <ChannelFilter
          visible={filterOpen}
          onClose={() => setFilterOpen(false)}
          channels={feed.channels}
          chosen={chosenNow}
          onChange={setChosenNow}
        />
      )}
    </Screen>
  );
}

type PostsProps = {
  feed: SpottedFeed;
  posts: SpottedPost[];
  view: SpottedView;
  seenBefore: SeenMarks | null | undefined;
  /** The same posts, oldest first, and the one shown among them. */
  stories: SpottedPost[];
  storyNow: number;
  onStory: (index: number) => void;
};

function Posts({ feed, posts, view, seenBefore, stories, storyNow, onStory }: PostsProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const describe = useDescribe(feed.channels, seenBefore);
  if (posts.length === 0) {
    return <Text style={[styles.empty, { color: colors.muted }]}>{texts.spotted.empty}</Text>;
  }
  if (view === "stories") {
    return <StoryView stories={stories} index={storyNow} onIndex={onStory} describe={describe} />;
  }
  return (
    <View style={styles.list}>
      {posts.map((post) => (
        <PostCard key={`${post.channel}/${post.number}`} post={post} description={describe(post)} />
      ))}
    </View>
  );
}

/**
 * Loads the posts again each time the page is shown after the first: the pages of the tabs stay
 * mounted, and each visit must show the posts as the channel has them now. The posts shown stay
 * until the new ones come, so the page does not go blank at each visit.
 */
function useLoadAgainWhenShownAgain(shown: boolean, refresh: () => void) {
  const shownBefore = useRef(false);
  useEffect(() => {
    if (!shown) {
      return;
    }
    if (shownBefore.current) {
      refresh();
    }
    shownBefore.current = true;
  }, [shown, refresh]);
}

/** Says of each post its channel, its age now and whether it is new. */
function useDescribe(
  channels: readonly SpottedChannel[],
  seenBefore: SeenMarks | null | undefined,
): (post: SpottedPost) => PostDescription {
  const texts = useTexts();
  const { language } = useSettings();
  const read = useCatalogueText();
  const now = new Date();
  return (post) => {
    const channel = channelOf(channels, post.channel);
    return {
      channelName: channel === null ? post.channel : read(channel.name),
      age: postAgeText(post.publishedAt, now, texts.spotted, language),
      // Until the marks are known, no post is called new.
      isNew: seenBefore !== undefined && isNew(post, seenBefore),
    };
  };
}

type ChannelFilterProps = {
  visible: boolean;
  onClose: () => void;
  channels: readonly SpottedChannel[];
  chosen: readonly string[];
  onChange: (chosen: string[]) => void;
};

/** The sheet that chooses the channels whose posts are shown. */
function ChannelFilter({ visible, onClose, channels, chosen, onChange }: ChannelFilterProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const read = useCatalogueText();
  const usernames = channels.map((channel) => channel.username);
  const names = Object.fromEntries(
    channels.map((channel) => [channel.username, read(channel.name)]),
  );
  const tints = Object.fromEntries(usernames.map((username) => [username, colors.activeTint]));
  return (
    <CategorySheet
      visible={visible}
      onClose={onClose}
      title={texts.spotted.channel}
      categories={usernames}
      labels={names}
      colors={tints}
      chosen={chosen}
      onToggle={(username) => onChange(toggleCategory(chosen, username, usernames))}
      onToggleAll={() => onChange(toggleAllCategories(chosen, usernames))}
      texts={texts.services}
    />
  );
}

/** The button at the bottom: it opens the bot of the channel, or asks which channel first. */
function WriteButton({ choice }: { choice: Exclude<BotChoice, { kind: "none" }> }) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { open } = useOpener();
  const [choosing, setChoosing] = useState(false);
  const openBot = (channel: SpottedChannel) => open(telegramOpening(channel.botUrl));
  return (
    <>
      <PressableScale
        role="button"
        aria-label={texts.spotted.write}
        onPress={() => (choice.kind === "one" ? openBot(choice.channel) : setChoosing(true))}
        style={[styles.write, { backgroundColor: colors.activeBackground }]}
      >
        <Ionicons name="create-outline" size={18} color={colors.activeTint} aria-hidden />
        <Text style={[styles.writeText, { color: colors.activeTint }]}>{texts.spotted.write}</Text>
      </PressableScale>
      {choice.kind === "choose" && (
        <ChannelSheet
          visible={choosing}
          channels={choice.channels}
          onClose={() => setChoosing(false)}
          onChoose={(channel) => {
            setChoosing(false);
            openBot(channel);
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12, marginTop: 4 },
  list: { gap: 10 },
  empty: { fontFamily: fontFamily.regular, fontSize: 15 },
  write: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 14,
  },
  writeText: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});
