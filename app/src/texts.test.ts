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

describe("the ages of a Spotted post", () => {
  it.each([
    ["it", "minutesAgo", 1, "1 minuto fa"],
    ["it", "minutesAgo", 5, "5 minuti fa"],
    ["it", "hoursAgo", 1, "1 ora fa"],
    ["it", "hoursAgo", 3, "3 ore fa"],
    ["it", "daysAgo", 1, "1 giorno fa"],
    ["it", "daysAgo", 4, "4 giorni fa"],
    ["en", "minutesAgo", 1, "1 minute ago"],
    ["en", "minutesAgo", 5, "5 minutes ago"],
    ["en", "hoursAgo", 1, "1 hour ago"],
    ["en", "hoursAgo", 3, "3 hours ago"],
    ["en", "daysAgo", 1, "1 day ago"],
    ["en", "daysAgo", 4, "4 days ago"],
  ] as const)("in %s, %s of %i is %p", (language, unit, count, written) => {
    // act
    const age = texts[language].spotted[unit](count);

    // assert
    expect(age).toBe(written);
  });

  it.each([
    ["it", "3 di 20", "Post di Spotted DMI, ieri"],
    ["en", "3 of 20", "Post from Spotted DMI, ieri"],
  ] as const)("in %s, names the position and a post", (language, position, label) => {
    // act
    const spotted = texts[language].spotted;

    // assert
    expect(spotted.position(3, 20)).toBe(position);
    expect(spotted.postLabel("Spotted DMI", "ieri")).toBe(label);
  });
});
