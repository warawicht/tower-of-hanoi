# Function / Flow Explanation: handleTowerClick (Click-to-Move + Auto Solve)

## Scope

- **Files reviewed:** `src/App.tsx` (full file, 246 lines), `src/game-logic.ts` (full file, 91 lines), `src/use-timer.ts` (full file, 36 lines)
- **What was not reviewed:** CSS files (no logic), test files (behavioral, not runtime)
- **Uncertainties:** None — all code was reviewed and is self-contained

## Summary

This covers the two ways a game state transition happens in the Tower of Hanoi app:

1. **`handleTowerClick`** — the manual click-to-move interaction. The player clicks a source tower, then a destination tower. The function validates and executes the move, or rejects it with feedback.

2. **`handleAutoSolve`** — the automated solver. Resets the board and replays the optimal solution move-by-move using a `setInterval`.

Both ultimately call the same pure functions (`isValidMove`, `moveDisk`) from `game-logic.ts`.

## Responsibility

- **`handleTowerClick`**: Manages the two-click interaction model (select source → select destination). Delegates validation and state transition to pure logic. Manages invalid status auto-clear, move logging, and timer lifecycle.
- **`handleAutoSolve`**: Orchestrates animated replay of the optimal solution. Resets state, computes moves via `solveHanoi`, then replays them on a timer.
- **`game-logic.ts` functions**: Own all rule enforcement and state transitions. Never touch React or side effects.

## Inputs

### `handleTowerClick(towerIndex: number)`

| Input | Type | Source |
|-------|------|--------|
| `towerIndex` | `number` (0, 1, or 2) | Click event on `<button aria-label="tower N">` |
| `game` (from closure) | `GameState` | React state |
| `selectedTower` (from closure) | `number \| null` | React state |
| `isSolving` (from closure) | `boolean` | React state |

### `handleAutoSolve()`

No parameters. Reads `game.diskCount` and `isSolving` from React state.

### `game-logic.ts` pure functions

| Function | Inputs | Output |
|----------|--------|--------|
| `isValidMove(game, from, to)` | `GameState`, two tower indices | `boolean` |
| `moveDisk(game, from, to)` | `GameState`, two tower indices | New `GameState` |
| `checkWin(game)` | `GameState` | `boolean` |
| `solveHanoi(n, from?, to?, aux?)` | Disk count, tower indices | `[number, number][]` |

## Outputs and Side Effects

### `handleTowerClick`

| Output | Type | Trigger |
|--------|------|---------|
| `setGame(nextState)` | React state update | Valid move |
| `setGame({...game, status: 'invalid'})` | React state update | Invalid move |
| `setSelectedTower(i)` / `(null)` | React state update | Select/deselect |
| `setMoveLog([...log, entry])` | React state update (append) | Valid move only |
| `timer.start()` | Starts `setInterval(1000)` | First valid move |
| `timer.stop()` | Stops interval | Solve detected |

No DB writes, no external calls, no message publishing, no logging library calls.

### `handleAutoSolve`

| Output | Type | Trigger |
|--------|------|---------|
| `setGame(initial)` then `setGame(next)` per tick | React state update | Reset + each animation tick |
| `setMoveLog([...log, entry])` per tick | React state update (append) | Each move |
| `setIsSolving(true/false)` | React state update | Start/end of animation |
| `timer.start()` / `timer.stop()` | Interval lifecycle | Animation start/end |
| `setInterval(500)` | Browser timer | Created on start, cleared on end |

### `game-logic.ts` functions

All are pure. Zero side effects. Return new `GameState` objects or primitives.

## Main Flow

### Flow A: Manual Move (valid)

1. User clicks tower `i` → `handleTowerClick(i)` called
2. Guard checks: if `game.status === 'solved'` or `isSolving` → **return immediately** (no-op)
3. If `game.status === 'invalid'` → reset to `'playing'` (auto-clear)
4. If `selectedTower === null` (no source selected yet):
   - `setGame(currentGame)` (applies invalid-clear if needed)
   - If tower `i` has disks → `setSelectedTower(i)` (highlight it)
   - If tower `i` is empty → no selection (silently ignored)
   - **return**
