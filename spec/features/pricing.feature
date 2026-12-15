Feature: Self-hosted license pricing

  @e2e @pricing/pro-only-catalog
  Scenario: A visitor can compare Community with Pro when Pro is the only paid offer
    Given ZPan Cloud lists the one-time USD Pro license
    When a visitor opens pricing in English or Simplified Chinese
    Then they can compare the free Community edition with the one-time Pro license
    And Pro is the only license offered for purchase
