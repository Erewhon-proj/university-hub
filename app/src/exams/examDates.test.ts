import type { ExamDate } from "../lib/api/exams";
import { makeExamDate } from "../testing/sampleExams";
import { examDayText, examLines, examTimeText, type ExamLine } from "./examDates";

const TODAY = "2027-01-10";
const ADA = "Ada Prova";
const BRUNO = "Bruno Esempio";
const CARLA = "Carla Modello";

/** The line of the sample date, unless told otherwise. */
function makeLine(changes: Partial<ExamLine> = {}): ExamLine {
  const { day, startTime, place } = makeExamDate();
  return { day, startTime, place, special: false, teachers: [], ...changes };
}

describe("examLines", () => {
  it("hides the days before today and keeps today", () => {
    // arrange
    const dates = ["2027-01-09", TODAY, "2027-01-11"].map((day) => makeExamDate({ day }));

    // act
    const lines = examLines(dates, TODAY);

    // assert
    expect(lines.map(({ day }) => day)).toEqual([TODAY, "2027-01-11"]);
  });

  it("orders by day and then by time, with a date without a time first in its day", () => {
    // arrange
    const dates = [
      makeExamDate({ day: "2027-02-01" }),
      makeExamDate({ startTime: "15:00:00" }),
      makeExamDate({ startTime: "09:00:00" }),
      makeExamDate({ startTime: null }),
    ];

    // act
    const lines = examLines(dates, TODAY);

    // assert
    expect(lines).toEqual([
      makeLine({ startTime: null }),
      makeLine({ startTime: "09:00:00" }),
      makeLine({ startTime: "15:00:00" }),
      makeLine({ day: "2027-02-01" }),
    ]);
  });

  it.each<{ name: string; dates: ExamDate[]; expected: ExamLine[] }>([
    { name: "no dates", dates: [], expected: [] },
    {
      name: "the same dates for every teacher, without names",
      dates: [makeExamDate({ teacher: ADA }), makeExamDate({ teacher: BRUNO })],
      expected: [makeLine()],
    },
    {
      name: "no names when only a past date differs",
      dates: [
        makeExamDate({ teacher: ADA, day: "2027-01-09" }),
        makeExamDate({ teacher: ADA }),
        makeExamDate({ teacher: BRUNO }),
      ],
      expected: [makeLine()],
    },
    {
      name: "the teacher when another one has only past dates",
      dates: [makeExamDate({ teacher: ADA }), makeExamDate({ teacher: BRUNO, day: "2027-01-09" })],
      expected: [makeLine({ teachers: [ADA] })],
    },
    {
      name: "different dates with their teachers, and a shared one on one line",
      dates: [
        makeExamDate({ teacher: BRUNO, startTime: "15:00:00" }),
        makeExamDate({ teacher: ADA }),
        makeExamDate({ teacher: ADA, day: "2027-02-01" }),
        makeExamDate({ teacher: BRUNO, day: "2027-02-01" }),
      ],
      expected: [
        makeLine({ teachers: [ADA] }),
        makeLine({ startTime: "15:00:00", teachers: [BRUNO] }),
        makeLine({ day: "2027-02-01", teachers: [ADA, BRUNO] }),
      ],
    },
    {
      name: "the known place when it is missing for one teacher",
      dates: [
        makeExamDate({ teacher: ADA, place: null }),
        makeExamDate({ teacher: BRUNO, place: "Aula 3" }),
      ],
      expected: [makeLine({ place: "Aula 3" })],
    },
    {
      name: "one line for each place when two differ, with the names",
      dates: [
        makeExamDate({ teacher: ADA, place: "Aula 1" }),
        makeExamDate({ teacher: BRUNO, place: "Aula 3" }),
      ],
      expected: [
        makeLine({ place: "Aula 1", teachers: [ADA] }),
        makeLine({ place: "Aula 3", teachers: [BRUNO] }),
      ],
    },
    {
      name: "a line without a place for the teacher who has none, when the others differ",
      dates: [
        makeExamDate({ teacher: ADA, place: "Aula 1" }),
        makeExamDate({ teacher: BRUNO, place: "Aula 3" }),
        makeExamDate({ teacher: CARLA, place: null }),
      ],
      expected: [
        makeLine({ place: "Aula 1", teachers: [ADA] }),
        makeLine({ place: "Aula 3", teachers: [BRUNO] }),
        makeLine({ place: null, teachers: [CARLA] }),
      ],
    },
    {
      name: "a missing place as missing when nobody has it",
      dates: [makeExamDate({ place: null })],
      expected: [makeLine({ place: null })],
    },
    {
      name: "a special date as special",
      dates: [makeExamDate({ session: "special" })],
      expected: [makeLine({ special: true })],
    },
    {
      name: "a date as open when it is special for one teacher only",
      dates: [
        makeExamDate({ teacher: ADA, session: "special" }),
        makeExamDate({ teacher: BRUNO, session: "second" }),
      ],
      expected: [makeLine()],
    },
  ])("gives $name", ({ dates, expected }) => {
    // act
    const lines = examLines(dates, TODAY);

    // assert
    expect(lines).toEqual(expected);
  });
});

describe("examDayText and examTimeText", () => {
  it("write the day and the time as the student reads them", () => {
    // act
    const written = [examDayText("2027-01-08"), examTimeText("09:00:00")];

    // assert
    expect(written).toEqual(["08/01/2027", "09:00"]);
  });
});