5. If `selectedTower === towerIndex` (same tower clicked again):
   - `setSelectedTower(null)` (deselect)
   - **return**
6. At this point, `selectedTower` is set and `towerIndex` is different — attempt move:
   - Call `isValidMove(currentGame, selectedTower, towerIndex)`
7. If valid:
   - Call `moveDisk(currentGame, selectedTower, towerIndex)` → returns new `GameState`
   - `setGame(nextState)` — triggers re-render of board, stats, status
   - Extract disk number from source tower's top element
   - `setMoveLog([...log, { disk, from, to }])` — appends to move history
   - If `nextState.status === 'solved'` → `timer.stop()` else `timer.start()`
   - `setSelectedTower(null)` — clear selection
8. If invalid:
   - `setGame({...currentGame, status: 'invalid'})` — shows "Invalid move"
   - `setSelectedTower(null)` — clear selection
   - Move counter unchanged, no log entry

### Flow B: Auto Solve

1. User clicks "Auto Solve" → `handleAutoSolve()` called
2. Guard: if `isSolving` or `game.status === 'solved'` → **return**
3. Create fresh initial state: `createInitialGame(game.diskCount)`
4. Compute move sequence: `solveHanoi(game.diskCount)` → `[from, to][]`
5. Reset all state: `setGame(initial)`, `setSelectedTower(null)`, `setMoveLog([])`, `setIsSolving(true)`
6. `timer.reset()` then `timer.start()`
7. Start `setInterval(500ms)`:
   - Each tick: read next `[from, to]` from move sequence
   - Extract disk number from closure-local `currentGame`
   - `currentGame = moveDisk(currentGame, from, to)` (closure-local, not React state)
   - `setGame(currentGame)` (push to React)
   - `setMoveLog([...log, { disk, from, to }])`
   - Increment step counter
   - If all moves done → `clearInterval`, `setIsSolving(false)`
8. On completion: timer stops, status is "solved" (set by `moveDisk` detecting win)

## Conditions and Branches

### `handleTowerClick`

| Condition | Branch | Result |
|-----------|--------|--------|
| `game.status === 'solved'` | Early return | All clicks ignored after solve |
| `isSolving === true` | Early return | All clicks ignored during auto solve |
| `game.status === 'invalid'` | Status reset | Auto-clear to `'playing'` before processing |
| `selectedTower === null` | Select source | If tower has disks, select it; else no-op |
| `selectedTower === towerIndex` | Deselect | Clear selection, no move |
| `isValidMove(...) === true` | Execute move | New game state, log entry, timer update |
| `isValidMove(...) === false` | Reject move | Status = `'invalid'`, no counter change |
| `nextState.status === 'solved'` | Stop timer | Game over |
| `nextState.status !== 'solved'` | Start timer | Timer starts or continues |

### `isValidMove` (game-logic.ts)

| Condition | Result |
|-----------|--------|
| `game.status === 'solved'` | `false` |
| `from === to` | `false` |
| Source tower empty | `false` |
| Target tower index invalid | `false` |
| Disk to move > top of target tower | `false` |
| All checks pass | `true` |

### `moveDisk` (game-logic.ts)

| Condition | Result |
|-----------|--------|
| `!isValidMove(game, from, to)` | Returns `{...game, status: 'invalid'}` — no tower changes |
| Valid move | Deep-copies towers, moves disk, increments counter, checks win |
| `checkWin` returns true after move | Sets `status: 'solved'` |

## Error Handling

- **No try/catch anywhere.** All functions are synchronous and operate on in-memory data.
- `moveDisk` uses `!` non-null assertions after validation guarantees (e.g., `newTowers[from]!.pop()!`). If `isValidMove` has a bug, this could throw. Not observed in practice because `isValidMove` guards all preconditions.
- `handleAutoSolve` captures `currentGame` in closure. If the interval fires after component unmount, it would call `setGame` on an unmounted component. React 19 warns about this but does not throw.
- **No error boundary** wraps `<App />`. If any runtime error occurs, the entire app crashes to white screen.

