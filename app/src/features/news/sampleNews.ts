/**
 * Sample news for a university without a backend, always shown with the "demo" label. Every
 * item is invented, with addresses of `example.org`, a domain that belongs to nobody.
 */
import type { NewsFeed, NewsItem, NewsType } from "../../lib/api/news";
import type { Department } from "../../lib/api/universities";

type SampleNotice = {
  title: string;
  day: number;
  type: NewsType;
  text: string;
  /** Which level publishes it: the university, the department, or its first two courses. */
  place: "university" | "department" | "courses";
};

const NOTICES: readonly SampleNotice[] = [
  {
    title: "Borse di studio per l'anno 2027",
    day: 22,
    type: "calls",
    place: "university",
    text: "Il bando delle borse di studio è aperto fino al 31 gennaio.",
  },
  {
    title: "Chiusura per le feste",
    day: 20,
    type: "other",
    place: "university",
    text: "Gli uffici restano chiusi dal 24 dicembre al 6 gennaio.",
  },
  {
    title: "Seminario sull'intelligenza artificiale",
    day: 18,
    type: "events",
    place: "department",
    text: "Il seminario si tiene in aula magna alle 15.",
  },
  {
    title: "Tirocini presso aziende del territorio",
    day: 15,
    type: "internships",
    place: "department",
    text: "Le domande di tirocinio si presentano alla segreteria didattica.",
  },
  {
    title: "Appello straordinario di gennaio",
    day: 12,
    type: "exams",
    place: "courses",
    text: "L'appello straordinario si tiene il 15 gennaio in aula 3.",
  },
  {
    title: "Lezioni sospese il 10 dicembre",
    day: 9,
    type: "teaching",
    place: "courses",
    text: "Le lezioni del 10 dicembre sono sospese per un'assemblea.",
  },
  {
    title: "Sessione di laurea di dicembre",
    day: 5,
    type: "graduation",
    place: "department",
    text: "Le domande di laurea si presentano entro il 30 novembre.",
  },
];

/** Sample news of a department and of its university, newest first, in December 2026. */
export function sampleFeed(department: Department): NewsFeed {
  const courses = department.degreeCourses.slice(0, 2).map(({ id }) => id);
  return {
    news: NOTICES.map((notice, index) => sampleItem(notice, index, department.id, courses)),
    collectedAt: "2026-12-30T08:00:00Z",
  };
}

function sampleItem(
  notice: SampleNotice,
  index: number,
  departmentId: string,
  courses: string[],
): NewsItem {
  const day = String(notice.day).padStart(2, "0");
  return {
    // The university notices are the same in every department, the others are its own.
    url:
      notice.place === "university"
        ? `https://example.org/news/${index + 1}`
        : `https://example.org/${departmentId}/news/${index + 1}`,
    title: notice.title,
    publishedAt: `2026-12-${day}T09:00:00+01:00`,
    department: notice.place === "university" ? null : departmentId,
    courses: notice.place === "courses" ? courses : [],
    type: notice.type,
    author: null,
    paragraphs: [notice.text],
    links: [{ text: "Pagina di esempio", url: "https://example.org/" }],
    language: "it",
  };
}
