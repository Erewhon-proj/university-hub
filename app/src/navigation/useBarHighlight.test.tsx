import { act, renderHook } from "@testing-library/react-native";
import { Animated } from "react-native";

import type { OpenButton } from "../features/services/bar";
import { pillTarget, useBarHighlight } from "./useBarHighlight";

// The animations run in JavaScript, as on the web, so the fake timers move them.
jest.mock("../ui/animation", () => ({ useNativeDriver: false }));

// Two fixed tabs of 100 points, and pages of three places of 100 points, 2 points apart.
const sizes = { fixedCount: 2, fixedWidth: 202, pageWidth: 304 };

/** The current number of an animated value. */
function valueOf(value: Animated.Value): number {
  let now = Number.NaN;
  value.stopAnimation((current) => {
    now = current;
  });
  return now;
}

function renderHighlight(open: OpenButton | null, fixedWidth = sizes.fixedWidth) {
  const position = new Animated.Value(0);
  return renderHook(
    ({ button }: { button: OpenButton | null }) =>
      useBarHighlight(button, { ...sizes, fixedWidth, position }, "green"),
    { initialProps: { button: open } },
  );
}

describe("pillTarget", () => {
  it.each<[string, OpenButton, { base: number; attached: 0 | 1 }]>([
    ["the second fixed tab", { zone: "fixed", index: 1 }, { base: 102, attached: 0 }],
    [
      "a place of the second page, past the fixed tabs",
      { zone: "places", page: 1, index: 2 },
      { base: 204 + 306 + 204, attached: 1 },
    ],
  ])("puts the pill under %s", (_case, open, expected) => {
    // act
    const target = pillTarget(open, sizes);

    // assert
    expect(target).toEqual(expected);
  });
});

describe("useBarHighlight", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("puts the pill in place at once the first time", async () => {
    // act
    const { result } = await renderHighlight({ zone: "places", page: 0, index: 1 });

    // assert
    expect(valueOf(result.current.base)).toBe(204 + 102);
    expect(valueOf(result.current.attached)).toBe(1);
    expect(result.current.pill).not.toBeNull();
  });

  it.each<[string, OpenButton, OpenButton]>([
    ["from tab to tab", { zone: "fixed", index: 0 }, { zone: "fixed", index: 1 }],
    [
      "from a tab to a place, across the border",
      { zone: "fixed", index: 1 },
      { zone: "places", page: 0, index: 0 },
    ],
    [
      "from a place to a tab, across the border",
      { zone: "places", page: 1, index: 2 },
      { zone: "fixed", index: 0 },
    ],
  ])("slides %s", async (_case, before, after) => {
    // arrange
    const { result, rerender } = await renderHighlight(before);

    // act
    await rerender({ button: after });
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    // assert
    const expected = pillTarget(after, sizes);
    expect(valueOf(result.current.base)).toBeCloseTo(expected.base);
    expect(valueOf(result.current.attached)).toBeCloseTo(expected.attached);
  });

  it.each<[string, OpenButton | null, number]>([
    ["no button is open", null, sizes.fixedWidth],
    ["the zones are not laid out yet", { zone: "fixed", index: 0 }, 0],
  ])("draws no pill when %s", async (_case, open, fixedWidth) => {
    // act
    const { result } = await renderHighlight(open, fixedWidth);

    // assert
    expect(result.current.pill).toBeNull();
  });

  it("slides again after it was hidden, from where it appears", async () => {
    // arrange
    const { result, rerender } = await renderHighlight({ zone: "fixed", index: 0 });
    await rerender({ button: null });

    // act
    await rerender({ button: { zone: "fixed", index: 1 } });

    // assert
    expect(valueOf(result.current.base)).toBe(102);
  });
});
