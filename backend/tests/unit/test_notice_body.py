"""Tests of the plain text and the links read from the body of a notice."""

from datetime import UTC, datetime

import pytest
from bs4 import BeautifulSoup

from hub_backend.collectors.notice_body import (
    NAME_LIST_NOTICE,
    TABLE_NOTICE,
    contains_student_id,
    hide_name_lists,
    read_body,
    without_student_ids_in_titles,
)
from hub_backend.models.news import CollectedNotice, NewsLink

PAGE_URL = "https://web.dmi.unict.it/it/notizie/avviso"


def read(html: str) -> tuple[tuple[str, ...], tuple[NewsLink, ...]]:
    """Read the body of a notice written as HTML."""
    body = BeautifulSoup(f"<div>{html}</div>", "html.parser").div
    assert body is not None
    return read_body(body, PAGE_URL)


@pytest.mark.parametrize(
    ("html", "paragraphs"),
    [
        pytest.param(
            "<p>Primo   paragrafo.</p><p>Secondo\nparagrafo.</p>",
            ("Primo paragrafo.", "Secondo paragrafo."),
            id="paragraphs",
        ),
        pytest.param(
            "<div><div><p>Dentro.</p></div>Dopo il blocco</div>",
            ("Dentro.", "Dopo il blocco"),
            id="nested_blocks",
        ),
        pytest.param(
            "Testo libero <strong>in grassetto</strong><p>Paragrafo</p>",
            ("Testo libero in grassetto", "Paragrafo"),
            id="text_outside_blocks",
        ),
        pytest.param(
            "<ul><li>Uno</li><li>Due</li></ul>",
            ("Uno", "Due"),
            id="list",
        ),
        pytest.param(
            "<p>Esiti:</p><table><tr><th>ID COMPITO</th><th>VOTO</th></tr>"
            "<tr><td>A1</td><td>28</td></tr></table>",
            ("Esiti:", TABLE_NOTICE),
            id="table_becomes_a_notice",
        ),
        pytest.param(
            "<table><tr><td>A1</td></tr></table><div><table><tr><td>B2</td></tr></table></div>",
            (TABLE_NOTICE,),
            id="many_tables_one_notice",
        ),
        pytest.param(
            "<p>Risultati della prova.</p><p>Matricola O46001234 ammesso.</p>"
            "<p>Telefono 095 7383091</p>",
            ("Risultati della prova.", "Telefono 095 7383091"),
            id="paragraph_with_a_student_id_left_out",
        ),
        pytest.param(
            "<p>Aula 236<br>ore 14:00</p>Testo<br/>libero",
            ("Aula 236", "ore 14:00", "Testo", "libero"),
            id="line_break_ends_a_paragraph",
        ),
        pytest.param(
            "<p>TURNO 1: ore 09:00</p><p>Rossi Maria<br>Bianchi Luca<br>Verdi Anna<br>"
            "Neri Paolo</p>",
            ("TURNO 1: ore 09:00", NAME_LIST_NOTICE),
            id="list_of_names_hidden_in_any_notice",
        ),
        pytest.param(
            '<p><img src="x.png" alt="foto"></p><p> </p><!-- nota --><script>x()</script>',
            (),
            id="images_empty_blocks_comments_and_scripts_left_out",
        ),
    ],
)
def test_body_becomes_plain_paragraphs(html: str, paragraphs: tuple[str, ...]) -> None:
    # arrange
    # act
    read_paragraphs, _ = read(html)

    # assert
    assert read_paragraphs == paragraphs
    assert all("<" not in paragraph for paragraph in read_paragraphs)


@pytest.mark.parametrize(
    ("text", "has_id"),
    [
        pytest.param("Matricola O46001234 ammesso", True, id="word_and_id"),
        pytest.param("O46001234 28", True, id="id_token"),
        pytest.param("matricola: 1000123456", True, id="word_and_digits"),
        pytest.param("1000092057 non superato", True, id="ten_digit_id"),
        pytest.param("https://dtm.unict.it/marks/2273638292", False, id="other_ten_digit_code"),
        pytest.param("Matricola degli studenti", False, id="word_without_id"),
        pytest.param("Telefono 095 7383091", False, id="phone_number"),
        pytest.param("Aula 24, ore 9:00", False, id="room_and_time"),
        pytest.param("Esame del 20/01/2027", False, id="date"),
    ],
)
def test_student_ids_are_recognized(text: str, has_id: bool) -> None:
    # arrange
    # act
    found = contains_student_id(text)

    # assert
    assert found is has_id


