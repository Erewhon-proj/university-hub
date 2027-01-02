import type { Locator, Page } from "@playwright/test";

/** The subjects chosen by the student, with their grades and the average. */
export class BookletPage {
  constructor(private readonly page: Page) {}

  async openSubjects(): Promise<void> {
    await this.page.getByRole("button", { name: "Aggiungi materie", exact: true }).click();
  }

  async openNextExams(): Promise<void> {
    await this.page.getByRole("button", { name: "Prossimi appelli", exact: true }).click();
  }

  /** Every subject of the list, one row each. */
  subjects(): Locator {
    return this.page.getByRole("listitem");
  }

  /** The credits in the row of a subject, for example "9 CFU". */
  credits(subject: string): Locator {
    return this.row(subject).getByText("CFU");
  }

  /** Opens the results of a subject and presses one of them. */
  async recordGrade(subject: string, grade: number): Promise<void> {
    // The name of the button goes on with the credits. The comma leaves out "Rimuovi <subject>".
    await this.row(subject)
      .getByRole("button", { name: `${subject},` })
      .click();
    // The sheet of another subject may still be sliding away, so this one is found by its title.
    await this.page
      .getByRole("dialog")
      .filter({ hasText: subject })
      .getByRole("radio", { name: String(grade), exact: true })
      .click();
  }

  /** A grade in the row of a subject. */
  grade(subject: string, grade: number): Locator {
    return this.row(subject).getByText(String(grade), { exact: true });
  }

  /** The box with the weighted average, its label included. */
  average(): Locator {
    return this.page.getByRole("group", { name: "Media ponderata", exact: true });
  }

  /** The box with the passed credits, the total of the degree and the missing ones. */
  passedCredits(): Locator {
    return this.page.getByRole("group", { name: "CFU superati", exact: true });
  }

  private row(subject: string): Locator {
    return this.subjects().filter({ hasText: subject });
  }
}
