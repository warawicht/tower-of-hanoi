# PRD: Tower of Hanoi Game

## Objective

Provide a browser-based Tower of Hanoi puzzle game where a user can manually solve or auto-solve the puzzle, with move tracking, timing, and visual feedback.

**Confirmed:** The app is a single-page client-side React application with no backend, no persistence, and no user accounts.

## Personas / Actors

| Actor | Description |
|-------|-------------|
| Player | Single anonymous user interacting with the puzzle in a browser |

**Confirmed:** No authentication, no multi-user, no roles.

**Inferred from implementation:** The app is designed for a single session — state is lost on refresh.

## Preconditions

| Condition | Source |
|-----------|--------|
| Modern browser with JavaScript enabled | `index.html` requires React SPA |
| No login or account required | **Confirmed:** no auth code exists |
| Screen width ≥ ~320px | **Inferred:** CSS has `@media (max-width: 480px)` responsive breakpoint |

## In-Scope Behavior

### Core Game

- **Confirmed:** 3 towers (A, B, C), disks numbered 1 (smallest) to N (largest)
- **Confirmed:** Disk count selectable from 3 to 8 via dropdown
- **Confirmed:** Initial state: all disks on tower A, largest at bottom, in descending order
- **Confirmed:** Win condition: all disks on tower C in descending order `[N, N-1, ..., 1]`

### Interaction

- **Confirmed:** Click-to-move: click source tower → click destination tower
- **Confirmed:** Click same tower to deselect
- **Confirmed:** Click empty tower with no source selected → no-op
- **Confirmed:** Visual highlight on selected tower (border + background change)

### Tracking & Stats

- **Confirmed:** Move counter (increments on valid moves only)
- **Confirmed:** Optimal moves display: `2^n - 1`
- **Confirmed:** Timer (starts on first valid move, stops on solve, resets on restart/new game)
- **Confirmed:** Move history log panel (scrollable, numbered, shows disk color + tower names)

### Controls

- **Confirmed:** New Game — resets using selected disk count from dropdown
- **Confirmed:** Restart — resets keeping current disk count and tower state
- **Confirmed:** Auto Solve — resets and replays optimal solution at 500ms intervals

### Status Feedback

- **Confirmed:** Three states: "Playing", "Invalid move" (red), "🎉 Solved!" (green)
- **Confirmed:** Invalid status auto-clears on next tower interaction

## Main Flows

### Flow 1: Manual Play

1. User sees initial board with disks on tower A
2. User clicks a tower with disks → tower highlights as source
3. User clicks a different tower:
   - **Valid:** disk moves, counter increments, log entry added, timer may start
   - **Invalid:** status shows "Invalid move", counter unchanged
4. Repeat until all disks on tower C → status shows "🎉 Solved!", timer stops

### Flow 2: Auto Solve

1. User clicks "Auto Solve"
2. Board resets to initial state
3. System plays each optimal move at 500ms intervals
4. Each move updates board, counter, and log
5. On completion: status shows "🎉 Solved!", timer stops
6. "Auto Solve" button disabled during solve and after completion

### Flow 3: Restart

1. User clicks "Restart"
2. Board resets to initial state with same disk count
3. Timer, move counter, and move log all reset
4. If auto solve was running, it is cancelled

### Flow 4: New Game

1. User selects disk count from dropdown (3–8)
2. User clicks "New Game"
3. Board resets with new disk count
4. Timer, move counter, and move log all reset

**Confirmed:** All flows verified in test suite (54 tests).

## Business Rules

