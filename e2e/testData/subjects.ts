import type { Page } from "@playwright/test";

// Only a type, generated from the contract: an answer that the backend could not give fails the
// type check.
import type { components } from "../../app/src/lib/api/schema";
import { appURL, backendURL } from "../addresses";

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

/**
 * Answers the requests for the subjects in place of the backend, which would read them from the
 * live site of a university. Every other request still reaches the real backend.
 */
export async function answerSubjects(page: Page): Promise<void> {
  for (const [courseId, catalogue] of Object.entries(catalogues)) {
    await page.route(`${backendURL}/v1/degree-courses/${courseId}/subjects`, (route) =>
      route.fulfill({
        json: catalogue,
        // The app and the backend have two ports, so the browser asks for this permission.
        headers: { "Access-Control-Allow-Origin": appURL },
      }),
    );
  }
}
