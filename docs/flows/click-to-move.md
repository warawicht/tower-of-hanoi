# Flow: Click-to-Move (User Plays a Turn)

## Flow Name
`click-to-move`

## Scope / Files Analyzed
| File | Role |
|------|------|
| `src/App.tsx:60-100` | `handleTowerClick` — main orchestrator |
| `src/App.tsx:201-225` | JSX — tower button render + click binding |
| `src/game-logic.ts:21-38` | `isValidMove` — validation |
| `src/game-logic.ts:40-61` | `moveDisk` — state transition |
| `src/game-logic.ts:63-72` | `checkWin` — win detection |
| `src/use-timer.ts:1-36` | `useTimer` — timer start/stop |

## Trigger / Entrypoint

User clicks a tower `<button>` in the board. Each tower renders as:

```
<button onClick={() => handleTowerClick(i)} aria-label={`tower ${i}`}>
```

`handleTowerClick(towerIndex: number)` is called.

## Preconditions

| Condition | Source |
|-----------|--------|
| `game.status !== 'solved'` | Guard at line 62 |
| `isSolving === false` | Guard at line 62 (auto solve not running) |
| `game` is a valid `GameState` | Initialized by `createInitialGame`, updated only by `moveDisk` |

## Main Call Chain

### Branch 1: No tower selected → Select source

```
User clicks tower i
  → handleTowerClick(i)
    → game.status === 'solved' || isSolving?  → RETURN (blocked)
    → Clear invalid: currentGame = status === 'invalid' ? {...game, status:'playing'} : game
    → selectedTower === null?  → YES (first click)
      → setGame(currentGame)          // clears invalid if present
      → towers[i].length > 0?
        → YES: setSelectedTower(i)    // highlight tower, wait for second click
        → NO:  (no-op, no tower selected)
      → RETURN
```

### Branch 2: Same tower clicked → Deselect

```
User clicks tower i (same as selectedTower)
  → handleTowerClick(i)
    → selectedTower === towerIndex?  → YES
      → setSelectedTower(null)       // un-highlight
      → setGame(currentGame)         // clears invalid if present
      → RETURN
```

### Branch 3: Different tower → Attempt move

```
User clicks tower j (j !== selectedTower)
  → handleTowerClick(j)
    → isValidMove(currentGame, selectedTower, j)
      → Checks: status !== 'solved', from !== to, source not empty, disk <= top of target
      |
      ├── TRUE (valid move):
      │     → moveDisk(currentGame, selectedTower, j)
      │       → Deep-copies towers
      │       → Pops disk from source, pushes to target
      │       → moves++
      │       → status = 'playing'
      │       → checkWin(updated):
      │         → towers[2].length === diskCount?
      │         → Each element towers[2][i] === diskCount - i?
      │         |
      │         ├── TRUE:  updated.status = 'solved'
      │         └── FALSE: (unchanged)
      │       → RETURNS new GameState
      │     → setGame(next)
      │     → Extract disk number from currentGame.towers[selectedTower][last]
      │     → setMoveLog([...log, { disk, from: selectedTower, to: j }])
      │     → next.status === 'solved'?
      │       ├── YES: timer.stop()
      │       └── NO:  timer.start()   // starts on first move, no-op if already running
      │     → setSelectedTower(null)
      │
      └── FALSE (invalid move):
            → setGame({...currentGame, status: 'invalid'})
            → setSelectedTower(null)
```

## Data Flow

```
GameState (immutable)
  ┌─────────────────────────────────────┐
  │ towers: number[][]                  │ ← copied + mutated by moveDisk
  │ diskCount: number                   │ ← set at game creation, never changes
  │ moves: number                       │ ← incremented only on valid moves
  │ status: 'playing'|'invalid'|'solved'│ ← set by moveDisk or UI
  └─────────────────────────────────────┘

MoveLog[] (append-only)
  ┌─────────────────────┐
  │ disk: number        │ ← read from source tower top before move
  │ from: number (0-2)  │
  │ to: number (0-2)    │
  └─────────────────────┘

React State Flow:
  handleTowerClick
    → setGame(next)          // triggers board re-render
    → setMoveLog(appended)   // triggers log panel re-render + scrollIntoView
    → setSelectedTower(null) // triggers tower un-highlight
    → timer.start()/stop()   // may trigger timer useEffect
```

## Business Rules / Validations

