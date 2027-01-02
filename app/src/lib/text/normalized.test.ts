import { normalized } from "./normalized";

describe("normalized", () => {
  it.each([
    ["Università", "universita"],
    ["CAFFÈ Più", "caffe piu"],
    ["mensa", "mensa"],
  ])("gives %p as %p", (text, expected) => {
    // act
    const result = normalized(text);

    // assert
    expect(result).toBe(expected);
  });
});
