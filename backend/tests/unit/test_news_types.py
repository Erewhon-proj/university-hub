"""Tests of the type of a news item, on titles published by the sites."""

import pytest

from hub_backend.models.news import NewsType, PageKind
from hub_backend.services.news_types import classify


@pytest.mark.parametrize(
    ("title", "kind", "news_type"),
    [
        pytest.param(
            "Appello di Reti di Calcolatori - Dicembre 2026",
            PageKind.COURSE_NOTICES,
            NewsType.EXAMS,
            id="exams",
        ),
        pytest.param("Premi di studio", PageKind.FEED, NewsType.CALLS, id="calls"),
        pytest.param(
            "La lezione di Programmazione 1 O-Z del 10 dicembre si terrà online",
            PageKind.TEACHER_NOTICES,
            NewsType.TEACHING,
            id="teaching",
        ),
        pytest.param(
            "Sessione di laurea di marzo", PageKind.FEED, NewsType.GRADUATION, id="graduation"
        ),
        pytest.param(
            "Quantum Ideas Factory 2027: hackathon scientifico a Jena",
            PageKind.COURSE_NOTICES,
            NewsType.EVENTS,
            id="events",
        ),
        pytest.param(
            "RC Trust: tirocini di ricerca finanziati in Germania",
            PageKind.COURSE_NOTICES,
            NewsType.INTERNSHIPS,
            id="internships",
        ),
        pytest.param("AVVISO DI CHIUSURA", PageKind.FEED, NewsType.OTHER, id="no_keyword"),
        pytest.param(
            "Erasmus Studio 2026/2027 - Apertura termini accordi finanziari 2° semestre",
            PageKind.FEED,
            NewsType.CALLS,
            id="erasmus_is_a_call",
        ),
        pytest.param(
            "Avviso sospensione attività didattiche per le festività natalizie",
            PageKind.FEED,
            NewsType.TEACHING,
            id="teaching_activities",
        ),
        pytest.param(
            "CERN openlab: programma estivo 2027 per studenti LM-18",
            PageKind.COURSE_NOTICES,
            NewsType.INTERNSHIPS,
            id="summer_programme",
        ),
        pytest.param(
            "Dall'Università alle professioni. Opportunità di finanziamento",
            PageKind.FEED,
            NewsType.OTHER,
            id="opportunity_is_not_an_internship",
        ),
        pytest.param(
            "Comunicazioni con il presidente ed il vicepresidente del Corso di Laurea L-31",
            PageKind.COURSE_NOTICES,
            NewsType.OTHER,
            id="course_name_is_not_graduation",
        ),
        pytest.param(
            "Premio Clusit 2026 per tesi di laurea in sicurezza informatica",
            PageKind.COURSE_NOTICES,
            NewsType.CALLS,
            id="first_type_in_order_wins",
        ),
        pytest.param(
            "PRENOTAZIONE PROVA IN ITINERE", PageKind.FEED, NewsType.EXAMS, id="uppercase"
        ),
        pytest.param(
            "Proclamazióne dei laureati", PageKind.FEED, NewsType.GRADUATION, id="accents"
        ),
        pytest.param(
            "Ricorso della professoressa", PageKind.FEED, NewsType.OTHER, id="only_word_starts"
        ),
    ],
)
def test_type_comes_from_the_keywords_of_the_title(
    title: str, kind: PageKind, news_type: NewsType
) -> None:
    # arrange
    # act
    found = classify(title, kind)

    # assert
    assert found is news_type


@pytest.mark.parametrize(
    ("kind", "news_type"),
    [
        pytest.param(PageKind.EVENTS, NewsType.EVENTS, id="events_page"),
        pytest.param(PageKind.INTERNSHIPS, NewsType.INTERNSHIPS, id="internships_page"),
    ],
)
def test_page_of_one_type_decides_before_the_title(kind: PageKind, news_type: NewsType) -> None:
    # arrange
    title = "Esami pausa invernale"

    # act
    found = classify(title, kind)

    # assert
    assert found is news_type


@pytest.mark.parametrize(
    ("kind", "news_type"),
    [
        pytest.param(PageKind.TEACHER_NOTICES, NewsType.TEACHING, id="teacher_notice"),
        pytest.param(PageKind.COURSE_NOTICES, NewsType.OTHER, id="course_notice"),
        pytest.param(PageKind.UNIVERSITY_NEWS, NewsType.OTHER, id="university_news"),
    ],
)
def test_title_without_keywords_gets_the_default_of_its_page(
    kind: PageKind, news_type: NewsType
) -> None:
    # arrange
    title = "Comunicazione importante"

    # act
    found = classify(title, kind)

    # assert
    assert found is news_type
