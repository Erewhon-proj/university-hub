import { expect } from "@playwright/test";
import type { DataTable } from "playwright-bdd";

import { backendURL } from "../addresses";
import { Given, Then, When } from "../fixtures";

Given("the student opens the app for the first time", async ({ homePage, firstLaunchPage }) => {
  // arrange
  await homePage.open();
  await expect(firstLaunchPage.title()).toBeVisible();
});

Given(
  "the student studies at the {string} of the {string}",
  async ({ homePage, firstLaunchPage }, department: string, university: string) => {
    // arrange
    await homePage.open();
    await firstLaunchPage.choose(university, department);
  },
);

Given("the backend has stopped answering", async ({ page }) => {
  // arrange
  await page.route(`${backendURL}/**`, (route) => route.abort());
});

When(
  "the student chooses {string}, {string} and {string}",
  async ({ firstLaunchPage }, university: string, department: string, course: string) => {
    // act
    await firstLaunchPage.choose(university, department, course);
  },
);

When(
  "the student switches to the {string}, course {string}",
  async ({ homePage }, department: string, course: string) => {
    // act
    await homePage.changeDepartment(department, course);
  },
);

When("the student opens the contacts from Home", async ({ homePage }) => {
  // act
  await homePage.openContacts();
});

When("the student opens the app again", async ({ homePage }) => {
  // act
  await homePage.open();
});

When("the student closes the message {string}", async ({ appShell }, title: string) => {
  // act
  await appShell.closeMessage(title);
});

Then(
  "Home shows {string} and {string}",
  async ({ homePage }, university: string, department: string) => {
    // assert
    await expect(homePage.switcher(university, department)).toBeVisible();
  },
);

Then(
  "the contacts of the {string} are shown:",
  async ({ infoPage }, office: string, contacts: DataTable) => {
    // assert
    await expect(infoPage.office(office)).toBeVisible();
    for (const [contact] of contacts.raw()) {
      await expect(infoPage.contact(contact)).toBeVisible();
    }
  },
);

Then("the {string} icon stays visible", async ({ appShell }, name: string) => {
  // assert
  await expect(appShell.icon(name)).toBeVisible();
});
