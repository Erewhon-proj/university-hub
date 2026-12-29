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
            ("Commissione:", "Prof. Rossi", "Rossi Maria", "Bianchi Luca", "Verdi Anna"),
            ("Commissione:", "Prof. Rossi", "Rossi Maria", "Bianchi Luca", "Verdi Anna"),
            id="three_names_in_a_row_stay",
        ),
        pytest.param(
            ("Aula 24", "Analisi Matematica 1", "Fisica 2", "Sessione Di Laurea", "Ore 15"),
            ("Aula 24", "Analisi Matematica 1", "Fisica 2", "Sessione Di Laurea", "Ore 15"),
            id="lines_with_digits_are_not_names",
        ),
        pytest.param(
            ("Si comunica che", "la seduta", "di laurea", "è rinviata", "a marzo"),
            ("Si comunica che", "la seduta", "di laurea", "è rinviata", "a marzo"),
            id="short_sentences_are_not_names",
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
