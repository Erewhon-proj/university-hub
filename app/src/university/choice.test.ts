import {
  artsDepartment,
  sampleCourse,
  sampleUniversity,
  scienceDepartment,
} from "../testing/sampleUniversity";
import {
  chosenCourse,
  chosenDepartment,
  courseLabel,
  courseWithLevel,
  missingStep,
  needsCourse,
} from "./choice";

describe("missingStep", () => {
  it.each([
    ["the department when none is chosen", null, null, "department"],
    ["the department when the university no longer has it", "closed", "l-01", "department"],
    ["the course when none is chosen", "science", null, "course"],
    ["the course when the department no longer has it", "science", "l-99", "course"],
    ["nothing for a complete choice", "science", "l-01", null],
    ["nothing for a department without courses", "arts", null, null],
    ["nothing when a course is stored but the department has none", "arts", "l-01", null],
  ])("gives %s", (_case, departmentId, degreeCourseId, expected) => {
    // act
    const step = missingStep(sampleUniversity, { departmentId, degreeCourseId });

    // assert
    expect(step).toBe(expected);
  });
});

describe("needsCourse", () => {
  it.each([
    ["a department with courses", scienceDepartment, true],
    ["a department without courses", artsDepartment, false],
  ])("for %s", (_case, department, expected) => {
    // act
    const needed = needsCourse(department);

    // assert
    expect(needed).toBe(expected);
  });
});

describe("chosenDepartment and chosenCourse", () => {
  it("give the data of the stored ids", () => {
    // arrange
    const choice = { departmentId: "science", degreeCourseId: "l-01" };

    // act
    const department = chosenDepartment(sampleUniversity, choice);
    const course = chosenCourse(scienceDepartment, choice);

    // assert
    expect(department).toBe(scienceDepartment);
    expect(course).toBe(sampleCourse);
  });
});

describe("courseWithLevel", () => {
  it.each([
    ["it", { bachelor: "triennale", master: "magistrale" }, "Astronomia, triennale"],
    ["en", { bachelor: "bachelor", master: "master" }, "Astronomy, bachelor"],
  ] as const)("names a course and its level in %s", (language, levelNames, expected) => {
    // act
    const label = courseWithLevel(sampleCourse, levelNames, language, "it");

    // assert
    expect(label).toBe(expected);
  });
});

describe("courseLabel", () => {
  it.each([
    ["bachelor", "Astronomia, triennale, L-01"],
    ["master", "Astronomia, magistrale, L-01"],
  ] as const)("tells a %s course by level and code", (level, expected) => {
    // arrange
    const course = { ...sampleCourse, level };
    const levelNames = { bachelor: "triennale", master: "magistrale" };

    // act
    const label = courseLabel(course, levelNames, "it", "it");

    // assert
    expect(label).toBe(expected);
  });
});