@pytest.mark.parametrize(
    ("html", "links"),
    [
        pytest.param(
            '<a href="/it/notizie/bando">il bando</a>',
            (NewsLink(text="il bando", url="https://web.dmi.unict.it/it/notizie/bando"),),
            id="relative_becomes_absolute",
        ),
        pytest.param(
            '<a href="https://forms.example.org/x">seguente link</a>',
            (NewsLink(text="seguente link", url="https://forms.example.org/x"),),
            id="absolute_stays",
        ),
        pytest.param(
            '<a href="allegato.pdf"></a>',
            (
                NewsLink(
                    text="https://web.dmi.unict.it/it/notizie/allegato.pdf",
                    url="https://web.dmi.unict.it/it/notizie/allegato.pdf",
                ),
            ),
            id="no_text_shows_the_address",
        ),
        pytest.param(
            '<a href="mailto:dmi@unict.it">scrivi</a><a href="mailto:dmi@unict.it">qui</a>',
            (NewsLink(text="scrivi", url="mailto:dmi@unict.it"),),
            id="same_address_once",
        ),
        pytest.param(
            '<a href="#top">su</a><a href="javascript:void(0)">x</a><a href=" ">vuoto</a>',
            (),
            id="links_that_lead_nowhere_left_out",
        ),
        pytest.param(
            '<a href="/esiti.pdf">Esiti matricola O46001234</a>'
            '<a href="/esiti/1000092057.pdf">esito</a>',
            (),
            id="links_with_a_student_id_left_out",
        ),
    ],
)
def test_links_of_the_body_are_absolute_and_listed_once(
    html: str, links: tuple[NewsLink, ...]
) -> None:
    # arrange
    # act
    _, read_links = read(f"<p>{html}</p>")

    # assert
    assert read_links == links


# Ordinary paragraphs, each naming a teacher: they are not a list of people.
PARAGRAPHS_NAMING_PEOPLE = (
    "Il seminario del professore Mario Rossi si terrà in aula magna il giorno 12 dicembre "
    "alle ore 15, con la partecipazione degli studenti.",
    "La professoressa Anna Verdi riceverà gli studenti del primo anno il martedì pomeriggio "
    "nel suo studio al secondo piano del dipartimento.",
    "Per informazioni sulle tesi di laurea si può scrivere al professore Luca Bianchi, "
    "che coordina le attività del corso di studi.",
    "Il dottor Paolo Neri presenterà i risultati del progetto di ricerca durante la giornata "
    "di orientamento rivolta alle matricole.",
)


