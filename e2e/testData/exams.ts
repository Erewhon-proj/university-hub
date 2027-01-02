import type { Page } from "@playwright/test";

// Only a type, generated from the contract: an answer that the backend could not give fails the
// type check.
import type { components } from "../../app/src/lib/api/schema";
import { answerForCourse } from "./courseAnswers";

type ExamCalendar = components["schemas"]["ExamCalendar"];

const teacher = "Ada Prova";

/** Invented exams for the bachelor's degree in physics: one in the past and two to come. */
const calendar: ExamCalendar = {
  academicYear: "2026/2027",
  collectedAt: "2026-12-30T08:00:00Z",
  subjects: [
    {
      code: "9001",
      name: "Meccanica classica",
      years: [1],
      dates: [
        { day: "2026-12-15", startTime: "09:00:00", place: "Aula 1", session: "special", teacher },
        { day: "2027-01-18", startTime: "09:00:00", place: "Aula 1", session: "first", teacher },
        { day: "2027-04-20", startTime: "15:00:00", place: null, session: "special", teacher },
      ],
    },
  ],
};

/** Answers the requests for the exams of the bachelor's degree with the invented ones. */
export async function answerExams(page: Page): Promise<void> {
  await answerForCourse(page, "l-30", "exams", calendar);
}
