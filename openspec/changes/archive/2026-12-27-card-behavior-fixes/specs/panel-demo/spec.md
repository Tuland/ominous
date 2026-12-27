## MODIFIED Requirements

### Requirement: The panel opens for a demo
When a demo starts, the bar widget on the focused monitor SHALL open its panel, or take over its
panel already open, close any open menu in it, clear its typed text, and show the scene's look.
When the demo ends, it SHALL close that panel. When that panel closes before the demo ends (a
click elsewhere, or the shell closing every panel, such as with Omarchy's Close all windows), the
demo SHALL end. A bar without a direct link to the service SHALL NOT open the panel for a demo.

#### Scenario: Opened and closed
- **WHEN** the panel is closed and the user runs `demo "more 10"`
- **THEN** the panel opens on the focused monitor with "More settings" open, and closes about 10 seconds later

#### Scenario: Already open
- **WHEN** the user has the panel open with the Calendars menu open and runs `demo "strategy 10"`
- **THEN** the menu closes, the panel shows the strategy scene, and the panel closes when the demo ends

#### Scenario: Closed by the user
- **WHEN** a demo runs and the user clicks outside its panel
- **THEN** the panel closes and `status` shows `demoSeconds` 0

#### Scenario: Closed by the shell
- **WHEN** a demo runs and the user runs Omarchy's Close all windows (Omarchy 4.6.2 or later)
- **THEN** the panel closes and `status` shows `demoSeconds` 0
