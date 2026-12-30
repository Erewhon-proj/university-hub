import type { NewsType } from "../../lib/api/news";
import { newsItem } from "../../testing/newsItem";
import { sampleCourse } from "../../testing/sampleUniversity";
import {
  ALL_TYPES,
  defaultFilters,
  filtersFor,
  parseFilters,
  toggleType,
  visibleNews,
  type NewsFilters,
  type StoredFilters,
} from "./filters";

const NOW = new Date(2026, 11, 30, 10, 0);

const university = newsItem({ url: "u", department: null, type: "calls", title: "Borse" });
const department = newsItem({ url: "d", type: "teaching" });
const course = newsItem({ url: "c", courses: ["l-01"], type: "exams" });
const otherCourse = newsItem({ url: "o", courses: ["l-02"], type: "exams" });
const old = newsItem({ url: "old", department: null, publishedAt: "2026-06-01T09:00:00Z" });
const ITEMS = [university, department, course, otherCourse, old];

/** The addresses of the news listed with these filters. */
function listed(filters: NewsFilters, query = "", savedOnly = false): string[] {
  return visibleNews({ items: ITEMS, filters, query, savedOnly, now: NOW }).map(({ url }) => url);
}

describe("defaultFilters", () => {
  it("selects the university, the department, the course, every type and all time", () => {
    // act
    const filters = defaultFilters("science", sampleCourse);

    // assert
    expect(filters).toEqual({
      sources: ["university", "department:science", "course:science:l-01"],
      types: ALL_TYPES,
      period: { kind: "all" },
    });
  });
});

describe("filtersFor", () => {
  const chosen: NewsFilters = { ...defaultFilters("science", sampleCourse), types: ["exams"] };
  const stored: StoredFilters = { departmentId: "science", courseId: "l-01", filters: chosen };

  it.each([
    ["nothing is stored", null, "science", sampleCourse, false],
    ["they are of another department", stored, "arts", sampleCourse, false],
    ["they are of another course", stored, "science", null, false],
    ["they are of this choice", stored, "science", sampleCourse, true],
  ])("chooses the filters when %s", (_case, saved, departmentId, course, kept) => {
    // act
    const filters = filtersFor(saved, departmentId, course);

    // assert
    expect(filters).toEqual(kept ? chosen : defaultFilters(departmentId, course));
  });
});

describe("visibleNews", () => {
  const defaults = defaultFilters("science", sampleCourse);

  it("lists the news of the selected sources in the given order", () => {
    // act
    const urls = listed(defaults);

    // assert
    expect(urls).toEqual(["u", "d", "c", "old"]);
  });

  it("lists only the selected types", () => {
    // act
    const urls = listed({ ...defaults, types: ["exams"] });

    // assert
    expect(urls).toEqual(["c"]);
  });

  it("lists only the news of the period", () => {
    // act
    const urls = listed({ ...defaults, period: { kind: "lastDays", days: 30 } });

    // assert
    expect(urls).toEqual(["u", "d", "c"]);
  });

  it("lists only the news that match the search", () => {
    // act
    const urls = listed(defaults, "borse");

    // assert
    expect(urls).toEqual(["u"]);
  });

  it("does not filter the saved news by source", () => {
    // act
    const urls = listed({ ...defaults, sources: [] }, "", true);

    // assert
    expect(urls).toEqual(["u", "d", "c", "o", "old"]);
  });

  it("lists nothing when nothing matches", () => {
    // act
    const urls = listed(defaults, "mensa");

    // assert
    expect(urls).toEqual([]);
  });
});

describe("parseFilters", () => {
  const valid: StoredFilters = {
    departmentId: "science",
    courseId: null,
    filters: {
      sources: ["university", "course:science:l-01"],
      types: ["exams"],
      period: { kind: "range", from: "2026-12-01", to: "2026-12-10" },
    },
  };

  it.each([
    ["all time", { kind: "all" }],
    ["the last days", { kind: "lastDays", days: 7 }],
    ["a range", { kind: "range", from: "2026-12-01", to: "2026-12-10" }],
  ])("reads stored filters with %s", (_case, period) => {
    // arrange
    const raw = { ...valid, filters: { ...valid.filters, period } };

    // act
    const stored = parseFilters(raw);

    // assert
    expect(stored).toEqual(raw);
  });

  it.each([
    ["nothing", null],
    ["no department", { ...valid, departmentId: 3 }],
    ["a wrong course", { ...valid, courseId: 3 }],
    ["no sources", { ...valid, filters: { ...valid.filters, sources: "all" } }],
    ["an unknown source", { ...valid, filters: { ...valid.filters, sources: ["ersu"] } }],
    [
      "a source without its department",
      { ...valid, filters: { ...valid.filters, sources: ["department", "course:l-01"] } },
    ],
    ["an unknown type", { ...valid, filters: { ...valid.filters, types: ["canteen"] } }],
    ["no period", { ...valid, filters: { ...valid.filters, period: null } }],
    [
      "other days",
      { ...valid, filters: { ...valid.filters, period: { kind: "lastDays", days: 3 } } },
    ],
    [
      "a bad range",
      {
        ...valid,
        filters: { ...valid.filters, period: { kind: "range", from: "ieri", to: "2026-12-10" } },
      },
    ],
    ["an unknown period", { ...valid, filters: { ...valid.filters, period: { kind: "week" } } }],
  ])("refuses %s", (_case, raw) => {
    // act
    const parse = () => parseFilters(raw);

    // assert
    expect(parse).toThrow();
  });
});

describe("toggleType", () => {
  it.each<[string, NewsType[], NewsType, NewsType[]]>([
    ["removes a chosen type", ["exams", "calls"], "exams", ["calls"]],
    [
      "adds a type in the order of the list",
      ["exams", "events"],
      "teaching",
      ["exams", "teaching", "events"],
    ],
    ["adds a type to none", [], "other", ["other"]],
  ])("%s", (_, types, type, expected) => {
    // act
    const next = toggleType(types, type);

    // assert
    expect(next).toEqual(expected);
  });
});
