import {
  addressToStore,
  backendAddress,
  backendFor,
  defaultBackendAddress,
  normalizeBackendAddress,
} from "./backendAddress";

describe("backendFor", () => {
  it.each([
    ["no backend for a university without one", null, null],
    [
      "the saved address for a university with one",
      "http://localhost:8000/",
      "http://hub.test:8000",
    ],
  ])("gives %s", (_case, universityBackend, expected) => {
    // act
    const backend = backendFor(universityBackend, "http://hub.test:8000");

    // assert
    expect(backend).toBe(expected);
  });
});

describe("normalizeBackendAddress", () => {
  it.each([
    ["http:// for an address without a scheme", "hub.test:8000", "http://hub.test:8000"],
    ["the same address when it starts with https://", "https://hub.test", "https://hub.test"],
    ["no trailing slashes", "http://hub.test:8000//", "http://hub.test:8000"],
    ["no spaces around the address", " hub.test:8000 ", "http://hub.test:8000"],
    ["null for a text of only spaces", " ", null],
  ])("gives %s", (_case, text, expected) => {
    // act
    const address = normalizeBackendAddress(text);

    // assert
    expect(address).toBe(expected);
  });
});

describe("defaultBackendAddress", () => {
  it.each([
    ["the local backend without a configured address", undefined, "http://localhost:8000"],
    ["the local backend for an empty address", "", "http://localhost:8000"],
    ["the configured address, normalized", "https://hub.test/", "https://hub.test"],
  ])("gives %s", (_case, configured, expected) => {
    // act
    const address = defaultBackendAddress(configured);

    // assert
    expect(address).toBe(expected);
  });
});

describe("backendAddress", () => {
  const buildDefault = defaultBackendAddress(process.env.EXPO_PUBLIC_BACKEND_ADDRESS);

  it.each([
    ["the address the user wrote", "http://hub.test:8000", "http://hub.test:8000"],
    ["the default of the build when the user wrote none", null, buildDefault],
  ])("gives %s", (_case, written, expected) => {
    // act
    const address = backendAddress({ backendAddress: written });

    // assert
    expect(address).toBe(expected);
  });
});

describe("addressToStore", () => {
  it.each([
    ["an address different from the default", "http://192.168.1.5:8000", "http://192.168.1.5:8000"],
    ["nothing for the default, so a new version can change it", "https://hub.test", null],
  ])("gives %s", (_case, address, expected) => {
    // act
    const stored = addressToStore(address, "https://hub.test");

    // assert
    expect(stored).toBe(expected);
  });
});
