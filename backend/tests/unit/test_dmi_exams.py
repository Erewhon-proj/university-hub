"""Tests of the parser of the exam pages, on pages recorded from the site of the DMI.

The recorded pages keep only the menu of the years and the table. Every teacher is called
"Teacher" with a number, the same on every page. Replace the names again when a page is recorded
anew: this repository is public.
"""

from collections.abc import Iterator
from datetime import UTC, date, datetime, time
from pathlib import Path

import httpx
import pytest
import respx

from hub_backend.collectors.dmi_exams import (
    DmiExamCollector,
    academic_year_end,
    join_subjects,
    parse_exams,
)
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.exams import CourseExams, ExamDate, ExamSession, SubjectExams

SESSIONS = {
    "1": ExamSession.FIRST,
    "2": ExamSession.SECOND,
    "3": ExamSession.THIRD,
    "4": ExamSession.SPECIAL,
}
TEACHER = "M. Rossi"
OTHER_TEACHER = "L. Bianchi"
SITE_PAGE = "https://web.dmi.unict.it/corsi/lm-18/esami"
TODAY = datetime(2026, 12, 28, 12, 0, tzinfo=UTC)
YEAR_ROW = '<tr class="row_skip"><td colspan="5"><b>1&deg; anno</b></td></tr>'
DATE = '<td><div class="text-nowrap">01/02/2027 09:00</div>DMI</td>'


def read_recorded_page(recorded_pages: Path, page_name: str) -> CourseExams:
    """Parse a recorded page, whose name ends with the number of the session."""
    page = (recorded_pages / "dmi" / f"exams_{page_name}.html").read_text(encoding="utf-8")
    return parse_exams(page, SESSIONS[page_name[-1]])


def find_subject(course: CourseExams, code: str) -> SubjectExams:
    """Return the only subject with a code."""
    [subject] = [subject for subject in course.subjects if subject.code == code]
    return subject


def build_exam_row(
    code: str = "101", name: str = "ALGEBRA", teacher: str = TEACHER, dates: str = DATE
) -> str:
    """Write the row of an exam."""
    return f"<tr><td>{code}</td><td>{name}</td><td>{teacher}</td>{dates}</tr>"


def build_page(*rows: str) -> str:
    """Write a page with the given table rows and nothing else."""
    return (
        '<select id="aa"><option selected>2026/2027</option></select>'
        f'<table id="table-exams">{"".join(rows)}</table>'
    )


def build_date(
    day: date, start_time: time | None = time(9), teacher: str = TEACHER, place: str | None = "DMI"
) -> ExamDate:
    """Build a date of the first session."""
    return ExamDate(
        day=day, start_time=start_time, place=place, session=ExamSession.FIRST, teacher=teacher
    )


def build_subject(
    *dates: ExamDate, code: str = "101", name: str = "ALGEBRA", years: tuple[int, ...] = (1,)
) -> SubjectExams:
    """Build a subject with the given dates."""
    return SubjectExams(code=code, name=name, years=list(years), dates=list(dates))


@pytest.mark.parametrize(
    ("page_name", "expected_subjects", "expected_dates"),
    [
        pytest.param("lm-18_1", 65, 132, id="two_dates_each"),
        pytest.param("lm-18_2", 12, 24, id="few_exams"),
        pytest.param("lm-18_3", 12, 25, id="up_to_three_dates"),
        pytest.param("lm-18_4", 71, 84, id="special_session"),
        pytest.param("l-31_4", 71, 192, id="with_other_subjects"),
        pytest.param("l-35_1", 28, 70, id="up_to_six_dates"),
        pytest.param("lm-40_1", 47, 113, id="same_subject_in_three_sections"),
    ],
)
def test_parse_exams_lists_each_code_of_a_page_once(
    recorded_pages: Path, page_name: str, expected_subjects: int, expected_dates: int
) -> None:
    # arrange
    expected_year = "2026/2027"

    # act
    course = read_recorded_page(recorded_pages, page_name)

    # assert
    codes = [subject.code for subject in course.subjects]
    assert len(codes) == len(set(codes)) == expected_subjects
    assert sum(len(subject.dates) for subject in course.subjects) == expected_dates
    assert course.academic_year == expected_year


