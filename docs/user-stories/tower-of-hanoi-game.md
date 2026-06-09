# User Stories: Tower of Hanoi Game

## Assumptions

- Single anonymous player per session [Confirmed — no auth]
- Game runs entirely in browser, no backend [Confirmed — no network calls]
- State is lost on page refresh [Confirmed — no persistence]
- Player uses mouse/tap interaction [Inferred — no keyboard-specific handlers]

---

## US-1: Initialize Game

**As a player, I want to see a fresh Tower of Hanoi puzzle, so that I can start playing.**

### Acceptance Criteria

- **AC-1.1** Given the app loads, When no game has been started, Then the board shows 3 towers labeled A, B, C with all disks on tower A. [Confirmed]
- **AC-1.2** Given the app loads, When default settings apply, Then disk count is 3, move counter is 0, optimal moves shows 7, timer shows 0:00, and status shows "Playing". [Confirmed]
- **AC-1.3** Given the initial state, Then disks are displayed largest at bottom to smallest at top on tower A. [Confirmed]
- **AC-1.4** Given the disk count dropdown, When rendered, Then options are exactly 3, 4, 5, 6, 7, 8. [Confirmed]

---

## US-2: Select Disk Count and Start New Game

**As a player, I want to choose how many disks to play with, so that I can adjust difficulty.**

### Acceptance Criteria

- **AC-2.1** Given the player selects 5 disks from the dropdown, When they click "New Game", Then the board shows 5 disks on tower A, optimal moves shows 31, move counter is 0, timer is 0:00, and move log is empty. [Confirmed]
- **AC-2.2** Given a game is in progress, When the player clicks "New Game" without changing the dropdown, Then the board resets with the selected disk count. [Confirmed]
- **AC-2.3** Given auto solve is running, When the player clicks "New Game", Then auto solve is cancelled and the game resets. [Confirmed]
- **AC-2.4** Given the player changes the dropdown value, When they have not clicked "New Game", Then the current game continues unchanged (dropdown is preparatory). [Inferred — dropdown state is separate from game state]

---

## US-3: Move a Disk Between Towers

**As a player, I want to move disks between towers by clicking, so that I can solve the puzzle.**

### Acceptance Criteria

- **AC-3.1** Given no tower is selected, When the player clicks a tower with disks, Then that tower becomes highlighted as the source. [Confirmed]
- **AC-3.2** Given a tower is selected as source, When the player clicks a different tower where the move is valid, Then the top disk moves from source to destination, the move counter increments by 1, and the source is deselected. [Confirmed]
- **AC-3.3** Given a tower is selected as source, When the player clicks the same tower, Then the selection is cancelled and no move occurs. [Confirmed]
- **AC-3.4** Given no tower is selected, When the player clicks an empty tower, Then nothing happens and no tower is selected. [Confirmed]

---

## US-4: Enforce Game Rules

**As a player, I want invalid moves to be rejected with feedback, so that I learn the rules.**

### Acceptance Criteria

- **AC-4.1** Given a tower is selected as source, When the player attempts to place a larger disk on a smaller one, Then the status shows "Invalid move", the move counter does not increment, and the board state is unchanged. [Confirmed]
- **AC-4.2** Given an invalid move was just attempted, When the player clicks any tower next, Then the "Invalid move" status clears to "Playing". [Confirmed]
- **AC-4.3** Given an invalid move was just attempted, When the player clicks an empty tower, Then the "Invalid move" status still clears to "Playing". [Confirmed]
- **AC-4.4** Given the puzzle is solved, When the player clicks any tower, Then no move occurs and the board remains unchanged. [Confirmed]

### Validation / Error Scenarios

| Scenario | Expected Result | Tag |
|----------|----------------|-----|
| Move from empty tower | Cannot select empty tower as source | [Confirmed] |
| Move to same tower | Blocked at validation level, but UI deselects before reaching validation | [Confirmed] |
| Move larger disk onto smaller | Status = "Invalid move", counter unchanged | [Confirmed] |
| Move during auto solve | All tower clicks are ignored | [Confirmed] |

---

## US-5: Track Progress

**As a player, I want to see my progress metrics, so that I know how I'm performing.**

### Acceptance Criteria

- **AC-5.1** Given the game starts, When the player makes their first valid move, Then the timer starts counting up from 0:00. [Confirmed]
- **AC-5.2** Given the timer is running, When each second passes, Then the display increments by 1 second (format M:SS). [Confirmed]
- **AC-5.3** Given the player has made moves, When looking at the stats bar, Then the move counter shows the total valid moves made. [Confirmed]
- **AC-5.4** Given the puzzle is solved, When the timer was running, Then the timer stops at the solve time. [Confirmed]
- **AC-5.5** Given the game has not started, When the board is in initial state, Then the timer shows 0:00 and is not counting. [Confirmed]

