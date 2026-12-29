import type { Locator } from "@playwright/test";

import { BasePage } from "./base.page";
import { ChoiceSteps } from "./choice-steps";

export class HomePage extends BasePage {
  protected readonly path = "/";

  /** The button at the top, which shows where the student studies. */
  switcher(university: string, department: string): Locator {
    const name = `Cambia ateneo o dipartimento, ${university}, ${department}`;
    return this.page.getByRole("button", { name, exact: true });
  }

  async changeDepartment(department: string, course: string): Promise<void> {
    await this.page.getByRole("button", { name: "Cambia ateneo o dipartimento" }).click();
    await this.page.getByRole("button", { name: "Cambia dipartimento", exact: true }).click();
    await new ChoiceSteps(this.page).choose(department, course);
    await this.page.getByRole("button", { name: "Chiudi", exact: true }).click();
  }

  async openContacts(): Promise<void> {
    await this.page.getByRole("link", { name: "Contatti e segreteria" }).click();
  }
}
