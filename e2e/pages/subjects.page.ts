import type { Page } from "@playwright/test";

/** The page that adds subjects: the catalogue of the course and the form to write one by hand. */
export class SubjectsPage {
  constructor(private readonly page: Page) {}

  async select(subject: string): Promise<void> {
    await this.page.getByRole("checkbox", { name: subject }).click();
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
