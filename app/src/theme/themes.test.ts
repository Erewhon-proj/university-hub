import type { ThemeChoice } from "../settings/settings";
import { mattina, notte, selectTheme, type Theme } from "./themes";

describe("selectTheme", () => {
  it.each<[ThemeChoice, string | null | undefined, Theme]>([
    ["automatic", "light", mattina],
    ["automatic", "dark", notte],
    ["automatic", null, mattina],
    ["automatic", undefined, mattina],
    ["mattina", "dark", mattina],
    ["notte", "light", notte],
  ])(
    "for the choice %p and the device scheme %p gives the right theme",
    (choice, scheme, expected) => {
      // act
      const theme = selectTheme(choice, scheme);

      // assert
      expect(theme).toBe(expected);
    },
  );
});
