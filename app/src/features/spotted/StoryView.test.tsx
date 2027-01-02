import { render, screen } from "@testing-library/react-native";

import type { SpottedPost } from "../../lib/api/spotted";
import { spottedPost } from "../../testing/spottedFeed";
import { withSafeArea } from "../../testing/withSafeArea";
import { OpenerProvider } from "../opening/OpenerContext";
import { MAX_STORY_SEGMENTS } from "./spotted";
import { StoryView } from "./StoryView";

async function renderStories(stories: SpottedPost[]) {
  await render(
    withSafeArea(
      <OpenerProvider>
        <StoryView
          stories={stories}
          index={0}
          onIndex={() => {}}
          describe={() => ({ channelName: "Spotted Test", age: "ora", isNew: false })}
        />
      </OpenerProvider>,
    ),
  );
}

/** `count` invented posts, oldest first. */
function posts(count: number): SpottedPost[] {
  return Array.from({ length: count }, (_unused, index) => spottedPost({ number: index + 1 }));
}

describe("StoryView", () => {
  it("shows nothing when there is no post", async () => {
    // act
    await renderStories([]);

    // assert
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["a segment per story", MAX_STORY_SEGMENTS, false],
    ["a single bar for more stories", MAX_STORY_SEGMENTS + 1, true],
  ])("draws the progress as %s", async (_case, count, bar) => {
    // act
    await renderStories(posts(count));

    // assert
    expect(screen.getByText(`1 di ${count}`)).toBeOnTheScreen();
    expect(screen.queryByTestId("story-bar", { includeHiddenElements: true }) !== null).toBe(bar);
  });
});
