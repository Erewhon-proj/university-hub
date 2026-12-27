import { expect } from "@playwright/test";

import { Given, Then, When } from "../fixtures";

Given("the student is on the Home page", async ({ homePage }) => {
  // arrange
  await homePage.open();
});

Given("the student is on the News page", async ({ newsPage }) => {
  // arrange
  await newsPage.open();
});

When("the student opens the {string} tab", async ({ appShell }, tab: string) => {
  // act
  await appShell.openTab(tab);
});

Then("the {string} page is shown", async ({ appShell }, title: string) => {
  // assert
  await expect(appShell.title(title)).toBeVisible();
});

Then("the {string} tab is selected", async ({ appShell }, tab: string) => {
  // assert
  await expect(appShell.selectedTab()).toHaveAccessibleName(tab);
});

// The web export holds a ready-made page for every address, so the tabs work as plain links even
// when the code of the app does not start. Only the app itself changes page without a new load.
Then("the app has not reloaded", ({ pageLoads }) => {
  // assert
  expect(pageLoads).toHaveLength(1);
});
