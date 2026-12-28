import { renderHook, waitFor } from "@testing-library/react-native";

import { SETTINGS_KEY } from "../lib/storage/settingsStorage";
import { fakeStore } from "../testing/fakeStore";
import { DEFAULT_SETTINGS, type Settings } from "./settings";
import { useStoredSettings } from "./useStoredSettings";

describe("useStoredSettings", () => {
  it("gives null until the settings are read, then the stored settings", async () => {
    // arrange
    const stored = { ...DEFAULT_SETTINGS, theme: "notte" };
    const store = fakeStore({ [SETTINGS_KEY]: JSON.stringify(stored) });

    const seen: (Settings | null)[] = [];

    // act
    const { result } = await renderHook(() => {
      const settings = useStoredSettings(store);
      seen.push(settings);
      return settings;
    });

    // assert
    expect(seen[0]).toBeNull();
    await waitFor(() => expect(result.current).toEqual(stored));
  });
});
