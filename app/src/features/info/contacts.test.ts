import type { InfoSheet, StudentOffice } from "../../lib/api/universities";
import { scienceDepartment } from "../../testing/sampleUniversity";
import { contactsOf } from "./contacts";

const office: StudentOffice = { phones: [], email: null, openingHours: null };

/** An info sheet with the given student office. */
function infoWith(studentOffice: StudentOffice | null): InfoSheet {
  return { address: "Via Uno 1", website: "https://office.test/", studentOffice };
}

describe("contactsOf", () => {
  it("gives every contact in the order of the screen, each with its link", () => {
    // act
    const contacts = contactsOf(scienceDepartment.info, "it", "it");

    // assert
    expect(contacts).toEqual([
      { kind: "address", text: "Via delle Stelle 1, Esempio", url: null },
      { kind: "phone", text: "+39 000 0000001", url: "tel:+390000000001" },
      {
        kind: "email",
        text: "office@science.example.test",
        url: "mailto:office@science.example.test",
      },
      { kind: "openingHours", text: "Lunedì 9-12", url: null },
      { kind: "website", text: "science.example.test", url: "https://science.example.test" },
    ]);
  });

  it.each<[string, StudentOffice | null, string[]]>([
    ["no student office", null, []],
    ["an empty student office", office, []],
    ["only phones", { ...office, phones: ["1", "2"] }, ["phone", "phone"]],
    ["only an e-mail", { ...office, email: "a@office.test" }, ["email"]],
    ["only opening hours", { ...office, openingHours: { it: "9-12" } }, ["openingHours"]],
  ])("leaves out what is missing with %s", (_case, studentOffice, expected) => {
    // act
    const kinds = contactsOf(infoWith(studentOffice), "it", "it").map(({ kind }) => kind);

    // assert
    expect(kinds).toEqual(["address", ...expected, "website"]);
  });
});
