const SCHEME = /^https?:\/\//i;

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
 * demo. Every other one uses the address saved in the settings, in place of the index's own
 * value: the index says `localhost`, which a phone cannot reach.
 */
export function backendFor(universityBackend: string | null, address: string): string | null {
  return universityBackend === null ? null : address;
}
