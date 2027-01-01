import type { Page } from "@playwright/test";

// Only a type, generated from the contract: an answer that the backend could not give fails the
// type check.
import type { components } from "../../app/src/lib/api/schema";
import { answerForCourse } from "./courseAnswers";

type SubjectCatalogue = components["schemas"]["SubjectCatalogue"];

/** Invented subjects for the two degree courses in physics of the invented index. */
const catalogues: Record<string, SubjectCatalogue> = {
  "l-30": {
    academicYear: "2026/2027",
    collectedAt: "2026-12-30T08:00:00Z",
    subjects: [
      { code: "9001", name: "Meccanica classica", credits: 9, years: [1], semester: "first" },
      { code: "9002", name: "Laboratorio di fisica", credits: 6, years: [1], semester: "fullYear" },
      { code: "9003", name: "Elettromagnetismo", credits: 9, years: [2], semester: "second" },
    ],
  },
  "lm-17": {
    academicYear: "2026/2027",
    collectedAt: "2026-12-30T08:00:00Z",
    subjects: [
      { code: "9101", name: "Fisica teorica", credits: 9, years: [1], semester: "first" },
      { code: "9102", name: "Astrofisica", credits: 6, years: [2], semester: "second" },
    ],
  },
};

/** Answers the requests for the subjects of both courses with the invented ones. */
export async function answerSubjects(page: Page): Promise<void> {
  for (const [courseId, catalogue] of Object.entries(catalogues)) {
    await answerForCourse(page, courseId, "subjects", catalogue);
  }
}
