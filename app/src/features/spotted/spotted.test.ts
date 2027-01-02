import type { SpottedMedia } from "../../lib/api/spotted";
import { texts } from "../../texts";
import { spottedChannel, spottedPost } from "../../testing/spottedFeed";
import {
  botChoice,
  channelOf,
  isNew,
  mediaMark,
  postAge,
  postAgeText,
  postKey,
  postSpeech,
  postsOf,
  seenAfter,
  showsChannelFilter,
  storyAt,
  storyIndex,
  storyOrder,
  storyProgress,
  MAX_STORY_SEGMENTS,
  swipeStep,
  type PostAge,
  type SeenMarks,
} from "./spotted";

const NOW = new Date("2027-01-01T12:00:00Z");

describe("isNew", () => {
  it.each<[string, SeenMarks | null, boolean]>([
    ["nothing was seen yet", null, false],
    ["its channel was never seen", { Other: 1 }, false],
    ["a newer post was seen", { Spotted_Test: 6 }, false],
    ["it is the newest seen", { Spotted_Test: 5 }, false],
    ["it came after the newest seen", { Spotted_Test: 4 }, true],
  ])("when %s gives %p", (_case, seen, expected) => {
    // arrange
    const post = spottedPost({ number: 5 });

    // act
    const result = isNew(post, seen);

    // assert
    expect(result).toBe(expected);
  });
});

describe("seenAfter", () => {
  it.each<[string, SeenMarks | null, SeenMarks]>([
    ["from nothing", null, { Spotted_Test: 7, Other: 2 }],
    ["raising an older mark", { Spotted_Test: 3 }, { Spotted_Test: 7, Other: 2 }],
    ["keeping a higher mark", { Spotted_Test: 9 }, { Spotted_Test: 9, Other: 2 }],
    ["keeping a channel with no post", { Gone: 4 }, { Gone: 4, Spotted_Test: 7, Other: 2 }],
  ])("marks the newest posts %s", (_case, seen, expected) => {
    // arrange
    const posts = [
      spottedPost({ number: 7 }),
      spottedPost({ number: 6 }),
      spottedPost({ channel: "Other", number: 2 }),
    ];

    // act
    const marks = seenAfter(seen, posts);

    // assert
    expect(marks).toEqual(expected);
  });
});

describe("postsOf", () => {
  const posts = [
    spottedPost({ number: 3 }),
    spottedPost({ channel: "Other", number: 2 }),
    spottedPost({ number: 1 }),
  ];

  it.each<[string, ReadonlySet<string> | null, number[]]>([
    ["every channel", null, [3, 2, 1]],
    ["one channel", new Set(["Spotted_Test"]), [3, 1]],
    ["no channel", new Set<string>(), []],
  ])("keeps the posts of %s, in order", (_case, chosen, expected) => {
    // act
    const shown = postsOf(posts, chosen);

    // assert
    expect(shown.map((post) => post.number)).toEqual(expected);
  });
});

describe("showsChannelFilter", () => {
  it.each([
    [0, false],
    [1, false],
    [2, true],
  ])("with %p channels is %p", (count, expected) => {
    // arrange
    const channels = Array.from({ length: count }, (_, index) =>
      spottedChannel({ username: `Channel_${index}` }),
    );

    // act
    const result = showsChannelFilter(channels);

    // assert
    expect(result).toBe(expected);
  });
});

describe("postAge", () => {
  it.each<[string, PostAge]>([
    ["2027-01-01T12:05:00Z", { unit: "now" }],
    ["2027-01-01T12:00:00Z", { unit: "now" }],
    ["2027-01-01T11:59:01Z", { unit: "now" }],
    ["2027-01-01T11:59:00Z", { unit: "minutes", count: 1 }],
    ["2027-01-01T11:00:01Z", { unit: "minutes", count: 59 }],
    ["2027-01-01T11:00:00Z", { unit: "hours", count: 1 }],
    ["2026-12-31T12:00:01Z", { unit: "hours", count: 23 }],
    ["2026-12-31T12:00:00Z", { unit: "days", count: 1 }],
    ["2026-12-25T12:00:01Z", { unit: "days", count: 6 }],
    ["2026-12-25T12:00:00Z", { unit: "date" }],
  ])("of a post published at %s is %p", (publishedAt, expected) => {
    // act
    const age = postAge(publishedAt, NOW);

    // assert
    expect(age).toEqual(expected);
  });
});

describe("botChoice", () => {
  it("opens nothing without a channel", () => {
    // act
    const choice = botChoice([]);

    // assert
    expect(choice).toEqual({ kind: "none" });
  });

  it("opens the bot of the only channel", () => {
    // arrange
    const channel = spottedChannel();

    // act
    const choice = botChoice([channel]);

    // assert
    expect(choice).toEqual({ kind: "one", channel });
  });

  it("asks which channel when there are several", () => {
    // arrange
    const channels = [spottedChannel(), spottedChannel({ username: "Other" })];

    // act
    const choice = botChoice(channels);

    // assert
    expect(choice).toEqual({ kind: "choose", channels });
  });
});

