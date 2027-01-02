import type { ExamPlace } from "../../exams/examPlace";
import { fakeStore } from "../../testing/fakeStore";
import { sampleCalendar } from "../../testing/sampleExams";
import { examCopyKey, loadExamCopy, saveExamCopy } from "./examStorage";

const place: ExamPlace = { universityId: "example", courseId: "l-01" };
const otherPlaces: ExamPlace[] = [
  { ...place, courseId: "lm-01" },
  { ...place, universityId: "other" },
];

describe("loadExamCopy and saveExamCopy", () => {
  it("give back the calendar that was saved, only for its course", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveExamCopy(store, place, sampleCalendar);
    const loaded = await loadExamCopy(store, place);
    const ofOthers = await Promise.all(otherPlaces.map((other) => loadExamCopy(store, other)));

    // assert
    expect(loaded).toEqual(sampleCalendar);
    expect(ofOthers).toEqual([null, null]);
  });

  it("give no calendar when the stored one is broken", async () => {
    // arrange
    const store = fakeStore({ [examCopyKey(place)]: "{ broken" });

    // act
    const loaded = await loadExamCopy(store, place);

    // assert
    expect(loaded).toBeNull();
  });
});
