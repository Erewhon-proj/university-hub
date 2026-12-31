import { newsItem } from "../../testing/newsItem";
import { matchesSearch, normalized } from "./search";

describe("normalized", () => {
  it("drops case and accents", () => {
    // act
    const text = normalized("Università di PERÒ");

    // assert
    expect(text).toBe("universita di pero");
  });
});

describe("matchesSearch", () => {
  const item = newsItem({
    title: "Esami di Analisi",
    paragraphs: ["Prima riga.", "L'aula è cambiata."],
    author: "Teacher Uno",
  });

  it.each([
    ["an empty search", "", true],
    ["spaces only", "   ", true],
    ["the title, with another case", "ANALISI", true],
    ["a paragraph, without accents", "aula e cambiata", true],
    ["the author", "teacher", true],
    ["a word that is nowhere", "mensa", false],
  ])("matches %s: %s", (_case, query, expected) => {
    // act
    const matches = matchesSearch(item, query);

    // assert
    expect(matches).toBe(expected);
  });

  it("does not match an author that is missing", () => {
    // act
    const matches = matchesSearch(newsItem({ author: null }), "teacher");

    // assert
    expect(matches).toBe(false);
  });
});