describe("storyIndex", () => {
  it.each<[number, number, -1 | 1, number]>([
    [0, 3, 1, 1],
    [1, 3, -1, 0],
    [0, 3, -1, 0],
    [2, 3, 1, 2],
    [0, 0, 1, 0],
  ])("from %p of %p, a step of %p gives %p", (index, count, step, expected) => {
    // act
    const next = storyIndex(index, count, step);

    // assert
    expect(next).toBe(expected);
  });
});

describe("swipeStep", () => {
  it.each<[string, number, number, -1 | 1 | null]>([
    ["to the left", -60, 5, 1],
    ["to the right", 60, -5, -1],
    ["too short", -39, 0, null],
    ["at the distance", 40, 0, -1],
    ["more up than sideways", -60, 80, null],
  ])("%s gives %p", (_case, dx, dy, expected) => {
    // act
    const step = swipeStep(dx, dy);

    // assert
    expect(step).toBe(expected);
  });
});

describe("mediaMark", () => {
  it.each<[SpottedMedia, ReturnType<typeof mediaMark>]>([
    ["none", null],
    ["photo", "photo"],
    ["video", "video"],
    ["other", "other"],
  ])("of %p is %p", (media, expected) => {
    // act
    const mark = mediaMark(media);

    // assert
    expect(mark).toBe(expected);
  });
});

describe("postAgeText", () => {
  it.each([
    ["2027-01-01T11:59:30Z", "adesso"],
    ["2027-01-01T11:55:00Z", "5 minuti fa"],
    ["2027-01-01T09:00:00Z", "3 ore fa"],
    ["2026-12-31T11:00:00Z", "1 giorno fa"],
    ["2026-12-20T11:00:00Z", "20 dic 2026"],
  ])("writes a post of %s as %p", (publishedAt, expected) => {
    // act
    const written = postAgeText(publishedAt, NOW, texts.it.spotted, "it");

    // assert
    expect(written).toBe(expected);
  });
});

describe("channelOf", () => {
  it.each([
    ["Spotted_Test", "Spotted_Test"],
    ["Gone", null],
  ])("finds %p", (username, expected) => {
    // arrange
    const channels = [spottedChannel()];

    // act
    const channel = channelOf(channels, username);

    // assert
    expect(channel?.username ?? null).toBe(expected);
  });
});

describe("the stories", () => {
  // Newest first, as the feed gives them.
  const posts = [
    spottedPost({ number: 3 }),
    spottedPost({ number: 2 }),
    spottedPost({ number: 1 }),
  ];

  it("go forward in time", () => {
    // act
    const stories = storyOrder(posts);

    // assert
    expect(stories.map(postKey)).toEqual(["Spotted_Test/1", "Spotted_Test/2", "Spotted_Test/3"]);
  });

  it.each<[string, string | null, SeenMarks | null, number]>([
    ["at the post reached", "Spotted_Test/2", { Spotted_Test: 1 }, 1],
    ["at the first new post", null, { Spotted_Test: 1 }, 1],
    [
      "at the first new post, when the one reached is gone",
      "Spotted_Test/9",
      { Spotted_Test: 2 },
      2,
    ],
    ["at the newest post, with no new post", null, { Spotted_Test: 3 }, 2],
    ["at the newest post, at the first visit", null, null, 2],
  ])("start %s", (_case, reached, seen, expected) => {
    // act
    const index = storyAt(storyOrder(posts), reached, seen);

    // assert
    expect(index).toBe(expected);
  });

  it("start at the first place when there is no post", () => {
    // act
    const index = storyAt([], null, null);

    // assert
    expect(index).toBe(0);
  });
});

describe("postSpeech", () => {
  it.each([
    ["a post with text", spottedPost(), false, "Post di Spotted Test, adesso. Invented post"],
    [
      "a new post with a photo and no text",
      spottedPost({ text: "", media: "photo" }),
      true,
      "Post di Spotted Test, adesso. Nuovo. Foto, Apri su Telegram",
    ],
  ])("says %s", (_case, post, isNewPost, expected) => {
    // act
    const speech = postSpeech(
      post,
      { channelName: "Spotted Test", age: "adesso", isNew: isNewPost },
      texts.it.spotted,
    );

    // assert
    expect(speech).toBe(expected);
  });
});

describe("storyProgress", () => {
  it.each([
    ["one story", 1, "segments"],
    ["as many stories as segments", MAX_STORY_SEGMENTS, "segments"],
    ["more stories than segments", MAX_STORY_SEGMENTS + 1, "bar"],
  ])("draws %s in the right way", (_case, count, expected) => {
    // act
    const progress = storyProgress(count);

    // assert
    expect(progress).toBe(expected);
  });
});
