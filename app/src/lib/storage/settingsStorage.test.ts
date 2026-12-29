import { DEFAULT_SETTINGS, type Settings } from "../../settings/settings";
import { fakeStore } from "../../testing/fakeStore";
import type { KeyValueStore } from "./keyValueStore";
import { loadSettings, SETTINGS_KEY, saveSettings } from "./settingsStorage";

/** A store whose reading fails, as on a browser that blocks local storage. */
function unreadableStore(): KeyValueStore {
  return {
    ...fakeStore(),
    getItem: () => Promise.reject(new Error("storage is blocked")),
  };
}

describe("loadSettings", () => {
  it.each([
    ["the stored text is not JSON", () => fakeStore({ [SETTINGS_KEY]: "{" })],
    ["the store cannot be read", unreadableStore],
  ])("gives the defaults when %s", async (_case, makeStore) => {
    // arrange
    const store = makeStore();

    // act
    const settings = await loadSettings(store);

    // assert
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe("loadSettings and saveSettings", () => {
  const chosen: Settings = {
    theme: "notte",
    language: "en",
    universityId: "demo",
    departmentId: "science",
    degreeCourseId: "l-01",
    accessLevel: "verified",
    backendAddress: "http://hub.test:8000",
  };

  it("gives back the settings it saved", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveSettings(store, chosen);
    const loaded = await loadSettings(store);

    // assert
    expect(loaded).toEqual(chosen);
  });

  it("gives the defaults when nothing is stored", async () => {
    // arrange
    const store = fakeStore();

    // act
    const loaded = await loadSettings(store);

    // assert
    expect(loaded).toEqual(DEFAULT_SETTINGS);
  });

  it.each<[keyof Settings, unknown]>([
    ["theme", "rose"],
    ["language", "fr"],
    ["accessLevel", "admin"],
    ["universityId", ""],
    ["departmentId", 7],
    ["degreeCourseId", ""],
    ["backendAddress", ""],
  ])("gives the default %s when the stored one is not valid", async (field, invalid) => {
    // arrange
    const store = fakeStore({ [SETTINGS_KEY]: JSON.stringify({ ...chosen, [field]: invalid }) });

    // act
    const loaded = await loadSettings(store);

    // assert
    expect(loaded).toEqual({ ...chosen, [field]: DEFAULT_SETTINGS[field] });
  });
});
