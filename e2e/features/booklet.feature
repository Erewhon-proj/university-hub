Feature: Keep the subjects of the degree course

  Background:
    Given the student studies "Fisica, triennale, L-30" at the "Dipartimento di Fisica" of the "Università di Prova"

  Scenario: Select a subject from the catalogue and add another one by hand
    When the student selects "Meccanica classica" from the catalogue
    And the student adds "Storia della scienza" with 6 credits by hand
    Then the booklet shows these subjects:
      | Meccanica classica   | 9 CFU |
      | Storia della scienza | 6 CFU |

  Scenario: Keep the subjects after the app is opened again
    Given the student has selected "Meccanica classica" from the catalogue
    When the student opens the app again
    Then the booklet shows these subjects:
      | Meccanica classica | 9 CFU |
