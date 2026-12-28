"""Tests of the subject collector and its parser, on pages recorded from the site of the DMI.

The recorded pages keep only the menu of the years and the table, and the cells of the teachers are
empty. Remove the names again when a page is recorded anew: this repository is public.
"""

from pathlib import Path

import httpx
import pytest
import respx

from hub_backend.collectors.dmi_site import DMI_CRAWL_DELAY_SECONDS
from hub_backend.collectors.dmi_subjects import DmiSubjectCollector, parse_subjects
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.subjects import CourseSubjects, Semester, Subject

YEAR_ROW = '<tr class="table-row-anno"><td colspan="4"><b>1&deg; anno</b></td></tr>'
SUBJECT_ROW = "<tr><td>101 - ALGEBRA</td><td>6</td><td>1&deg;</td><td></td></tr>"


def read_recorded_course(recorded_pages: Path, course_id: str) -> CourseSubjects:
    """Parse the recorded page of a degree course."""
    file = recorded_pages / "dmi" / f"subjects_{course_id}.html"
    return parse_subjects(file.read_text(encoding="utf-8"))


def build_page(*rows: str, academic_year: str = "2026/2027") -> str:
    """Write a page with the given table rows and nothing else."""
    return (
        f'<select id="aa"><option selected>{academic_year}</option><option>2025/2026</option>'
        f'</select><table class="table"><tbody>{"".join(rows)}</tbody></table>'
    )


@pytest.mark.parametrize(
    ("course_id", "expected_count"),
    [
        pytest.param("l-31", 50, id="computer_science_bachelor"),
        pytest.param("l-35", 24, id="mathematics_bachelor"),
        pytest.param("lm-18", 59, id="computer_science_master"),
        pytest.param("lm-40", 48, id="mathematics_master"),
    ],
)
def test_parse_subjects_lists_each_code_of_a_course_once(
    recorded_pages: Path, course_id: str, expected_count: int
) -> None:
    # arrange
    expected_year = "2026/2027"

    # act
    course = read_recorded_course(recorded_pages, course_id)

    # assert
    codes = [subject.code for subject in course.subjects]
    assert len(codes) == expected_count
    assert len(set(codes)) == expected_count
    assert course.academic_year == expected_year


@pytest.mark.parametrize(
    ("course_id", "expected"),
    [
        pytest.param(
            "l-31",
            Subject(code="1008059", name="FISICA", credits=6, years=[3], semester=Semester.FIRST),
            id="groups_become_one_subject",
        ),
        pytest.param(
            "l-31",
            Subject(
                code="9795537",
                name="PROGRAMMAZIONE II E LABORATORIO",
                credits=9,
                years=[1],
                semester=Semester.SECOND,
            ),
            id="groups_with_different_credits_keep_the_highest",
        ),
        pytest.param(
            "lm-18",
            Subject(
                code="1014456",
                name="OTTIMIZZAZIONE",
                credits=6,
                years=[1, 2],
                semester=Semester.FIRST,
            ),
            id="optional_subject_keeps_every_year",
        ),
        pytest.param(
            "lm-18",
            Subject(
                code="9799560",
                name="Deep Learning",
                credits=12,
                years=[1],
                semester=Semester.FULL_YEAR,
            ),
            id="subject_with_modules_lasts_the_whole_year",
        ),
    ],
)
def test_parse_subjects_reads_a_known_subject(
    recorded_pages: Path, course_id: str, expected: Subject
) -> None:
    # arrange
    course = read_recorded_course(recorded_pages, course_id)

    # act
    found = [subject for subject in course.subjects if subject.code == expected.code]

    # assert
    assert found == [expected]


def test_parse_subjects_leaves_out_the_modules(recorded_pages: Path) -> None:
    # arrange
    deep_learning_modules = {"Core Models and Methods", "Advanced Models and Methods"}

    # act
    course = read_recorded_course(recorded_pages, "lm-18")

    # assert
    names = {subject.name.removeprefix("• ") for subject in course.subjects}
    assert names.isdisjoint(deep_learning_modules)


def test_parse_subjects_keeps_two_codes_with_the_same_name(recorded_pages: Path) -> None:
    # arrange
    name = "ALGEBRA COMMUTATIVA"

    # act
    course = read_recorded_course(recorded_pages, "lm-40")

    # assert
    codes = {subject.code for subject in course.subjects if subject.name == name}
    assert codes == {"50220", "1016277"}


