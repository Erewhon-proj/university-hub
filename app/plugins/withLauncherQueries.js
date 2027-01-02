// @ts-check
/**
 * Lets the Android app see the other apps that can be started, so that a service of the catalogue
 * opens its own app when it is installed. Since Android 11 an app sees only the apps that its
 * manifest declares in `<queries>`. The catalogue comes from each university, so the manifest
 * cannot name its apps: it declares the intent that every startable app answers instead.
 */
const { withAndroidManifest } = require("expo/config-plugins");

const MAIN = "android.intent.action.MAIN";
const LAUNCHER = "android.intent.category.LAUNCHER";

/**
 * @typedef {{ $: Record<string, string> }} Element
 * @typedef {{ action?: Element[], category?: Element[] }} Intent
 * @typedef {{ intent?: Intent[] }} Query
 */

/**
 * Whether an intent of `<queries>` is the one of the startable apps.
 * @param {Intent} intent
 */
function isLauncherIntent(intent) {
  const actions = (intent.action ?? []).map((action) => action.$["android:name"]);
  const categories = (intent.category ?? []).map((category) => category.$["android:name"]);
  return actions.includes(MAIN) && categories.includes(LAUNCHER);
}

/**
 * Adds the intent of the startable apps to the `<queries>` of a manifest, once.
 * @param {any} androidManifest the manifest as `withAndroidManifest` reads it
 * @returns {any} the same manifest, changed
 */
function addLauncherQuery(androidManifest) {
  const manifest = androidManifest.manifest;
  /** @type {Query[]} */
  const queries = manifest.queries ?? [];
  manifest.queries = queries;
  const intents = queries.flatMap((query) => query.intent ?? []);
  if (!intents.some(isLauncherIntent)) {
    queries.push({
      intent: [
        {
          action: [{ $: { "android:name": MAIN } }],
          category: [{ $: { "android:name": LAUNCHER } }],
        },
      ],
    });
  }
  return androidManifest;
}

/** @param {any} config */
function withLauncherQueries(config) {
  return withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = addLauncherQuery(modConfig.modResults);
    return modConfig;
  });
}

module.exports = withLauncherQueries;
module.exports.addLauncherQuery = addLauncherQuery;
