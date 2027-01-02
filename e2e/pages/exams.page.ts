import type { Locator, Page } from "@playwright/test";

/** The upcoming exam dates of the subjects still to be taken. */
export class ExamsPage {
  constructor(private readonly page: Page) {}

  /**
   * The dates of a subject, one text each, for example "18/01/2027 · 09:00 · Aula 1", each
   * followed by "Straordinario o riservato" when it is a special one.
   */
  dates(subject: string): Locator {
    return this.page
      .getByRole("listitem")
      .filter({ hasText: subject })
      .getByText(/^(\d{2}\/\d{2}\/\d{4}|Straordinario o riservato$)/);
  }
}
