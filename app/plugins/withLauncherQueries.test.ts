import { addLauncherQuery } from "./withLauncherQueries";

const LAUNCHER_INTENT = {
  action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
  category: [{ $: { "android:name": "android.intent.category.LAUNCHER" } }],
};

const BROWSER_INTENT = {
  action: [{ $: { "android:name": "android.intent.action.VIEW" } }],
  data: [{ $: { "android:scheme": "https" } }],
};

describe("addLauncherQuery", () => {
  it.each([
    ["a manifest without queries", undefined, [{ intent: [LAUNCHER_INTENT] }]],
    [
      "a manifest that queries other intents",
      [{ intent: [BROWSER_INTENT] }],
      [{ intent: [BROWSER_INTENT] }, { intent: [LAUNCHER_INTENT] }],
    ],
    [
      "a manifest that already queries the startable apps",
      [{ intent: [BROWSER_INTENT, LAUNCHER_INTENT] }],
      [{ intent: [BROWSER_INTENT, LAUNCHER_INTENT] }],
    ],
  ])("declares the startable apps once in %s", (_case, queries, expected) => {
    // arrange
    const androidManifest = { manifest: { $: {}, queries } };

    // act
    const changed = addLauncherQuery(androidManifest);

    // assert
    expect(changed.manifest.queries).toEqual(expected);
  });
});
