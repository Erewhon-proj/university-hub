Feature: Keep the subjects of the degree course and their grades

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

  Scenario: Change the average by recording a grade
    Given the student has selected "Meccanica classica" from the catalogue
    And the student has added "Storia della scienza" with 6 credits by hand
    And the student has recorded 30 for "Meccanica classica"
    And the weighted average is "30,00"
    When the student records 24 for "Storia della scienza"
    Then the weighted average is "27,60"

  Scenario: Keep a grade after the app is opened again
    Given the student has selected "Meccanica classica" from the catalogue
    And the student has recorded 30 for "Meccanica classica"
    When the student opens the app again
    Then the booklet shows 30 for "Meccanica classica"

  Scenario: Add every subject of a year at once
    When the student adds every subject of year 1
    Then the booklet shows these subjects:
      | Meccanica classica    | 9 CFU |
      | Laboratorio di fisica | 6 CFU |

  Scenario: See the credits still missing after an exam
    Given the student has selected "Meccanica classica" from the catalogue
    When the student records 30 for "Meccanica classica"
    Then the passed credits are "9 di 180"
    And the missing credits are "Ne mancano 171"
