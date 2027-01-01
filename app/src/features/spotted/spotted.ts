/**
 * What the Spotted page shows, without React: which posts are new, which channels are shown, how
 * old a post is, where the stories stand and which bot the button opens.
 */
import type { SpottedChannel, SpottedMedia, SpottedPost } from "../../lib/api/spotted";

/** The two ways the page shows the posts: cards one under the other, or one post at a time. */
export type SpottedView = "list" | "stories";

/**
 * For each channel, by its username, the number of the newest post already seen. Kept only on the
 * device: the backend never knows what a student read.
 */
export type SeenMarks = Readonly<Record<string, number>>;

/**
 * Whether a post arrived after the newest one seen in its channel. Nothing seen yet, as at the
 * first visit, or a channel added since, marks no post: every post would be new, and the mark
 * would say nothing.
 */
export function isNew(post: SpottedPost, seen: SeenMarks | null): boolean {
  const newestSeen = seen?.[post.channel];
  return newestSeen !== undefined && post.number > newestSeen;
}

/** The marks once `posts` are seen: each channel keeps the highest number, old or new. */
export function seenAfter(seen: SeenMarks | null, posts: readonly SpottedPost[]): SeenMarks {
  const marks: Record<string, number> = { ...seen };
  for (const post of posts) {
    marks[post.channel] = Math.max(marks[post.channel] ?? post.number, post.number);
  }
  return marks;
}

/** The posts of the chosen channels, in the same order. `null` chooses every channel. */
export function postsOf(
  posts: readonly SpottedPost[],
  chosen: ReadonlySet<string> | null,
): SpottedPost[] {
  return chosen === null ? [...posts] : posts.filter((post) => chosen.has(post.channel));
}

/** The channel filter is useful only when there is more than one channel. */
export function showsChannelFilter(channels: readonly SpottedChannel[]): boolean {
  return channels.length > 1;
}

/** How long ago a post was published. After a week the page shows its day instead. */
export type PostAge =
  { unit: "now" } | { unit: "minutes" | "hours" | "days"; count: number } | { unit: "date" };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/**
 * The age of a post published at `publishedAt`, an ISO 8601 time, seen at `now`, in whole units
 * rounded down. A time after `now`, from a clock that is a little off, counts as now.
 */
export function postAge(publishedAt: string, now: Date): PostAge {
  const elapsed = now.getTime() - new Date(publishedAt).getTime();
  if (elapsed < MINUTE_MS) {
    return { unit: "now" };
  }
  if (elapsed < HOUR_MS) {
    return { unit: "minutes", count: Math.floor(elapsed / MINUTE_MS) };
  }
  if (elapsed < DAY_MS) {
    return { unit: "hours", count: Math.floor(elapsed / HOUR_MS) };
  }
  if (elapsed < WEEK_MS) {
    return { unit: "days", count: Math.floor(elapsed / DAY_MS) };
  }
  return { unit: "date" };
}

/** What the "write a post" button does: nothing, open the only bot, or ask which channel. */
export type BotChoice =
  | { kind: "none" }
  | { kind: "one"; channel: SpottedChannel }
  | { kind: "choose"; channels: readonly SpottedChannel[] };

export function botChoice(channels: readonly SpottedChannel[]): BotChoice {
  const [first] = channels;
  if (first === undefined) {
    return { kind: "none" };
  }
  return channels.length === 1 ? { kind: "one", channel: first } : { kind: "choose", channels };
}

/** The story shown after one step back or forward, staying on the first or the last one. */
export function storyIndex(index: number, count: number, step: -1 | 1): number {
  return Math.min(Math.max(index + step, 0), Math.max(count - 1, 0));
}

/** The kind of media a post shows, which only Telegram can open, or `null` for text only. */
export function mediaMark(media: SpottedMedia): Exclude<SpottedMedia, "none"> | null {
  return media === "none" ? null : media;
}
