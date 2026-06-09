# ADR-001: Immutable Pure Logic Module with React State Shell

## Status: Existing (Retrospective)

## Context

The Tower of Hanoi game requires both puzzle logic (rules, validation, win detection) and interactive UI (click handling, timer, move history). The system was built from scratch with no existing architecture constraints.

The core design question: how to separate game rules from UI rendering in a way that is testable, predictable, and maintainable.

## Current Decision

**Game logic lives in a pure, stateless module (`game-logic.ts`). React components own all state and side effects.**

The architecture splits into three layers:

```
┌─────────────────────────────────────────────┐
│  UI Layer (App.tsx)                         │
│  - All React state (game, selection, log)   │
│  - Side effects (timer, scroll, animation)  │
│  - Event handlers (click → dispatch)        │
├─────────────────────────────────────────────┤
│  Hook Layer (use-timer.ts)                  │
│  - Encapsulated timer side effect           │
│  - start / stop / reset API                 │
├─────────────────────────────────────────────┤
│  Logic Layer (game-logic.ts)                │
│  - Pure functions only                      │
│  - No React imports, no side effects        │
│  - Immutable: always returns new GameState  │
└─────────────────────────────────────────────┘
```

**Confirmed:** `game-logic.ts` has zero imports from React. Every function takes a `GameState` in and returns a new `GameState` out. No mutation of arguments.

**Confirmed:** `App.tsx` is the sole state owner. It holds 5 pieces of state (`diskCount`, `game`, `selectedTower`, `isSolving`, `moveLog`) plus the `useTimer` hook.

**Confirmed:** `use-timer.ts` is the only extracted hook — it encapsulates `setInterval` + cleanup, exposing an imperative API (`start`, `stop`, `reset`).

## Evidence from Code

### Pure logic module (`game-logic.ts`, 91 lines)

| Export | Signature | Purity |
|--------|-----------|--------|
| `createInitialGame` | `(diskCount) → GameState` | ✅ Deterministic, no side effects |
| `isValidMove` | `(game, from, to) → boolean` | ✅ Read-only, no mutation |
| `moveDisk` | `(game, from, to) → GameState` | ✅ Returns new object, original unchanged |
| `checkWin` | `(game) → boolean` | ✅ Read-only predicate |
| `getOptimalMoves` | `(diskCount) → number` | ✅ Pure formula `2^n - 1` |
| `solveHanoi` | `(n, from?, to?, aux?) → [number, number][]` | ✅ Recursive, deterministic |

`GameState` interface is a plain data object with no methods:
```typescript
interface GameState {
  towers: number[][];
  diskCount: number;
  moves: number;
  status: 'playing' | 'invalid' | 'solved';
}
```

### UI component (`App.tsx`, 246 lines)

All state transitions happen through `setGame(next)` where `next` comes from `moveDisk()` (pure) or `{ ...game, status: 'invalid' }` (spread copy). The component never mutates `game` directly.

### Test separation (`game-logic.test.ts` vs `App.test.tsx`)

- **29 pure logic tests** run with no React, no DOM, no jsdom
- **25 UI tests** run with jsdom + React Testing Library
- **Confirmed:** Logic tests execute in ~ms; UI tests involve render + act overhead

## Rationale (Inferred)

1. **Testability first.** Pure functions can be unit-tested without React overhead. 29 of 54 tests (54%) run with zero framework dependency. This was the primary driver — the project was built TDD and pure functions give fast, deterministic test cycles.

2. **Predictability.** Immutable state means `moveDisk` can never corrupt game state. The old state always exists until replaced by `setGame`. This eliminates an entire class of bugs (stale references, accidental mutation).

3. **Separation of concerns.** Game rules have no reason to know about React, timers, or DOM events. This makes `game-logic.ts` reusable in theory (e.g., a different UI framework, a solver CLI, or a backend verification endpoint).

4. **Single component pragmatism.** At current scope (1 board, 3 controls, 1 log panel), decomposing into multiple React components would add indirection without proportional benefit. **Inferred:** The decision was to extract only what has independent testable behavior (timer hook) and keep the rest together.

## Consequences

### Positive

