Feature: Add a subject of another degree course

  Scenario: Add a subject of the bachelor's degree
    Given the student studies "Fisica, magistrale, LM-17" at the "Dipartimento di Fisica" of the "Università di Prova"
    When the student adds "Meccanica classica" from the course "Fisica, triennale, L-30"
    Then the booklet shows these subjects:
      | Meccanica classica | 9 CFU · Fisica, triennale |
