import { renderHook, waitFor } from "@testing-library/react-native";

import { DEFAULT_SETTINGS, type Settings } from "../../settings/settings";
import { fakeStore } from "../../testing/fakeStore";
import { loadSettings, SETTINGS_KEY } from "./settingsStorage";
import { useStored } from "./useStored";

describe("useStored", () => {
  it("gives null until the value is read, then the stored value", async () => {
    // arrange
    const stored = { ...DEFAULT_SETTINGS, theme: "notte" };
    const store = fakeStore({ [SETTINGS_KEY]: JSON.stringify(stored) });

    const seen: (Settings | null)[] = [];

    // act
    const { result } = await renderHook(() => {
      const settings = useStored(store, loadSettings);
      seen.push(settings);
      return settings;
    });

    // assert
    expect(seen[0]).toBeNull();
    await waitFor(() => expect(result.current).toEqual(stored));
  });
});
