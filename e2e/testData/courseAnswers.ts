import type { Page } from "@playwright/test";

import { appURL, backendURL } from "../addresses";

/**
 * Answers the requests for some data of a degree course in place of the backend, which would read
 * them from the live site of a university. Every other request still reaches the real backend.
 */
export async function answerForCourse(
  page: Page,
  courseId: string,
  data: "subjects" | "exams",
  json: unknown,
): Promise<void> {
  await page.route(`${backendURL}/v1/degree-courses/${courseId}/${data}`, (route) =>
    route.fulfill({
      json,
      // The app and the backend have two ports, so the browser asks for this permission.
      headers: { "Access-Control-Allow-Origin": appURL },
    }),
  );
}
