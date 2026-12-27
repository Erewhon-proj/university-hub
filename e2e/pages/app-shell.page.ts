import type { Locator, Page } from "@playwright/test";

/** What stays on the screen on every page: the title at the top and the tab bar at the bottom. */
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
}