def test_parse_exams_gives_each_date_its_own_teacher(recorded_pages: Path) -> None:
    # arrange
    deep_learning = "9799560"

    # act
    course = read_recorded_page(recorded_pages, "lm-18_1")

    # assert
    assert find_subject(course, deep_learning) == SubjectExams(
        code=deep_learning,
        name="Deep Learning",
        years=[1],
        dates=[
            build_date(date(2027, 1, 19), time(9), "Teacher 14"),
            build_date(date(2027, 2, 2), time(15), "Teacher 13"),
            build_date(date(2027, 2, 16), time(9), "Teacher 14"),
            build_date(date(2027, 2, 18), time(15), "Teacher 13"),
        ],
    )


def test_parse_exams_joins_the_dates_of_a_subject_listed_in_two_years(
    recorded_pages: Path,
) -> None:
    # arrange
    topology = "72448"

    # act
    course = read_recorded_page(recorded_pages, "l-35_1")

    # assert
    subject = find_subject(course, topology)
    assert subject.years == [1, 2]
    assert [exam.day for exam in subject.dates] == [
        date(2027, 1, 21),
        date(2027, 1, 22),
        date(2027, 2, 17),
        date(2027, 2, 18),
        date(2027, 5, 20),
    ]


def test_parse_exams_takes_the_year_of_a_subject_also_listed_among_the_others(
    recorded_pages: Path,
) -> None:
    # arrange
    advanced_laboratory = "1006280"

    # act
    course = read_recorded_page(recorded_pages, "l-31_4")

    # assert
    assert find_subject(course, advanced_laboratory).years == [3]


def test_parse_exams_gives_no_year_to_a_subject_listed_only_among_the_others() -> None:
    # arrange
    page = build_page(
        '<tr class="row_skip"><td colspan="5"><b>Altri insegnamenti</b></td></tr>', build_exam_row()
    )

    # act
    course = parse_exams(page, ExamSession.FIRST)

    # assert
    assert [subject.years for subject in course.subjects] == [[]]


def test_parse_exams_keeps_an_exam_of_an_older_cohort(recorded_pages: Path) -> None:
    # arrange
    code_of_an_older_cohort = "73072"

    # act
    course = read_recorded_page(recorded_pages, "lm-18_1")

    # assert
    assert find_subject(course, code_of_an_older_cohort).name == "COMPUTER VISION"


@pytest.mark.parametrize(
    ("cell", "expected_time", "expected_place"),
    [
        pytest.param("<div>01/02/2027 09:30</div>DMI", time(9, 30), "DMI", id="complete"),
        pytest.param("<div>01/02/2027</div>DMI", None, "DMI", id="without_time"),
        pytest.param("<div>01/02/2027 09:30</div>", time(9, 30), None, id="without_place"),
        pytest.param("<div>01/02/2027</div>", None, None, id="only_the_day"),
        pytest.param("<div>01/02/2027 09:30</div>DMI -", time(9, 30), "DMI", id="final_dash"),
        pytest.param("<div>01/02/2027 09:30</div>DMI,", time(9, 30), "DMI", id="final_comma"),
        pytest.param("<div>01/02/2027 09:30</div>-", time(9, 30), None, id="only_a_dash"),
        pytest.param(
            "<div>01/02/2027 09:30</div>DMI, Aula 24",
            time(9, 30),
            "DMI, Aula 24",
            id="comma_inside_the_place",
        ),
        pytest.param(
            "<div>01/02/2027 09:30</div>24 DMI",
            time(9, 30),
            "24 DMI",
            id="place_that_starts_with_a_number",
        ),
        pytest.param(
            "<div>01/02/2027 09:30</div>\n  Aula\n 3 ", time(9, 30), "Aula 3", id="line_breaks"
        ),
    ],
)
def test_parse_exams_reads_a_date_with_missing_or_untidy_parts(
    cell: str, expected_time: time | None, expected_place: str | None
) -> None:
    # arrange
    page = build_page(YEAR_ROW, build_exam_row(dates=f"<td>{cell}</td>"))

    # act
    course = parse_exams(page, ExamSession.FIRST)

    # assert
    [exam] = course.subjects[0].dates
    assert exam == build_date(date(2027, 2, 1), expected_time, place=expected_place)


