Feature: Move between the pages with the tab bar

  Scenario Outline: Open the <tab> page from <start>
    Given the student is on the <start> page
    When the student opens the "<tab>" tab
    Then the "<tab>" page is shown
    And the "<tab>" tab is selected
    And the app has not reloaded

    Examples:
      | start | tab      |
      | Home  | Servizi  |
      | Home  | News     |
      | Home  | Mappe    |
      | Home  | Libretto |
      | News  | Home     |
