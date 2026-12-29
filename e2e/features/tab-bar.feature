Feature: Move between the pages with the tab bar

  Scenario Outline: Open the <tab> page from Home
    Given the student is on the Home page
    When the student opens the "<tab>" tab
    Then the "<tab>" page is shown
    And the "<tab>" tab is selected
    And the app has not reloaded

    Examples:
      | tab      |
      | Servizi  |
      | News     |
      | Mappe    |
      | Libretto |

  # Home has no title: in its place it shows where the student studies.
  Scenario: Go back to Home from another page
    Given the student is on the News page
    When the student opens the "Home" tab
    Then Home shows "POLIPROVA" and "Dipartimento di Meccanica"
    And the "Home" tab is selected
    And the app has not reloaded
