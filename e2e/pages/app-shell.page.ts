import type { Locator, Page } from "@playwright/test";

/** What every page can show: the title, the tab bar, and the messages and icons of the app. */
export class AppShell {
  constructor(private readonly page: Page) {}

  async openTab(name: string): Promise<void> {
    await this.page.getByRole("tab", { name, exact: true }).click();
  }

  /** Every selected tab: an assertion on it fails when they are more than one. */
  selectedTab(): Locator {
    return this.page.getByRole("tab", { selected: true });
  }

  title(name: string): Locator {
    return this.page.getByRole("heading", { name, exact: true });
  }

  /** Reads the title of the message first, so that another message does not pass for it. */
  async closeMessage(title: string): Promise<void> {
    await this.title(title).waitFor();
    await this.page.getByRole("button", { name: "OK", exact: true }).click();
  }

  /** A round button in the header. It is found by the name that screen readers say. */
  icon(name: string): Locator {
    return this.page.getByRole("button", { name, exact: true });
  }
}
