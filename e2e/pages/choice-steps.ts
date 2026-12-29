import type { Page } from "@playwright/test";

/** The steps that ask where the student studies: at the first launch and in the sheet of Home. */
export class ChoiceSteps {
  constructor(private readonly page: Page) {}

  /** Presses one option for each step, in order. The name can be a part of what the row says. */
  async choose(...names: string[]): Promise<void> {
    for (const name of names) {
      await this.page.getByRole("button", { name }).click();
    }
  }
}
