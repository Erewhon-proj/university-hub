import type { Settings } from "./settings";

const SCHEME = /^https?:\/\//i;

/** The backend of a developer's own computer, for a build that names no other. */
const LOCAL_BACKEND = "http://localhost:8000";

/**
 * Turns what the user wrote into a backend address the app can use: no spaces around it,
 * `http://` when no scheme is written, and no final slash.
 * Gives `null` for an empty text: the address is refused and the saved one stays.
 */
export function normalizeBackendAddress(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }
  const withScheme = SCHEME.test(trimmed) ? trimmed : `http://${trimmed}`;
  return withScheme.replace(/\/+$/, "");
}

/**
 * The backend to use for a university.
 * A university without a backend in the index stays without one, so its community data is
 * demo. Every other one uses `address`, the one the app is using, in place of the index's own
 * value: the index says `localhost`, which a phone cannot reach.
 */
export function backendFor(universityBackend: string | null, address: string): string | null {
  return universityBackend === null ? null : address;
}

/**
 * The address a build of the app starts from: the one it was configured with, or the local
 * backend when there is none.
 */
export function defaultBackendAddress(configured: string | undefined): string {
  return normalizeBackendAddress(configured ?? "") ?? LOCAL_BACKEND;
}

// Expo replaces this exact text with the value when it builds the app, so it must be written in
// full and not read in another way.
const BUILD_DEFAULT = defaultBackendAddress(process.env.EXPO_PUBLIC_BACKEND_ADDRESS);

/** The backend address in use: the one the user wrote, or the default of the build. */
export function backendAddress(settings: Pick<Settings, "backendAddress">): string {
  return settings.backendAddress ?? BUILD_DEFAULT;
}

/**
 * What to store for a normalized address the user saved. The default gives `null`, so that
 * saving it without a change does not count as an address of the user.
 */
export function addressToStore(
  address: string,
  buildDefault: string = BUILD_DEFAULT,
): string | null {
  return address === buildDefault ? null : address;
}