def test_parse_exams_skips_empty_cells_and_keeps_a_subject_without_dates() -> None:
    # arrange
    page = build_page(YEAR_ROW, build_exam_row(dates="<td>&nbsp;</td><td></td>"))

    # act
    course = parse_exams(page, ExamSession.FIRST)

    # assert
    assert course.subjects == [build_subject()]


@pytest.mark.parametrize("session", list(ExamSession))
def test_parse_exams_gives_the_dates_the_session_of_the_page(session: ExamSession) -> None:
    # arrange
    page = build_page(YEAR_ROW, build_exam_row())

    # act
    course = parse_exams(page, session)

    # assert
    assert [exam.session for exam in course.subjects[0].dates] == [session]


@pytest.mark.parametrize(
    ("page", "expected_message"),
    [
        pytest.param("<p>Under maintenance</p>", "academic year", id="another_page"),
        pytest.param(
            '<select id="aa"><option selected>2026/2027</option></select>',
            "no exams",
            id="no_table",
        ),
        pytest.param(build_page(YEAR_ROW), "no exams", id="no_rows"),
        pytest.param(build_page(build_exam_row()), "before any section", id="no_section"),
        pytest.param(
            build_page('<tr class="row_skip"><td>Master</td></tr>', build_exam_row()),
            "unknown section: 'Master'",
            id="unknown_section",
        ),
        pytest.param(build_page(YEAR_ROW, build_exam_row(dates="")), "3 cells", id="no_date_cells"),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(code=TEACHER)), "numeric code", id="moved_columns"
        ),
        pytest.param(build_page(YEAR_ROW, build_exam_row(name="")), "'101' without", id="no_name"),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(teacher="")), "'101' without", id="no_teacher"
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates=f"<td>{TEACHER}</td>")),
            "unreadable date of the exam '101'",
            id="unreadable_date",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>31/02/2027 09:00</td>")),
            "impossible date of the exam '101': 31/02/2027",
            id="impossible_day",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>01/02/2027 25:00</td>")),
            "impossible date",
            id="impossible_time",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>01/02/2027 9:00 DMI</td>")),
            "unreadable date",
            id="time_with_one_digit",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>01/02/2027 09.00 DMI</td>")),
            "unreadable date",
            id="time_with_a_dot",
        ),
        pytest.param(
            build_page(
                YEAR_ROW, build_exam_row(dates="<td>01/02/2027 09:00 DMI 03/02/2027 DMI</td>")
            ),
            "unreadable date",
            id="two_dates_in_a_cell",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>01/02/2027 09:00 DMI 3/2/2027</td>")),
            "unreadable date",
            id="second_date_with_one_digit",
        ),
        pytest.param(
            build_page(YEAR_ROW, build_exam_row(dates="<td>01/02/20271</td>")),
            "unreadable date",
            id="year_with_five_digits",
        ),
    ],
)
def test_parse_exams_refuses_an_unreadable_page_without_naming_the_teacher(
    page: str, expected_message: str
) -> None:
    # arrange
    session = ExamSession.FIRST

    # act
    with pytest.raises(SourceError) as raised:
        parse_exams(page, session)

    # assert
    assert expected_message in str(raised.value)
    assert TEACHER not in str(raised.value)


def test_join_subjects_keeps_once_the_date_that_a_teacher_has_in_two_rows() -> None:
    # arrange
    repeated = build_date(date(2027, 2, 1))
    of_another_teacher = build_date(date(2027, 2, 1), teacher=OTHER_TEACHER)
    rows = [
        build_subject(repeated, years=(2,)),
        build_subject(repeated, years=(1,)),
        build_subject(of_another_teacher, years=(1,)),
    ]

    # act
    joined = join_subjects(rows)

    # assert
    assert joined == [build_subject(of_another_teacher, repeated, years=(1, 2))]


def test_join_subjects_keeps_both_places_of_an_exam_at_the_same_time() -> None:
    # arrange
    without_place = build_date(date(2027, 2, 1), place=None)
    in_the_department = build_date(date(2027, 2, 1), place="DMI")
    in_another_building = build_date(date(2027, 2, 1), place="Polo")
    rows = [build_subject(in_another_building, without_place), build_subject(in_the_department)]

    # act
    joined = join_subjects(rows)

    # assert
    assert joined == [build_subject(without_place, in_the_department, in_another_building)]


