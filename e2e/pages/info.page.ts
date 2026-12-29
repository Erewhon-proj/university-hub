import type { Locator, Page } from "@playwright/test";

/** The contacts of the department and of the university. */
export class InfoPage {
  constructor(private readonly page: Page) {}

  office(name: string): Locator {
    return this.page.getByRole("heading", { name, exact: true });
  }

  contact(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }
}