| # | Rule | Source |
|---|------|--------|
| 1 | Only the top disk of a tower can be moved | `game-logic.ts:isValidMove` |
| 2 | A larger disk cannot be placed on a smaller disk | `game-logic.ts:isValidMove` |
| 3 | A disk cannot be moved to the same tower it's on | `game-logic.ts:isValidMove` |
| 4 | No moves allowed after puzzle is solved | `game-logic.ts:isValidMove` + `App.tsx` guard |
| 5 | Only tower C (index 2) qualifies as the win target | `game-logic.ts:checkWin` |
| 6 | Win requires all disks present and strictly descending | `game-logic.ts:checkWin` |
| 7 | Move counter increments only on valid moves | `App.tsx` only calls `moveDisk` on valid |
| 8 | Invalid move feedback clears on any next interaction | `App.tsx` resets `status` to `'playing'` at top of handler |
| 9 | Timer does not start until first valid move | `timer.start()` only in valid-move branch |
| 10 | Auto solve always starts from initial state | `handleAutoSolve` calls `createInitialGame` |
| 11 | Auto solve uses the recursive optimal algorithm (minimum moves) | `solveHanoi` produces exactly `2^n - 1` moves |
| 12 | User interaction is blocked during auto solve | `isSolving` guard in `handleTowerClick` |

## Error and Edge Cases

| Case | Behavior | Confirmed |
|------|----------|-----------|
| Click empty tower (no source selected) | No tower selected, invalid status cleared | ✅ Test |
| Click empty tower (as source) | Cannot select — `towers[i].length > 0` check | ✅ Test |
| Deselect by clicking same tower | `selectedTower` set to null | ✅ Test |
| Invalid move (large on small) | Status = "invalid", counter unchanged | ✅ Test |
| Invalid move followed by valid move | Status clears, valid move executes | ✅ Test |
| Invalid move followed by empty tower click | Status clears | ✅ Test |
| Move after solved | Blocked by guard | ✅ Test |
| Restart during auto solve | Cancels interval, resets all state | ✅ Test |
| Auto solve on already solved game | Button disabled | ✅ Test |
| Timer after solve | Stops — does not advance | ✅ Test |

## Dependencies

| Dependency | Type | Purpose |
|------------|------|---------|
| React 19 | Runtime | UI framework |
| Vite 6 | Build | Dev server, bundler |
| Vitest 3 | Dev | Test runner |
| React Testing Library | Dev | Component tests |
| TypeScript 5 (strict) | Dev | Type safety |

**Confirmed:** No external APIs, no databases, no CDNs, no analytics.

## Non-Goals / Out of Scope

| Item | Evidence |
|------|----------|
| Drag-and-drop interaction | **Inferred:** Not implemented, no DnD library in deps. Mentioned as optional in original spec. |
| Persistence / save game | **Inferred:** No localStorage, no backend calls. State lost on refresh. |
| Multi-player | **Inferred:** No user identity, no sharing, no leaderboard. |
| Keyboard accessibility beyond native focus | **Inferred:** Tower buttons get native `<button>` focus, but no arrow-key navigation or keyboard shortcuts. |
| Mobile touch gestures | **Inferred:** Uses `onClick` which works on tap, but no swipe/pinch. |
| Undo/redo | **Inferred:** No undo stack. Move log is display-only. |
| Difficulty levels beyond disk count | **Inferred:** Only disk count varies difficulty. |

## Risks / Unknowns

| Risk | Details |
|------|---------|
| Timer drift | `setInterval(1000)` is not precise; may accumulate seconds over long play sessions. **Inferred:** Acceptable for a game timer, but not a stopwatch. |
| No persistence | Refreshing the page loses all progress. **Confirmed:** No save mechanism exists. |
| Single component scaling | All UI logic in one 246-line component. **Inferred:** Fine for current scope, may need decomposition if features grow. |
| Auto solve interval cleanup | `cancelAutoSolve` clears interval, but if React StrictMode double-invokes effects, there may be a brief timing gap. **Inferred:** Not observed in tests. |
| Disk width on very small screens | Disk width formula `20 + disk * 18` px; with 8 disks = 164px per disk. Tower container may clip. **Inferred:** Responsive breakpoint at 480px reduces disk height but not width. |

## Questions for PM/BA/Domain Owner

1. Should invalid moves be logged in the move history? Currently only valid moves appear.
2. Is game state persistence (localStorage) needed for save/resume across sessions?
3. Should there be a leaderboard or move comparison (user moves vs optimal)?
4. Is drag-and-drop still desired as an interaction model?
5. Should the timer display fractional seconds or just whole seconds?
6. Is there a target for maximum supported disk count beyond 8?
7. Should Auto Solve speed be configurable by the user?
