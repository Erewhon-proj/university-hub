Feature: Choose where to study

  Scenario: Choose university, department and degree course at the first launch
    Given the student opens the app for the first time
    When the student chooses "Università di Prova", "Dipartimento di Fisica" and "Fisica, magistrale, LM-17"
    Then Home shows "UNIPROVA" and "Dipartimento di Fisica"

  Scenario: Switch department and open the student office info sheet
    Given the student studies at the "Dipartimento di Lettere" of the "Università di Prova"
    When the student switches to the "Dipartimento di Fisica", course "Fisica, magistrale, LM-17"
    And the student opens the contacts from Home
    Then the contacts of the "Dipartimento di Fisica" are shown:
      | Via degli Atomi 10, 00000 Provopoli |
      | +39 000 0000001                     |
      | physics@example.org                 |
      | Lunedì, 9:00-12:00                  |
      | physics.example.org                 |

  Scenario: Read the saved contacts while the backend does not answer
    Given the student studies at the "Dipartimento di Lettere" of the "Università di Prova"
    And the backend has stopped answering
    When the student opens the app again
    And the student closes the message "Backend non raggiungibile"
    And the student opens the contacts from Home
    Then the contacts of the "Dipartimento di Lettere" are shown:
      | +39 000 0000002 |
    And the "Backend non raggiungibile" icon stays visible
