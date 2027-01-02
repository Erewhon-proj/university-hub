import type { Page } from "@playwright/test";

/**
 * The pages that add subjects: the catalogue of the student's course or of another one, and the
 * form to write one by hand.
 */
export class SubjectsPage {
  constructor(private readonly page: Page) {}

  async select(subject: string): Promise<void> {
    await this.page.getByRole("checkbox", { name: subject }).click();
  }

  /** Adds every subject of a year of the student's own course. */
  async selectYear(year: number): Promise<void> {
    await this.page
      .getByRole("button", { name: `Aggiungi tutte le materie del ${year}° anno`, exact: true })
      .click();
  }

  /** Opens the catalogue of another course of the same department. */
  async openOtherCourse(course: string): Promise<void> {
    await this.page.getByRole("button", { name: "Cerca in un altro corso", exact: true }).click();
    await this.page.getByRole("button", { name: course, exact: true }).click();
  }

  async addByHand(name: string, credits: number): Promise<void> {
    await this.page.getByRole("button", { name: "Aggiungi a mano", exact: true }).click();
    await this.page.getByLabel("Nome", { exact: true }).fill(name);
    await this.page.getByLabel("CFU", { exact: true }).fill(String(credits));
    await this.page.getByRole("button", { name: "Salva", exact: true }).click();
  }

  async goBack(): Promise<void> {
    await this.page.getByRole("button", { name: "Indietro", exact: true }).click();
  }
}