| Consequence | Evidence |
|-------------|----------|
| Fast logic test cycle | 29 tests run without jsdom/React |
| Game rules are framework-agnostic | `game-logic.ts` has zero React imports |
| State bugs are rare | Immutable pattern enforced by `moveDisk` always returning new object |
| Solver is independently testable | `solveHanoi` verified by replaying full games for n=3,4,5 |
| Clear mental model | UI → calls pure function → sets new state → re-renders |

### Negative

| Consequence | Evidence |
|-------------|----------|
| App.tsx is growing | 246 lines, 5 states, 4 handlers, 3 JSX sections |
| Move log is UI-only | Log state is not in `GameState`, so `moveDisk` doesn't record moves — the UI must extract the disk number before calling `moveDisk` |
| Auto solve has dual state | `handleAutoSolve` maintains a closure-local `currentGame` alongside React's `game` state to track moves for logging |
| No undo possible | Immutable states are created but not stored — each `setGame` discards the previous state |

## Trade-offs

| Trade-off | Choice Made | Alternative |
|-----------|-------------|-------------|
| State location | UI component owns all state | State machine library (XState, Zustand) |
| Mutation model | Immutable (spread + new object) | Mutable with immer |
| Component structure | Single `App` component | Decomposed (Board, Tower, Controls, LogPanel) |
| Timer encapsulation | Custom hook with imperative API | `useReducer` + context |
| Auto solve animation | `setInterval` in component | `requestAnimationFrame` or async generator |
| Move log storage | Separate `useState<MoveLog[]>` | Include in `GameState` |

## Technical Debt / Risks

| Item | Severity | Details |
|------|----------|---------|
| Monolithic component | Medium | At 246 lines it's manageable. If features grow (undo, keyboard nav, tutorials), decomposition becomes necessary. |
| Auto solve closure-local state | Medium | `currentGame` in `handleAutoSolve` is a mutable variable in a closure — it works but is fragile. If the interval callback needs to access latest React state for any reason, this pattern breaks. |
| Move log not in GameState | Low | The UI extracts disk number *before* calling `moveDisk` (`currentGame.towers[selectedTower][last]`). This coupling between UI and game data structure is implicit. |
| Timer drift | Low | `setInterval(1000)` drifts. Acceptable for a game, but would need `Date.now()` delta for precision. |
| No error boundary | Low | If `moveDisk` ever throws, the entire app crashes. No React error boundary wraps `<App />`. |

## Alternatives Considered Now

### 1. State Machine (XState / finite state machine)

Would formalize the `'playing' | 'invalid' | 'solved'` state machine with explicit transitions. Auto solve would be a first-class state.

**Trade-off:** Adds a dependency and learning curve. Current `GameState.status` + `isValidMove` already encodes the state machine implicitly. Overkill for 3 states.

### 2. Immer for immutable updates

Replace `const newTowers = game.towers.map(t => [...t])` with `produce(game, draft => { draft.towers[from].pop(); })`.

**Trade-off:** Slightly cleaner `moveDisk` implementation. But `moveDisk` is 20 lines — the complexity isn't in the mutation, it's in the validation. No real gain.

### 3. Decomposed React components

Extract `Board`, `Tower`, `Controls`, `LogPanel`, `Status` as separate components with props.

**Trade-off:** Each component needs slices of state + callbacks. Would require either prop drilling or context. Current size doesn't justify the indirection. **Trigger for reconsideration:** if `App.tsx` exceeds ~350 lines.

### 4. Include move log in GameState

Add `moveLog: MoveLog[]` to `GameState` so `moveDisk` records the move.

**Trade-off:** Couples display concern (log) into domain model. Pure logic module shouldn't care about UI history. Current separation is correct.

## Unknowns / Questions Needing Validation

- Is the monolithic component approach intentional, or was decomposition planned but not yet done? [Unknown]
- Was a state machine library considered and rejected, or never considered? [Unknown]
- Is the auto solve closure-local `currentGame` pattern a known design choice or an accidental workaround? [Inferred: workaround because `moveDisk` doesn't log moves]
- Will undo/redo be needed? If so, the current architecture (no state history) would need significant changes. [Unknown]
- Is `game-logic.ts` intended to be published as an independent package? [Unknown — but the clean separation makes it possible]
