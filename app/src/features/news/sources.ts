/**
 * Where a news item comes from, and the tree of sources the user picks from. The tree is built
 * from the chosen university, never from a list written here, so a new kind of source appears
 * when the data has it. Every source names its department, so the news of several departments
 * can be listed together.
 */
import type { NewsItem } from "../../lib/api/news";
import type { DegreeCourse, Department, University } from "../../lib/api/universities";
import type { Language } from "../../settings/settings";
import { localizedText } from "../../university/localizedText";

/** The university, the news of a whole department, or those of one of its degree courses. */
export type SourceId = "university" | `department:${string}` | `course:${string}:${string}`;

/**
 * One entry of the tree. A node with no `id` groups its children and selects them together; a
 * heading only names the group under it. A closable node starts closed, its children hidden.
 */
export type SourceNode = {
  id: SourceId | null;
  label: string;
  children: SourceNode[];
  heading?: boolean;
  closable?: boolean;
};

/** The texts of the tree that do not come from the index. */
export type SourceLabels = { wholeDepartment: string; otherDepartments: string };

/** The source of the news of a whole department. */
export function departmentSource(departmentId: string): SourceId {
  return `department:${departmentId}`;
}

/** The source of a degree course of a department. */
export function courseSource(departmentId: string, courseId: string): SourceId {
  return `course:${departmentId}:${courseId}`;
}

/**
 * The tree of the sources: the university, the chosen department with its own news and one entry
 * per degree course, then the other departments of the university, each closed at first.
 */
export function sourceTree(
  university: University,
  department: Department,
  language: Language,
  labels: SourceLabels,
): SourceNode[] {
  const name = (text: Record<string, string>) => localizedText(text, language, university.language);
  const group = (place: Department, closable: boolean): SourceNode => ({
    id: null,
    label: name(place.name),
    closable,
    children: [
      { id: departmentSource(place.id), label: labels.wholeDepartment, children: [] },
      ...place.degreeCourses.map((course) => ({
        id: courseSource(place.id, course.id),
        label: `${name(course.name)} (${course.id.toUpperCase()})`,
        children: [],
      })),
    ],
  });
  const others = university.departments.filter((other) => other.id !== department.id);
  return [
    { id: "university", label: name(university.name), children: [] },
    group(department, false),
    ...(others.length === 0
      ? []
      : [
          {
            id: null,
            label: labels.otherDepartments,
            heading: true,
            children: others.map((other) => group(other, true)),
          },
        ]),
  ];
}

/** The sources of a node: its own, or those of its children. */
export function sourcesUnder(node: SourceNode): SourceId[] {
  return node.id === null ? node.children.flatMap(sourcesUnder) : [node.id];
}

/** How much of a node is selected. */
export function selectionOf(
  node: SourceNode,
  selected: readonly SourceId[],
): "all" | "some" | "none" {
  const sources = sourcesUnder(node);
  const chosen = sources.filter((source) => selected.includes(source)).length;
  if (chosen === 0) {
    return "none";
  }
  return chosen === sources.length ? "all" : "some";
}

/**
 * Selects a node, or clears it when it is already all selected. A group selects or clears all
 * its children together.
 */
export function toggleSource(selected: readonly SourceId[], node: SourceNode): SourceId[] {
  const sources = sourcesUnder(node);
  if (selectionOf(node, selected) === "all") {
    return selected.filter((source) => !sources.includes(source));
  }
  return [...selected, ...sources.filter((source) => !selected.includes(source))];
}

/** What is selected the first time, and after a change of department or course. */
export function initialSources(departmentId: string, course: DegreeCourse | null): SourceId[] {
  const own: SourceId[] = ["university", departmentSource(departmentId)];
  return course === null ? own : [...own, courseSource(departmentId, course.id)];
}

/** The departments whose news some selected source needs, each once. */
export function departmentsOf(selected: readonly SourceId[]): string[] {
  const ids = selected.flatMap((source) => {
    const [kind, departmentId] = source.split(":");
    return kind === "university" ? [] : [departmentId];
  });
  return [...new Set(ids)];
}

/** The sources a news item belongs to: an item of several courses belongs to each. */
export function sourcesOf(item: Pick<NewsItem, "department" | "courses">): SourceId[] {
  const { department } = item;
  if (department === null) {
    return ["university"];
  }
  if (item.courses.length === 0) {
    return [departmentSource(department)];
  }
  return item.courses.map((courseId) => courseSource(department, courseId));
}

/** Whether a news item comes from one of the selected sources. */
export function passesSource(
  item: Pick<NewsItem, "department" | "courses">,
  selected: readonly SourceId[],
): boolean {
  return sourcesOf(item).some((source) => selected.includes(source));
}

/**
 * The source of a news item, as a list row shows it: the university, the short name of its
 * department, or the names of its courses. A department or a course the index does not have
 * shows its id.
 */
export function sourceLabel(
  item: Pick<NewsItem, "department" | "courses">,
  university: University,
  language: Language,
): string {
  if (item.department === null) {
    return localizedText(university.name, language, university.language);
  }
  const department = university.departments.find(({ id }) => id === item.department);
  if (department === undefined) {
    return item.department;
  }
  if (item.courses.length === 0) {
    return department.shortName;
  }
  return item.courses
    .map((id) => {
      const course = department.degreeCourses.find((candidate) => candidate.id === id);
      return course === undefined ? id : localizedText(course.name, language, university.language);
    })
    .join(", ");
}
