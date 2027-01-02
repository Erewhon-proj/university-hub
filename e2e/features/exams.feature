Feature: See the next exams of the selected subjects

  Scenario: See only the dates that are still to come
    Given today is "2027-01-10"
    And the student studies "Fisica, triennale, L-30" at the "Dipartimento di Fisica" of the "Università di Prova"
    And the student has selected "Meccanica classica" from the catalogue
    When the student opens the next exams
    Then the next exams of "Meccanica classica" are:
      | 18/01/2027 · 09:00 · Aula 1 |
      | 20/04/2027 · 15:00          |
      | Straordinario o riservato   |
