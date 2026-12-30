"""Tests of the type of a news item, on titles published by the sites."""

import pytest

from hub_backend.models.news import NewsType, PageKind
from hub_backend.services.news_types import announces_a_list_of_people, classify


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


@pytest.mark.parametrize(
    ("title", "lists_people"),
    [
        pytest.param("Esiti della prova scritta del 10 dicembre", True, id="results"),
        pytest.param("Risultati Sistemi Operativi", True, id="results_in_other_words"),
        pytest.param("Elenco ammessi alla prova orale", True, id="admissions"),
        pytest.param("Graduatoria definitiva borse di studio", True, id="ranking"),
        pytest.param("Turni della prova di laboratorio", True, id="exam_shifts"),
        pytest.param("Elenco degli ammessi alla prova orale", True, id="list_of_admitted"),
        pytest.param("Calendario della seduta di laurea", True, id="graduation_sitting"),
        pytest.param("PROCLAMAZIONE DEI LAUREATI", True, id="capital_letters"),
        pytest.param("Admitted students to the oral exam", True, id="english"),
        pytest.param("Appello di Reti di Calcolatori - Dicembre 2026", False, id="exam_date"),
        pytest.param("Lezione di Programmazione 1 del 10 dicembre", False, id="lesson"),
        pytest.param("Scadenze per la domanda di laurea", False, id="graduation_deadlines"),
        pytest.param("Candidature aperte per il programma Erasmus+", False, id="applications"),
        pytest.param("Seduta del Consiglio di Dipartimento", False, id="council_sitting"),
        pytest.param("Elenco degli insegnamenti a scelta", False, id="list_of_subjects"),
        pytest.param("Turni di apertura della biblioteca", False, id="library_shifts"),
        pytest.param("Test di idoneità linguistica: calendario", False, id="language_test"),
        pytest.param("Convocata l'assemblea degli studenti", False, id="assembly"),
    ],
)
def test_title_may_announce_a_list_of_people(title: str, lists_people: bool) -> None:
    # arrange
    # act
    found = announces_a_list_of_people(title)

    # assert
    assert found is lists_people
