import { mattina, notte, selectTheme, type Theme } from "./themes";

describe("selectTheme", () => {
  it.each<[string | null | undefined, Theme]>([
    ["light", mattina],
    ["dark", notte],
    [null, mattina],
    [undefined, mattina],
  ])("for the device scheme %p gives the right theme", (colorScheme, expected) => {
    // arrange
    const scheme = colorScheme;

    // act
    const theme = selectTheme(scheme);

    // assert
    expect(theme).toBe(expected);
  });
});
