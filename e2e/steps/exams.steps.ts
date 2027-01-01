import { expect } from "@playwright/test";
import type { DataTable } from "playwright-bdd";

import { Given, Then, When } from "../fixtures";

Given("today is {string}", async ({ page }, day: string) => {
  // arrange
  // Only the date stops, at noon: the app still loads and moves as usual.
  await page.clock.setFixedTime(`${day}T12:00:00`);
});

When("the student opens the next exams", async ({ bookletPage }) => {
  // act
  await bookletPage.openNextExams();
});

Then(
  "the next exams of {string} are:",
  async ({ examsPage }, subject: string, dates: DataTable) => {
    // assert
    // The whole list is compared, so an extra date fails too.
    await expect(examsPage.dates(subject)).toHaveText(dates.raw().map(([date]) => date));
  },
);
