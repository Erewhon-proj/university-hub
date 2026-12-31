import type { Subject, SubjectCatalogue } from "../lib/api/subjects";

/** Invented subjects, for tests. */
export const mechanics: Subject = {
  code: "1001",
  name: "Meccanica celeste",
  credits: 9,
  years: [1],
  semester: "first",
};

export const gravity: Subject = {
  code: "1002",
  name: "Gravità e orbite",
  credits: 6,
  years: [2],
  semester: "second",
};

/** An optional subject, taught in two years of the course. */
export const telescopes: Subject = {
  code: "1003",
  name: "Telescopi",
  credits: 6,
  years: [3, 2],
  semester: "fullYear",
};

export const sampleCatalogue: SubjectCatalogue = {
  academicYear: "2026/2027",
  collectedAt: "2026-12-30T08:00:00Z",
  subjects: [gravity, mechanics, telescopes],
};