## Dependencies

### Internal

| Dependency | Used by | Purpose |
|------------|---------|---------|
| `game-logic.ts` → `isValidMove` | `handleTowerClick` | Validate move before executing |
| `game-logic.ts` → `moveDisk` | `handleTowerClick`, `handleAutoSolve` | Execute state transition |
| `game-logic.ts` → `checkWin` | `moveDisk` (internal) | Detect solved state |
| `game-logic.ts` → `createInitialGame` | `handleRestart`, `handleNewGame`, `handleAutoSolve` | Reset board |
| `game-logic.ts` → `getOptimalMoves` | `App` render | Display optimal count |
| `game-logic.ts` → `solveHanoi` | `handleAutoSolve` | Compute move sequence |
| `use-timer.ts` → `useTimer` | `App` | Timer lifecycle |

### External

None. No database, no API calls, no message queues, no third-party SDKs.

## Data Touched

### `GameState` (the core data structure)

```typescript
interface GameState {
  towers: number[][];          // 3 arrays, each containing disk numbers (1=smallest)
  diskCount: number;           // 3-8, set at creation, never changes
  moves: number;               // Incremented only on valid moves
  status: 'playing' | 'invalid' | 'solved';
}
```

- `towers[0]` = Tower A, `towers[1]` = Tower B, `towers[2]` = Tower C
- Disks stored as numbers: `[5, 4, 3, 2, 1]` means 5 disks, largest at bottom
- Always immutable — `moveDisk` deep-copies before modifying

### `MoveLog` (UI-only, not in GameState)

```typescript
interface MoveLog {
  disk: number;    // Which disk was moved
  from: number;    // Source tower index (0-2)
  to: number;      // Destination tower index (0-2)
}
```

- Stored as `MoveLog[]` in React state
- Only appended on valid moves
- Cleared on restart/new game
- Disk number is extracted **before** calling `moveDisk` (reads from current state's tower top)

## Edge Cases and Risks

| Edge Case | Behavior | Risk |
|-----------|----------|------|
| Click solved board | All clicks return immediately | None — correct |
| Click during auto solve | All clicks return immediately | None — correct |
| Auto solve + unmount | Interval may fire after unmount | Low — React warns but doesn't crash |
| 8-disk auto solve | Generates 255 DOM log entries | Low — but many DOM nodes |
| `setInterval` throttled by browser | Auto solve may slow in background tab | Low — expected browser behavior |
| Disk width formula (`20 + disk * 18`) | 8-disk width = 164px, tower container may clip on narrow screens | Low — CSS `flex: 1` helps but not guaranteed |
| `moveDisk` called with invalid args | `!` assertions could throw | Very low — `isValidMove` guards all paths |

### Key Architectural Note

`handleAutoSolve` maintains a **closure-local `currentGame`** variable alongside React's `game` state. This is necessary because `moveDisk` needs the actual current towers (not stale React state from a closure) to determine which disk is moving and to validate the next move. The closure-local variable is the source of truth during auto solve; React state is just for rendering.

This dual-state pattern works but is fragile — if someone adds logic that reads React's `game` state during auto solve, it would be stale. The `isSolving` guard in `handleTowerClick` prevents this by blocking user interaction during auto solve.

## File References

| File | Why it matters |
|------|---------------|
| `src/App.tsx:60-100` | `handleTowerClick` — all manual move logic |
| `src/App.tsx:118-153` | `handleAutoSolve` — animated solver |
| `src/App.tsx:102-116` | `handleRestart` / `handleNewGame` — reset flows |
| `src/game-logic.ts:21-38` | `isValidMove` — all validation rules |
| `src/game-logic.ts:40-61` | `moveDisk` — state transition + win detection |
| `src/game-logic.ts:63-72` | `checkWin` — win predicate |
| `src/game-logic.ts:78-90` | `solveHanoi` — recursive solver |
| `src/use-timer.ts:1-36` | `useTimer` — timer side effect encapsulation |
