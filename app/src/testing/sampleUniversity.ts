import type { Department, DegreeCourse, University } from "../lib/api/universities";
import type { SubjectOrigin } from "../subjects/subjectOrigin";

/** An invented course, for tests. */
export const sampleCourse: DegreeCourse = {
  id: "l-01",
  name: { it: "Astronomia", en: "Astronomy" },
  level: "bachelor",
  website: "https://science.example.test/l-01",
};

/** Where a subject of that course comes from, for a student of another course. */
export const sampleOrigin: SubjectOrigin = {
  universityId: "example",
  departmentId: "science",
  course: { id: sampleCourse.id, name: sampleCourse.name, level: sampleCourse.level },
  mainLanguage: "it",
};

/** An invented department with one course and a student office with every contact. */
export const scienceDepartment: Department = {
  id: "science",
  name: { it: "Dipartimento di Scienze", en: "Department of Science" },
  shortName: "DS",
  info: {
    address: "Via delle Stelle 1, Esempio",
    website: "https://science.example.test",
    studentOffice: {
      phones: ["+39 000 0000001"],
      email: "office@science.example.test",
      openingHours: { it: "Lunedì 9-12", en: "Monday 9-12" },
    },
  },
  degreeCourses: [sampleCourse],
};

/** An invented department without courses and without a student office. */
export const artsDepartment: Department = {
  id: "arts",
  name: { it: "Dipartimento di Lettere" },
  shortName: "DL",
  info: {
    address: "Via dei Libri 2, Esempio",
    website: "https://arts.example.test",
    studentOffice: null,
  },
  degreeCourses: [],
};

/** An invented university with the two departments above. */
export const sampleUniversity: University = {
  id: "example",
  name: { it: "Università di Esempio", en: "University of Example" },
  shortName: "UNIES",
  city: "Esempio",
  language: "it",
  accent: { light: "#1746b8", dark: "#9bb8ff" },
  backend: null,
  info: {
    address: "Piazza Esempio 1, Esempio",
    website: "https://example.test",
    studentOffice: null,
  },
  departments: [scienceDepartment, artsDepartment],
};
