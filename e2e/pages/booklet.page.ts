import type { Locator, Page } from "@playwright/test";

/** The subjects chosen by the student. */
export class BookletPage {
  constructor(private readonly page: Page) {}

  async openSubjects(): Promise<void> {
    await this.page.getByRole("button", { name: "Aggiungi materie", exact: true }).click();
  }

  /** Every subject of the list, one row each. */
  subjects(): Locator {
    return this.page.getByRole("listitem");
  }

  /** The credits in the row of a subject, for example "9 CFU". */
  credits(subject: string): Locator {
    return this.subjects().filter({ hasText: subject }).getByText("CFU");
  }
}