| Rule | Location | Confirmed |
|------|----------|-----------|
| Only top disk can move | `isValidMove` reads `source[source.length - 1]` | ✅ |
| Larger disk cannot be placed on smaller | `diskToMove > topTarget → false` | ✅ |
| Cannot move from empty tower | `source.length === 0 → false` | ✅ |
| Cannot move to same tower | `from === to → false` | ✅ |
| No moves after solved | `status === 'solved' → false` in `isValidMove` + guard in `handleTowerClick` | ✅ |
| Move counter only increments on valid moves | `moveDisk` increments, invalid path in `handleTowerClick` does not call `moveDisk` | ✅ |
| Invalid status auto-clears on next interaction | `currentGame` reset at top of `handleTowerClick` | ✅ |
| Win only detected on tower index 2 | `checkWin` checks `towers[2]` only | ✅ |
| Win requires all disks in strict descending order | `towers[2][i] === diskCount - i` | ✅ |
| Timer starts on first valid move | `timer.start()` called only in valid-move branch | ✅ |
| Timer stops on solve | `timer.stop()` when `next.status === 'solved'` | ✅ |
| Log only records valid moves | `setMoveLog` only in valid-move branch | ✅ |

## DB Writes / Reads

None. All state is in-memory React state. Game is lost on page refresh.

## External Calls / Events / Notifications

None. No network, no analytics, no persistence.

## Side Effects

| Effect | Trigger | Cleanup |
|--------|---------|---------|
| `setInterval` for timer | `timer.start()` → `useEffect([running])` in `use-timer.ts` | `clearInterval` in effect cleanup |
| `scrollIntoView` on log panel | `useEffect([moveLog])` in `App.tsx` | None (idempotent DOM call) |
| DOM class toggle on tower | `selectedTower` state change | Automatic on re-render |

## Error Branches

| Branch | Behavior |
|--------|----------|
| Click solved game | `handleTowerClick` returns immediately (line 62) |
| Click during auto solve | `handleTowerClick` returns immediately (line 62) |
| Invalid move (empty source) | Cannot reach — empty tower cannot be selected as source |
| Invalid move (large on small) | `setGame({...game, status: 'invalid'})`, tower deselected, move counter unchanged |
| Click empty tower (no source selected) | `setGame(currentGame)` (clears invalid if needed), no tower selected |

## Observability Hooks

None. No logging, metrics, or audit trail.

## Open Questions

- Should invalid move be logged in `moveLog`? Currently only valid moves are logged. [Inferred: intentional, but not explicitly documented]
- What happens if `checkWin` is called with `diskCount = 0`? `towers[2].length (0) !== diskCount (0)` → returns `false`. But UI enforces min 3 disks. [Unknown: edge case not reachable in practice]
- Is there a plan to persist game state (localStorage)? [Unknown]
- Should the timer account for `setInterval` drift? [Unknown: acceptable for a game timer]

## Sequence Diagram (Valid Move)

```
User                  App.tsx                game-logic.ts         use-timer.ts
  │                      │                       │                     │
  ├── click tower 0 ────►│                       │                     │
  │   (selectedTower=    │                       │                     │
  │    null)              │                       │                     │
  │                      ├── setSelectedTower(0) │                     │
  │                      │   (re-render:         │                     │
  │                      │    tower 0 highlighted)                     │
  │                      │                       │                     │
  ├── click tower 2 ────►│                       │                     │
  │   (selectedTower=0)  │                       │                     │
  │                      ├── isValidMove(0,2) ──►│                     │
  │                      │◄── true ──────────────│                     │
  │                      ├── moveDisk(0,2) ─────►│                     │
  │                      │   │                   │                     │
  │                      │   │ deep copy towers  │                     │
  │                      │   │ pop from [0],     │                     │
  │                      │   │ push to [2]       │                     │
  │                      │   │ moves++           │                     │
  │                      │   │ checkWin()        │                     │
  │                      │◄── new GameState ─────│                     │
  │                      │                       │                     │
  │                      ├── setGame(next)       │                     │
  │                      ├── setMoveLog(...)     │                     │
  │                      ├── timer.start() ───────────────────────────►│
  │                      │   │                   │              setInterval(1s)
  │                      │   │                   │              setRunning(true)
  │                      ├── setSelectedTower(null)                    │
  │                      │                       │                     │
  │   (re-render:        │                       │                     │
  │    board updated,    │                       │                     │
  │    moves=1,          │                       │                     │
  │    log shows entry,  │                       │                     │
  │    tower 0 un-       │                       │                     │
  │    highlighted)      │                       │                     │
```
