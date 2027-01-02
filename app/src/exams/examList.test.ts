import type { ChosenSubject } from "../subjects/chosenSubjects";
import { makeExamDate, sampleCalendar } from "../testing/sampleExams";
import { gravity, mechanics, telescopes } from "../testing/sampleSubjects";
import { sampleOrigin } from "../testing/sampleUniversity";
import {
  examList,
  examPlaces,
  isNotUpdated,
  oldestFailedCopy,
  type ExamEntry,
  type ExamStates,
} from "./examList";
import { examPlaceKey, type ExamPlace } from "./examPlace";

const TODAY = "2027-01-10";
const ownPlace: ExamPlace = { universityId: "example", courseId: "lm-01" };
/** The course of `sampleOrigin`. */
const originPlace: ExamPlace = { universityId: "example", courseId: "l-01" };

const chosenMechanics: ChosenSubject = {
  ...mechanics,
  id: mechanics.code,
  origin: null,
  result: null,
};
const chosenGravity: ChosenSubject = { ...chosenMechanics, ...gravity, id: gravity.code };
const chosenTelescopes: ChosenSubject = { ...chosenMechanics, ...telescopes, id: telescopes.code };
const byHand: ChosenSubject = { ...chosenMechanics, id: "manual-1", code: null, name: "Etica" };

const ownCalendar: ExamStates = {
  [examPlaceKey(ownPlace)]: { data: sampleCalendar, status: "current" },
};

/** The name of each subject with its status, in order. */
function summary(entries: ExamEntry[]): string[] {
  return entries.map(({ subject, status }) => `${subject.name}: ${status}`);
}

describe("examPlaces", () => {
  it("gives each course once: the own one and those the subjects come from", () => {
    // arrange
    const subjects = [
      chosenMechanics,
      chosenGravity,
      { ...chosenTelescopes, origin: sampleOrigin },
    ];

    // act
    const places = examPlaces(subjects, ownPlace);

    // assert
    expect(places).toEqual([ownPlace, originPlace]);
  });

  it.each<{ name: string; subjects: ChosenSubject[]; own: ExamPlace | null }>([
    {
      name: "a subject with a grade",
      subjects: [{ ...chosenMechanics, result: 18 }],
      own: ownPlace,
    },
    { name: "a subject written by hand", subjects: [byHand], own: ownPlace },
    { name: "a student without a course", subjects: [chosenMechanics], own: null },
  ])("asks for nothing with $name", ({ subjects, own }) => {
    // act
    const places = examPlaces(subjects, own);

    // assert
    expect(places).toEqual([]);
  });
});

