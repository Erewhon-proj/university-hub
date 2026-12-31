import { texts } from "./texts";

describe("texts", () => {
  it.each([
    ["it", 1, null, "1 notizia · aggiornate alle 22:33"],
    ["it", 42, null, "42 notizie · aggiornate alle 22:33"],
    ["it", 42, "29 dic", "42 notizie · aggiornate il 29 dic alle 22:33"],
    ["en", 1, null, "1 news item · updated at 22:33"],
    ["en", 42, null, "42 news items · updated at 22:33"],
    ["en", 42, "29 Dec", "42 news items · updated on 29 Dec at 22:33"],
  ] as const)("in %s counts %i loaded news, on the day %s", (language, count, day, line) => {
    // act
    const written = texts[language].news.collected(count, "22:33", day);

    // assert
    expect(written).toBe(line);
  });
});