@pytest.mark.parametrize(
    ("paragraphs", "kept"),
    [
        pytest.param(
            (
                "TURNO 1: ore 09:00",
                "Rossi Maria",
                "Bianchi Luca Antonio",
                "D'Amico Gian-Luca",
                "Isgro' Santino",
                "TURNO 2: ore 9.40",
                "Verdi Anna",
                "Neri Paolo",
                "Gallo Sara",
                "Russo Marco",
            ),
            ("TURNO 1: ore 09:00", NAME_LIST_NOTICE, "TURNO 2: ore 9.40"),
            id="lists_of_names_become_one_notice",
        ),
        pytest.param(
            (
                "Rossi, Maria 28",
                "Bianchi Luca: 30 e lode",
                "28/30 Verdi Anna",
                "(4) Neri Paolo - assente",
            ),
            (NAME_LIST_NOTICE,),
            id="names_with_marks_in_any_format_are_hidden",
        ),
        pytest.param(
            (
                "Rossi Maria - Algoritmi di ottimizzazione su grafi",
                "Bianchi Luca - Reti neurali per immagini mediche",
                "Verdi Anna - Un compilatore per un linguaggio funzionale",
                "Neri Paolo - Sicurezza delle reti domestiche",
            ),
            (NAME_LIST_NOTICE,),
            id="graduation_list_with_thesis_titles_is_hidden",
        ),
        pytest.param(
            (
                "Rossi Maria ammessa alla prova orale",
                "Bianchi Luca non ammesso alla prova orale",
                "Verdi Anna 18/30 ammessa con riserva",
                "Neri Paolo ritirato prima della prova",
            ),
            (NAME_LIST_NOTICE,),
            id="long_outcomes_are_hidden",
        ),
        pytest.param(
            (
                "Turno 1 ore 9:00",
                "Rossi Maria",
                "Bianchi Luca",
                "Turno 2 ore 10:00",
                "Verdi Anna",
                "Neri Paolo",
            ),
            (
                "Turno 1 ore 9:00",
                NAME_LIST_NOTICE,
                "Turno 2 ore 10:00",
            ),
            id="names_in_groups_between_headings_are_hidden",
        ),
        pytest.param(
            (
                "ROSSI MARIA 24",
                "BIANCHI LUCA 27",
                "VERDI ANNA 30",
                "NERI PAOLO 19",
            ),
            (NAME_LIST_NOTICE,),
            id="names_in_capital_letters_are_hidden",
        ),
        pytest.param(
            ("Commissione: Rossi Maria, Bianchi Luca, Verdi Anna e Neri Paolo.",),
            (NAME_LIST_NOTICE,),
            id="one_paragraph_with_many_names_is_hidden",
        ),
        pytest.param(
            (
                "Rossi M. 28",
                "Bianchi L. 30",
                "Verdi A. 18",
                "Neri P. 24",
            ),
            (NAME_LIST_NOTICE,),
            id="surnames_with_an_initial_are_hidden",
        ),
        pytest.param(
            (
                "Rossi Maria e Bianchi Luca 28",
                "Verdi Anna e Neri Paolo 30",
            ),
            (NAME_LIST_NOTICE,),
            id="several_students_on_each_line_are_hidden",
        ),
        pytest.param(
            (
                "Rossi Maria - Relatore: Prof. Mario Bianchi",
                "Verdi Anna - Relatore: Prof. Luca Neri",
                "Gallo Sara - Relatrice: Prof.ssa Anna Russo",
                "Esposito Paolo - Relatore: Dott. Carlo Greco",
            ),
            (NAME_LIST_NOTICE,),
            id="graduates_with_their_supervisors_are_hidden",
        ),
        pytest.param(
            (
                "Referente didattico: Prof. Mario Rossi",
                "Segreteria: Dott.ssa Anna Verdi",
                "Tutor: Dott. Luca Bianchi",
                "Prof. Paolo Neri",
            ),
            (
                "Referente didattico: Prof. Mario Rossi",
                "Segreteria: Dott.ssa Anna Verdi",
                "Tutor: Dott. Luca Bianchi",
                "Prof. Paolo Neri",
            ),
            id="staff_after_their_titles_stay",
        ),
        pytest.param(
            (
                "Salvo diversa indicazione, le lezioni si terranno in Aula 1.",
                "Numero Massimo di partecipanti: 30",
                "Aula Magna Santo Mazzarino",
                "Sede: Viale Andrea Doria 6",
                "Lezione in Aula B.",
            ),
            (
                "Salvo diversa indicazione, le lezioni si terranno in Aula 1.",
                "Numero Massimo di partecipanti: 30",
                "Aula Magna Santo Mazzarino",
                "Sede: Viale Andrea Doria 6",
                "Lezione in Aula B.",
            ),
            id="words_that_were_first_names_stay",
        ),
        pytest.param(
            (
                "Commissione:",
                "Rossi Maria",
                "Bianchi Luca",
                "Verdi Anna",
                "La seduta è aperta a tutti.",
            ),
            (
                "Commissione:",
                "Rossi Maria",
                "Bianchi Luca",
                "Verdi Anna",
                "La seduta è aperta a tutti.",
            ),
            id="three_names_stay",
        ),
        pytest.param(
            (
                "Analisi Matematica 1",
                "Algebra Lineare E Geometria",
                "Basi Di Dati 9",
                "Aula Magna 1",
                "15 Dicembre Aula 24",
            ),
            (
                "Analisi Matematica 1",
                "Algebra Lineare E Geometria",
                "Basi Di Dati 9",
                "Aula Magna 1",
                "15 Dicembre Aula 24",
            ),
            id="subjects_rooms_and_dates_stay",
        ),
        pytest.param(
            (
                "AVVISO IMPORTANTE",
                "Segreteria Didattica",
                "Viale Andrea Doria 6",
                "Il Direttore del Dipartimento",
                "Prof. Sebastiano Battiato",
            ),
            (
                "AVVISO IMPORTANTE",
                "Segreteria Didattica",
                "Viale Andrea Doria 6",
                "Il Direttore del Dipartimento",
                "Prof. Sebastiano Battiato",
            ),
            id="headings_addresses_and_signatures_stay",
        ),
        pytest.param(
            (
                "una rosa di candidati",
                "la consegna è chiara",
                "il porto franco",
                "una viola nel giardino",
            ),
            (
                "una rosa di candidati",
                "la consegna è chiara",
                "il porto franco",
                "una viola nel giardino",
            ),
            id="first_names_in_lowercase_are_words",
        ),
        pytest.param(
            PARAGRAPHS_NAMING_PEOPLE,
            PARAGRAPHS_NAMING_PEOPLE,
            id="long_paragraphs_naming_people_stay",
        ),
    ],
)
def test_runs_of_names_are_hidden(paragraphs: tuple[str, ...], kept: tuple[str, ...]) -> None:
    # arrange
    # act
    shown = hide_name_lists(paragraphs)

    # assert
    assert shown == kept


@pytest.mark.parametrize(
    ("title", "kept"),
    [
        pytest.param("Esiti della prova del 20 gennaio", True, id="title_without_id"),
        pytest.param("Esito della matricola O46001234", False, id="title_with_id"),
    ],
)
def test_notices_with_a_student_id_in_the_title_are_left_out(title: str, kept: bool) -> None:
    # arrange
    notice = CollectedNotice(
        url=PAGE_URL,
        title=title,
        published_at=datetime(2026, 12, 21, tzinfo=UTC),
        paragraphs=(),
        links=(),
        language="it",
        author=None,
    )

    # act
    public = without_student_ids_in_titles([notice])

    # assert
    assert public == ([notice] if kept else [])
