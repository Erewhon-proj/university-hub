import { render, screen } from "@testing-library/react-native";

import { withSafeArea } from "../../testing/withSafeArea";
import { OpenerProvider } from "../opening/OpenerContext";
import { StoryView } from "./StoryView";

describe("StoryView", () => {
  it("shows nothing when there is no post", async () => {
    // act
    await render(
      withSafeArea(
        <OpenerProvider>
          <StoryView
            stories={[]}
            index={0}
            onIndex={() => {}}
            describe={() => ({ channelName: "", age: "", isNew: false })}
          />
        </OpenerProvider>,
      ),
    );

    // assert
    expect(screen.queryByRole("button")).toBeNull();
  });
});
