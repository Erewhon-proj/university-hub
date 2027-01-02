import type { SpottedChannel, SpottedFeed, SpottedPost } from "../lib/api/spotted";

/** An invented Spotted channel of the department, with its bot. */
export function spottedChannel(overrides: Partial<SpottedChannel> = {}): SpottedChannel {
  const username = overrides.username ?? "Spotted_Test";
  return {
    username,
    name: { it: "Spotted Test", en: "Spotted Test" },
    department: "science",
    url: `https://t.me/${username}`,
    botUrl: `https://t.me/${username}_bot`,
    ...overrides,
  };
}

/** An invented post of `Spotted_Test`, with text only. */
export function spottedPost(overrides: Partial<SpottedPost> = {}): SpottedPost {
  const channel = overrides.channel ?? "Spotted_Test";
  const number = overrides.number ?? 1;
  return {
    channel,
    number,
    publishedAt: "2026-12-30T08:00:00Z",
    url: `https://t.me/${channel}/${number}`,
    text: "Invented post",
    media: "none",
    ...overrides,
  };
}

/** A feed of one channel and its posts. */
export function spottedFeed(posts: SpottedPost[] = [spottedPost()]): SpottedFeed {
  return { channels: [spottedChannel()], posts, collectedAt: "2026-12-30T09:00:00Z" };
}