def test_join_subjects_puts_the_dates_of_every_session_in_order() -> None:
    # arrange
    morning = build_date(date(2027, 2, 1), time(9))
    afternoon = build_date(date(2027, 2, 1), time(15))
    without_time = build_date(date(2027, 2, 1), None)
    december = build_date(date(2026, 12, 18))
    rows = [build_subject(afternoon, morning), build_subject(without_time), build_subject(december)]

    # act
    joined = join_subjects(rows)

    # assert
    assert joined == [build_subject(december, without_time, morning, afternoon)]


def test_join_subjects_orders_by_first_year_then_name_with_no_year_at_the_end() -> None:
    # arrange
    rows = [
        build_subject(code="1", name="Analysis", years=()),
        build_subject(code="2", name="Geometry", years=(2,)),
        build_subject(code="3", name="physics", years=(1,)),
        build_subject(code="4", name="LOGIC", years=(1, 2)),
        build_subject(code="5", name="Statistics", years=(1,)),
    ]

    # act
    joined = join_subjects(rows)

    # assert
    assert [subject.name for subject in joined] == [
        "LOGIC",
        "physics",
        "Statistics",
        "Geometry",
        "Analysis",
    ]


@pytest.fixture
def collector() -> Iterator[DmiExamCollector]:
    """Collector that does not wait between two pages, on a day of the academic year 2026/2027."""
    with httpx.Client() as http:
        yield DmiExamCollector(PoliteClient(http, delay_seconds=0), clock=lambda: TODAY)


@pytest.mark.parametrize(
    ("today", "expected_end"),
    [
        pytest.param(date(2026, 10, 31), 2026, id="last_day_of_the_old_calendar"),
        pytest.param(date(2026, 11, 1), 2027, id="first_day_of_the_new_calendar"),
        pytest.param(date(2026, 12, 31), 2027, id="last_day_of_the_year"),
        pytest.param(date(2027, 1, 1), 2027, id="first_day_of_the_year"),
    ],
)
def test_academic_year_end_changes_in_november(today: date, expected_end: int) -> None:
    # arrange: the day is the only input

    # act
    end = academic_year_end(today)

    # assert
    assert end == expected_end


@respx.mock
def test_collect_joins_the_four_sessions_of_the_year_in_progress(
    recorded_pages: Path, collector: DmiExamCollector
) -> None:
    # arrange
    for number in SESSIONS:
        page = (recorded_pages / "dmi" / f"exams_lm-18_{number}.html").read_text(encoding="utf-8")
        respx.get(SITE_PAGE, params={"aa": "127", "sessione": number}).respond(text=page)

    # act
    course = collector.collect("lm-18")

    # assert
    assert [call.request.url.params["sessione"] for call in respx.calls] == ["1", "2", "3", "4"]
    assert course.academic_year == "2026/2027"
    deep_learning = find_subject(course, "9799560")
    assert [(exam.day, exam.session) for exam in deep_learning.dates] == [
        (date(2026, 12, 17), ExamSession.SPECIAL),
        (date(2026, 12, 21), ExamSession.SPECIAL),
        (date(2027, 1, 19), ExamSession.FIRST),
        (date(2027, 2, 2), ExamSession.FIRST),
        (date(2027, 2, 16), ExamSession.FIRST),
        (date(2027, 2, 18), ExamSession.FIRST),
    ]


@respx.mock
@pytest.mark.parametrize(
    ("last_page", "expected_message"),
    [
        pytest.param(httpx.Response(500), "cannot download", id="site_error"),
        pytest.param(
            httpx.Response(200, text=build_page(YEAR_ROW)), "no exams", id="page_without_exams"
        ),
        pytest.param(
            httpx.Response(
                200,
                text=build_page(YEAR_ROW, build_exam_row()).replace("2026/2027", "2025/2026"),
            ),
            "exams of 2025/2026 instead of 2026/2027",
            id="page_of_another_year",
        ),
    ],
)
def test_collect_fails_when_one_session_is_not_usable(
    collector: DmiExamCollector, last_page: httpx.Response, expected_message: str
) -> None:
    # arrange
    good_page = httpx.Response(200, text=build_page(YEAR_ROW, build_exam_row()))
    respx.get(SITE_PAGE).mock(side_effect=[good_page, good_page, good_page, last_page])

    # act
    with pytest.raises(SourceError) as raised:
        collector.collect("lm-18")

    # assert
    assert expected_message in str(raised.value)
