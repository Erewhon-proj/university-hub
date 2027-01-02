import { expect } from "@playwright/test";
import type { DataTable } from "playwright-bdd";

import { Given, Then, When } from "../fixtures";
import type { AppShell } from "../pages/app-shell.page";
import type { BookletPage } from "../pages/booklet.page";
import type { SubjectsPage } from "../pages/subjects.page";
import { answerExams } from "../testData/exams";
import { answerSubjects } from "../testData/subjects";

type SelectionPages = { appShell: AppShell; bookletPage: BookletPage; subjectsPage: SubjectsPage };

/** Selects a subject from the catalogue and goes back to the booklet. */
async function selectSubject(
  { appShell, bookletPage, subjectsPage }: SelectionPages,
  subject: string,
): Promise<void> {
  await appShell.openTab("Libretto");
  await bookletPage.openSubjects();
  await subjectsPage.select(subject);
  await subjectsPage.goBack();
}

Given(
  "the student studies {string} at the {string} of the {string}",
  async (
    { page, homePage, firstLaunchPage },
    course: string,
    department: string,
    university: string,
  ) => {
    // arrange
    await answerSubjects(page);
    await answerExams(page);
    await homePage.open();
    await firstLaunchPage.choose(university, department, course);
  },
);

Given(
  "the student has selected {string} from the catalogue",
  async ({ appShell, bookletPage, subjectsPage }, subject: string) => {
    // arrange
    await selectSubject({ appShell, bookletPage, subjectsPage }, subject);
    await expect(bookletPage.subjects()).toHaveCount(1);
  },
);

Given(
  "the student has added {string} with {int} credits by hand",
  async ({ bookletPage, subjectsPage }, name: string, credits: number) => {
    // arrange
    await bookletPage.openSubjects();
    await subjectsPage.addByHand(name, credits);
    await expect(bookletPage.credits(name)).toBeVisible();
  },
);

Given(
  "the student has recorded {int} for {string}",
  async ({ bookletPage }, grade: number, subject: string) => {
    // arrange
    await bookletPage.recordGrade(subject, grade);
    await expect(bookletPage.grade(subject, grade)).toBeVisible();
  },
);

When(
  "the student selects {string} from the catalogue",
  async ({ appShell, bookletPage, subjectsPage }, subject: string) => {
    // act
    await selectSubject({ appShell, bookletPage, subjectsPage }, subject);
  },
);

When(
  "the student adds {string} with {int} credits by hand",
  async ({ bookletPage, subjectsPage }, name: string, credits: number) => {
    // act
    await bookletPage.openSubjects();
    await subjectsPage.addByHand(name, credits);
  },
);

When(
  "the student adds every subject of year {int}",
  async ({ appShell, bookletPage, subjectsPage }, year: number) => {
    // act
    await appShell.openTab("Libretto");
    await bookletPage.openSubjects();
    await subjectsPage.selectYear(year);
    await subjectsPage.goBack();
  },
);

When(
  "the student adds {string} from the course {string}",
  async ({ appShell, bookletPage, subjectsPage }, subject: string, course: string) => {
    // act
    await appShell.openTab("Libretto");
    await bookletPage.openSubjects();
    await subjectsPage.openOtherCourse(course);
    await subjectsPage.select(subject);
  },
);

When(
  "the student records {int} for {string}",
  async ({ bookletPage }, grade: number, subject: string) => {
    // act
    await bookletPage.recordGrade(subject, grade);
  },
);

Then(
  "the booklet shows these subjects:",
  async ({ appShell, bookletPage }, subjects: DataTable) => {
    // assert
    await appShell.openTab("Libretto");
    const expected = subjects.raw();
    // The count comes first, so an extra or a repeated subject fails too.
    await expect(bookletPage.subjects()).toHaveCount(expected.length);
    for (const [name, credits] of expected) {
      await expect(bookletPage.credits(name)).toHaveText(credits);
    }
  },
);

Then(
  "the booklet shows {int} for {string}",
  async ({ appShell, bookletPage }, grade: number, subject: string) => {
    // assert
    await appShell.openTab("Libretto");
    await expect(bookletPage.grade(subject, grade)).toBeVisible();
  },
);

Then("the weighted average is {string}", async ({ bookletPage }, average: string) => {
  // assert
  await expect(bookletPage.average()).toContainText(average);
});

Then("the passed credits are {string}", async ({ bookletPage }, credits: string) => {
  // assert
  await expect(bookletPage.passedCredits()).toContainText(credits);
});

Then("the missing credits are {string}", async ({ bookletPage }, missing: string) => {
  // assert
  await expect(bookletPage.passedCredits()).toContainText(missing);
});