describe("examList", () => {
  it("puts the nearest exam first and those without dates last, in the order of the booklet", () => {
    // arrange
    const subjects = [chosenTelescopes, byHand, chosenGravity, chosenMechanics];

    // act
    const entries = examList(subjects, ownPlace, ownCalendar, TODAY);

    // assert
    expect(summary(entries)).toEqual([
      "Meccanica celeste: dates",
      "Gravità e orbite: dates",
      "Telescopi: none",
      "Etica: byHand",
    ]);
    expect(entries[0].lines.map(({ day }) => day)).toEqual(["2027-01-18", "2027-02-08"]);
  });

  it.each([
    { name: "by time", ofMechanicsAt: "09:00:00" },
    { name: "with a missing time first", ofMechanicsAt: null },
  ])("orders two exams of the same day $name", ({ ofMechanicsAt }) => {
    // arrange
    const at = (startTime: string | null) => [makeExamDate({ startTime })];
    const [ofGravity, ofMechanics] = sampleCalendar.subjects;
    const sameDay: ExamStates = {
      [examPlaceKey(ownPlace)]: {
        data: {
          ...sampleCalendar,
          subjects: [
            { ...ofGravity, dates: at("15:00:00") },
            { ...ofMechanics, dates: at(ofMechanicsAt) },
          ],
        },
        status: "current",
      },
    };

    // act
    const entries = examList([chosenGravity, chosenMechanics], ownPlace, sameDay, TODAY);

    // assert
    expect(summary(entries)).toEqual(["Meccanica celeste: dates", "Gravità e orbite: dates"]);
  });

  it("keeps the order of the booklet for two exams at the same moment", () => {
    // arrange
    const dates = [makeExamDate()];
    const together: ExamStates = {
      [examPlaceKey(ownPlace)]: {
        data: {
          ...sampleCalendar,
          subjects: sampleCalendar.subjects.map((exams) => ({ ...exams, dates })),
        },
        status: "current",
      },
    };

    // act
    const entries = examList([chosenMechanics, chosenGravity], ownPlace, together, TODAY);

    // assert
    expect(summary(entries)).toEqual(["Meccanica celeste: dates", "Gravità e orbite: dates"]);
  });

  it("leaves out an exam already taken, also without a grade", () => {
    // arrange
    const subjects: ChosenSubject[] = [
      { ...chosenMechanics, result: 30 },
      { ...chosenGravity, result: "passed" },
    ];

    // act
    const entries = examList(subjects, ownPlace, ownCalendar, TODAY);

    // assert
    expect(entries).toEqual([]);
  });

  it("looks for a subject of another course in the calendar of that course", () => {
    // arrange
    const fromElsewhere = { ...chosenMechanics, origin: sampleOrigin };
    const emptyOwnCalendar = { ...sampleCalendar, subjects: [] };
    const states: ExamStates = {
      [examPlaceKey(ownPlace)]: { data: emptyOwnCalendar, status: "current" },
      [examPlaceKey(originPlace)]: { data: sampleCalendar, status: "current" },
    };

    // act
    const entries = examList([fromElsewhere], ownPlace, states, TODAY);

    // assert
    expect(summary(entries)).toEqual(["Meccanica celeste: dates"]);
  });

  it.each<{ name: string; states: ExamStates; expected: ExamEntry["status"] }>([
    { name: "a course not asked for yet", states: {}, expected: "loading" },
    {
      name: "a course being asked for",
      states: { [examPlaceKey(ownPlace)]: { data: null, status: "loading" } },
      expected: "loading",
    },
    {
      name: "a failure without a copy",
      states: { [examPlaceKey(ownPlace)]: { data: null, status: "failed" } },
      expected: "unavailable",
    },
    {
      name: "a course that the backend does not know, without a copy",
      states: { [examPlaceKey(ownPlace)]: { data: null, status: "notServed" } },
      expected: "unavailable",
    },
    {
      name: "a failure with a copy",
      states: { [examPlaceKey(ownPlace)]: { data: sampleCalendar, status: "failed" } },
      expected: "dates",
    },
  ])("gives $expected for $name", ({ states, expected }) => {
    // act
    const entries = examList([chosenMechanics], ownPlace, states, TODAY);

    // assert
    expect(entries.map(({ status }) => status)).toEqual([expected]);
  });

  it("gives none when every date is past", () => {
    // arrange
    const afterTheSessions = "2027-12-01";

    // act
    const entries = examList([chosenMechanics], ownPlace, ownCalendar, afterTheSessions);

    // assert
    expect(summary(entries)).toEqual(["Meccanica celeste: none"]);
  });
});

describe("isNotUpdated", () => {
  it.each<{ name: string; state: ExamStates[string]; expected: boolean }>([
    { name: "a failure without a copy", state: { data: null, status: "failed" }, expected: true },
    {
      name: "an unknown course with a copy",
      state: { data: sampleCalendar, status: "notServed" },
      expected: true,
    },
    {
      name: "an unknown course without a copy",
      state: { data: null, status: "notServed" },
      expected: false,
    },
    {
      name: "a copy while the backend is asked",
      state: { data: sampleCalendar, status: "loading" },
      expected: false,
    },
  ])("is $expected for $name", ({ state, expected }) => {
    // act
    const notUpdated = isNotUpdated(state);

    // assert
    expect(notUpdated).toBe(expected);
  });
});

describe("oldestFailedCopy", () => {
  const older = { ...sampleCalendar, collectedAt: "2026-12-28T08:00:00Z" };
  const newer = { ...sampleCalendar, collectedAt: "2026-12-29T08:00:00Z" };

  it.each<{ name: string; states: ExamStates; expected: string | null }>([
    {
      name: "the oldest of two failed copies",
      states: { a: { data: newer, status: "failed" }, b: { data: older, status: "failed" } },
      expected: older.collectedAt,
    },
    {
      name: "the failed copy, not an older one that is current",
      states: { a: { data: newer, status: "failed" }, b: { data: older, status: "current" } },
      expected: newer.collectedAt,
    },
    {
      name: "nothing for a failure without a copy",
      states: { a: { data: null, status: "failed" } },
      expected: null,
    },
  ])("gives $name", ({ states, expected }) => {
    // act
    const moment = oldestFailedCopy(states);

    // assert
    expect(moment).toBe(expected);
  });
});