def test_parse_subjects_reads_the_selected_academic_year() -> None:
    # arrange
    next_year = '<select id="aa"><option>2027/2028</option>'
    page = build_page(YEAR_ROW, SUBJECT_ROW).replace('<select id="aa">', next_year)

    # act
    course = parse_subjects(page)

    # assert
    assert course.academic_year == "2026/2027"


def test_parse_subjects_with_groups_in_different_semesters_keeps_the_first() -> None:
    # arrange
    page = build_page(
        YEAR_ROW,
        "<tr><td>300 - LOGICA A - L</td><td>6</td><td>2&deg;</td><td></td></tr>",
        "<tr><td>300 - LOGICA M - Z</td><td>6</td><td>1&deg;</td><td></td></tr>",
    )

    # act
    course = parse_subjects(page)

    # assert
    assert [subject.semester for subject in course.subjects] == [Semester.SECOND]


def test_parse_subjects_with_a_wrong_number_of_cells_does_not_name_the_teacher() -> None:
    # arrange
    teacher = "ROSSI MARIA"
    row = f"<tr><td>101 - ALGEBRA</td><td>6</td><td>1&deg;</td><td>{teacher}</td><td></td></tr>"

    # act
    with pytest.raises(SourceError) as raised:
        parse_subjects(build_page(YEAR_ROW, row))

    # assert
    assert "5 cells" in str(raised.value)
    assert teacher not in str(raised.value)


def test_parse_subjects_keeps_the_order_of_the_page() -> None:
    # arrange
    page = build_page(
        YEAR_ROW,
        "<tr><td>300 - LOGICA A - L</td><td>6</td><td>1&deg;</td><td></td></tr>",
        "<tr><td>100 - ALGEBRA</td><td>9</td><td>2&deg;</td><td></td></tr>",
        "<tr><td>300 - LOGICA M - Z</td><td>6</td><td>1&deg;</td><td></td></tr>",
    )

    # act
    course = parse_subjects(page)

    # assert
    assert [subject.code for subject in course.subjects] == ["300", "100"]


@pytest.mark.parametrize(
    ("page", "message"),
    [
        pytest.param("", "academic year", id="empty_page"),
        pytest.param(
            build_page(YEAR_ROW, SUBJECT_ROW, academic_year="2026"),
            "academic year: '2026'",
            id="unreadable_academic_year",
        ),
        pytest.param(
            '<select id="aa"><option selected>2026/2027</option></select>',
            "no subjects",
            id="no_table",
        ),
        pytest.param(build_page(YEAR_ROW), "no subjects", id="no_subject_rows"),
        pytest.param(build_page(SUBJECT_ROW), "before any year", id="subject_before_any_year"),
        pytest.param(
            build_page('<tr class="table-row-anno"><td>Extra</td></tr>', SUBJECT_ROW),
            "year of the course: 'Extra'",
            id="unreadable_year_row",
        ),
        pytest.param(
            build_page(YEAR_ROW, SUBJECT_ROW, "<tr><td>102 - LOGICA</td><td>6</td></tr>"),
            "2 cells",
            id="one_row_with_missing_cells",
        ),
        pytest.param(
            build_page(YEAR_ROW, SUBJECT_ROW.replace("101 - ", "")),
            "code and name: 'ALGEBRA'",
            id="missing_code",
        ),
        pytest.param(
            build_page(YEAR_ROW, SUBJECT_ROW.replace("<td>6", "<td>six")),
            "credits of '101 - ALGEBRA': 'six'",
            id="unreadable_credits",
        ),
        pytest.param(
            build_page(YEAR_ROW, SUBJECT_ROW.replace("1&deg;", "3&deg;")),
            "semester of '101 - ALGEBRA': '3°'",
            id="unknown_semester",
        ),
    ],
)
def test_parse_subjects_with_an_unreadable_page_raises_source_error(
    page: str, message: str
) -> None:
    # arrange
    expected_error = SourceError

    # act
    with pytest.raises(expected_error) as raised:
        parse_subjects(page)

    # assert
    assert message in str(raised.value)


@respx.mock
def test_collect_downloads_and_reads_the_page_of_the_course(recorded_pages: Path) -> None:
    # arrange
    page = (recorded_pages / "dmi" / "subjects_l-31.html").read_text(encoding="utf-8")
    route = respx.get("https://web.dmi.unict.it/corsi/l-31/programmi").respond(text=page)

    # act
    with httpx.Client() as http:
        collector = DmiSubjectCollector(PoliteClient(http, DMI_CRAWL_DELAY_SECONDS))
        course = collector.collect("l-31")

    # assert
    assert course == parse_subjects(page)
    assert route.call_count == 1
