import { setStringAsync } from "expo-clipboard";

import { copyText } from "./clipboard";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));

describe("copyText", () => {
  it.each<[string, () => Promise<boolean>, boolean]>([
    ["tells that the text was copied", () => Promise.resolve(true), true],
    ["tells that the phone did not copy it", () => Promise.resolve(false), false],
    ["gives false when the copy fails", () => Promise.reject(new Error("Not allowed")), false],
  ])("%s", async (_case, answer, expected) => {
    // arrange
    jest.mocked(setStringAsync).mockImplementation(answer);

    // act
    const copied = await copyText("https://site.example.org/start");

    // assert
    expect(copied).toBe(expected);
    expect(setStringAsync).toHaveBeenCalledWith("https://site.example.org/start");
  });
});
