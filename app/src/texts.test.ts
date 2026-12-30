import { texts } from "./texts";

describe("texts", () => {
  it.each([
    ["it", 1, "1 notizia · aggiornate alle 22:33"],
    ["it", 42, "42 notizie · aggiornate alle 22:33"],
    ["en", 1, "1 news item · updated at 22:33"],
    ["en", 42, "42 news items · updated at 22:33"],
  ] as const)("in %s counts %i loaded news with the right word", (language, count, line) => {
    // act
    const written = texts[language].news.collected(count, "22:33");

    // assert
    expect(written).toBe(line);
  });
});
