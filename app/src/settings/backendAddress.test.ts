import { backendFor, normalizeBackendAddress } from "./backendAddress";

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
    const backendAddress = normalizeBackendAddress(text);

    // assert
    expect(backendAddress).toBe(expected);
  });
});
