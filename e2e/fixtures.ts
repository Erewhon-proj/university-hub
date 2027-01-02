import { expect } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

import { AppShell } from "./pages/app-shell.page";
import { BookletPage } from "./pages/booklet.page";
import { ExamsPage } from "./pages/exams.page";
import { FirstLaunchPage } from "./pages/first-launch.page";
import { HomePage } from "./pages/home.page";
import { InfoPage } from "./pages/info.page";
import { NewsPage } from "./pages/news.page";
import { SubjectsPage } from "./pages/subjects.page";

type PageObjects = {
  appShell: AppShell;
  bookletPage: BookletPage;
  examsPage: ExamsPage;
  firstLaunchPage: FirstLaunchPage;
  homePage: HomePage;
  infoPage: InfoPage;
  newsPage: NewsPage;
  subjectsPage: SubjectsPage;
};

type AppChecks = {
  /** The address of every page the browser asks for. Moving inside the app adds none. */
  pageLoads: string[];
  noAppErrors: void;
};

/** The Playwright test, which gives every step the Page Objects it asks for. */
export const test = base.extend<PageObjects & AppChecks>({
  appShell: async ({ page }, use) => use(new AppShell(page)),
  bookletPage: async ({ page }, use) => use(new BookletPage(page)),
  examsPage: async ({ page }, use) => use(new ExamsPage(page)),
  firstLaunchPage: async ({ page }, use) => use(new FirstLaunchPage(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  infoPage: async ({ page }, use) => use(new InfoPage(page)),
  newsPage: async ({ page }, use) => use(new NewsPage(page)),
  subjectsPage: async ({ page }, use) => use(new SubjectsPage(page)),
  // Automatic, so that it listens before the first page opens.
  pageLoads: [
    async ({ page }, use) => {
      const addresses: string[] = [];
      // The request comes before the new page can be seen, so no assertion runs too early.
      page.on("request", (request) => {
        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
          addresses.push(request.url());
        }
      });
      await use(addresses);
    },
    { auto: true },
  ],
  // Automatic, so that an error in the code of the app fails any scenario.
  noAppErrors: [
    async ({ context }, use) => {
      const errors: Error[] = [];
      context.on("weberror", (webError) => errors.push(webError.error()));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export const { Given, When, Then } = createBdd(test);
