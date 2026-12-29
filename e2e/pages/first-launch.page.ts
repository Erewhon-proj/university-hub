import type { Locator, Page } from "@playwright/test";

import { ChoiceSteps } from "./choice-steps";

/** What the app shows at any address until the student has chosen where they study. */
export class FirstLaunchPage {
  private readonly steps: ChoiceSteps;

  constructor(private readonly page: Page) {
    this.steps = new ChoiceSteps(page);
  }

  title(): Locator {
    return this.page.getByRole("heading", { name: "Da dove vuoi iniziare?", exact: true });
  }

  /** The course is asked only by a department that has some. */
  async choose(university: string, department: string, course?: string): Promise<void> {
    await this.steps.choose(university, department, ...(course ? [course] : []));
  }
}