---

## US-6: View Move History

**As a player, I want to see a log of my moves, so that I can review my strategy.**

### Acceptance Criteria

- **AC-6.1** Given the player makes a valid move, When the move log panel is visible, Then a new entry appears showing: move number, disk color indicator, disk number, source tower name, and destination tower name. [Confirmed]
- **AC-6.2** Given the player makes multiple moves, When viewing the log, Then entries appear in chronological order with auto-incrementing numbers. [Confirmed]
- **AC-6.3** Given the player makes an invalid move, When viewing the log, Then no new entry is added. [Confirmed]
- **AC-6.4** Given the log has many entries, When a new entry is added, Then the log panel auto-scrolls to show the latest entry. [Confirmed]
- **AC-6.5** Given no valid moves have been made, When viewing the board, Then the log panel is not visible. [Inferred — panel is conditionally rendered only when `moveLog.length > 0`]

---

## US-7: Restart Current Game

**As a player, I want to restart the current puzzle, so that I can try again from the beginning.**

### Acceptance Criteria

- **AC-7.1** Given a game is in progress with some moves made, When the player clicks "Restart", Then the board resets to initial state with the same disk count. [Confirmed]
- **AC-7.2** Given a game is in progress, When the player clicks "Restart", Then move counter becomes 0, timer becomes 0:00, move log is empty, and status shows "Playing". [Confirmed]
- **AC-7.3** Given auto solve is running, When the player clicks "Restart", Then auto solve is cancelled and the game resets. [Confirmed]

---

## US-8: Auto Solve Puzzle

**As a player, I want to watch the optimal solution, so that I can learn the algorithm.**

### Acceptance Criteria

- **AC-8.1** Given a fresh or in-progress game, When the player clicks "Auto Solve", Then the board resets to initial state and begins playing moves automatically. [Confirmed]
- **AC-8.2** Given auto solve is running, When each move executes, Then the board updates, move counter increments, and a log entry is added. [Confirmed]
- **AC-8.3** Given auto solve completes all moves, When the last move is played, Then status shows "🎉 Solved!", timer stops, and the move counter equals the optimal moves for that disk count. [Confirmed]
- **AC-8.4** Given auto solve is running, When the player looks at the "Auto Solve" button, Then it is disabled. [Confirmed]
- **AC-8.5** Given auto solve has completed, When the game is solved, Then the "Auto Solve" button remains disabled. [Confirmed]

---

## US-9: Cancel Auto Solve via Restart

**As a player, I want to stop the auto solve animation, so that I can play manually.**

### Acceptance Criteria

- **AC-9.1** Given auto solve is running mid-animation, When the player clicks "Restart", Then animation stops, board resets, move counter is 0, timer is 0:00, log is empty, and "Auto Solve" button is re-enabled. [Confirmed]
- **AC-9.2** Given auto solve is running, When the player clicks "New Game", Then same reset behavior as restart with the selected disk count. [Confirmed]

---

## Permission / Role Scenarios

Not applicable. [Confirmed — no roles, no authentication, all features available to all users]

---

## Audit / Logging / Observability Scenarios

| Scenario | Current Behavior | Tag |
|----------|-----------------|-----|
| Move history visible to player | In-app move log panel with numbered entries, disk colors, tower names | [Confirmed] |
| Timer records session duration | Starts on first move, stops on solve, resets on restart/new game | [Confirmed] |
| Move count tracked | Increments on valid moves only | [Confirmed] |
| Server-side audit log | Not implemented | [Confirmed] |
| Analytics / event tracking | Not implemented | [Confirmed] |
| Error reporting | Not implemented | [Confirmed] |

---

## Open Questions / Ambiguities

| # | Question | Tag |
|---|----------|-----|
| 1 | Should invalid moves appear in the move history log? Currently only valid moves are logged. | [Unknown] |
| 2 | Should the game state persist across page refreshes (e.g., localStorage)? | [Unknown] |
| 3 | Should the auto solve animation speed be configurable by the player? | [Unknown] |
| 4 | Is drag-and-drop interaction planned, or is click-to-move the final interaction model? | [Unknown] |
| 5 | Should there be a comparison of player moves vs optimal moves at the end? | [Unknown] |
| 6 | Should the timer show sub-second precision? | [Unknown] |
| 7 | Is there a maximum session time or disk count beyond 8 planned? | [Unknown] |
| 8 | Should undo/redo be supported? The current architecture does not store state history. | [Unknown] |
| 9 | What happens if the browser tab is backgrounded during auto solve? setInterval may be throttled. | [Unknown] |
