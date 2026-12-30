import { readManualSubject, type ManualFields, type WrongField } from "./manualSubject";

const fields: ManualFields = { name: "Storia", credits: "6", year: null, semester: null };

describe("readManualSubject", () => {
  it("needs only the name and the credits", () => {
    // arrange
    const written = { ...fields, name: "  Storia della scienza ", credits: " 6 " };

    // act
    const result = readManualSubject(written);

    // assert
    expect(result).toEqual({
      valid: true,
      subject: { name: "Storia della scienza", credits: 6, years: [], semester: null },
    });
  });

  it("keeps the year and the semester when they are chosen", () => {
    // arrange
    const written: ManualFields = { ...fields, year: 2, semester: "second" };

    // act
    const result = readManualSubject(written);

    // assert
    expect(result).toEqual({
      valid: true,
      subject: { name: "Storia", credits: 6, years: [2], semester: "second" },
    });
  });

  it.each(["1", "30"])("accepts %s credits, at the limit", (credits) => {
    // act
    const result = readManualSubject({ ...fields, credits });

    // assert
    expect(result).toMatchObject({ valid: true, subject: { credits: Number(credits) } });
  });

  it.each<{ name: string; written: Partial<ManualFields>; wrong: WrongField[] }>([
    { name: "an empty name", written: { name: "" }, wrong: ["name"] },
    { name: "a name of spaces", written: { name: "   " }, wrong: ["name"] },
    { name: "no credits", written: { credits: "" }, wrong: ["credits"] },
    { name: "zero credits", written: { credits: "0" }, wrong: ["credits"] },
    { name: "too many credits", written: { credits: "31" }, wrong: ["credits"] },
    { name: "a negative number", written: { credits: "-6" }, wrong: ["credits"] },
    { name: "half credits", written: { credits: "6.5" }, wrong: ["credits"] },
    { name: "credits in letters", written: { credits: "sei" }, wrong: ["credits"] },
    { name: "both wrong", written: { name: "", credits: "0" }, wrong: ["name", "credits"] },
  ])("refuses $name", ({ written, wrong }) => {
    // act
    const result = readManualSubject({ ...fields, ...written });

    // assert
    expect(result).toEqual({ valid: false, wrong });
  });
});
