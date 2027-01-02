import { answering, answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { spottedFeed } from "../../testing/spottedFeed";
import { EMPTY_SPOTTED, loadSpotted } from "./spotted";

describe("loadSpotted", () => {
  it("gives the Spotted posts of the department from the backend", async () => {
    // arrange
    const feed = spottedFeed();
    const fakeFetch = answeringPaths({ "/v1/departments/science/spotted": feed });

    // act
    const result = await loadSpotted("http://hub.test", "science", fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: feed });
  });

  it("gives no posts, marked demo, to a university without a backend", async () => {
    // arrange
    const fakeFetch = answering(spottedFeed());

    // act
    const result = await loadSpotted(null, "science", fakeFetch);

    // assert
    expect(result).toEqual({ source: "demo", data: EMPTY_SPOTTED });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it.each([
    [
      "the department is unknown",
      answering({ detail: "Department 'x' not found" }, 404),
      { source: "error", answered: true },
    ],
    ["the network fails", failingNetwork(), { source: "error" }],
  ])("gives the error when %s", async (_case, fakeFetch, expected) => {
    // act
    const result = await loadSpotted("http://hub.test", "x", fakeFetch);

    // assert
    expect(result).toEqual(expected);
  });
});
