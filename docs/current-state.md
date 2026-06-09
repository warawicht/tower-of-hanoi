# Tower of Hanoi — Current State

## Scope Analyzed

All 9 source files under `src/`, plus `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`.

## System Overview

Single-page React app implementing a playable Tower of Hanoi puzzle game. No backend, no routing, no external services. Entirely client-side.

**Architecture:**
```
src/main.tsx          → React mount point
src/App.tsx           → Single UI component (all state, handlers, rendering)
src/App.css           → All component styles
src/index.css         → Global base styles
src/game-logic.ts     → Pure functions, zero React dependency
src/use-timer.ts      → Custom React hook for timer
src/test-setup.ts     → Vitest + jest-dom setup
src/game-logic.test.ts → 29 pure logic tests
src/App.test.tsx       → 25 UI interaction tests
```

## Entry Points

| Entry | Type | File |
|-------|------|------|
| Browser SPA | `index.html` → `src/main.tsx` | Mounts `<App />` into `#root` |
| Dev server | `vite` (port 5173) | `npm run dev` |
| Tests | `vitest` | `npm test` |
| Build | `tsc -b && vite build` → `dist/` | `npm run build` |

No routes, no API calls, no background jobs.

## Major Dependencies

| Dependency | Version | Role |
|------------|---------|------|
| React | ^19.1.0 | UI framework |
| React DOM | ^19.1.0 | DOM rendering |
| Vite | ^6.3.5 | Build tool + dev server |
| Vitest | ^3.2.1 | Test runner |
| React Testing Library | ^16.3.0 | Component tests |
| jest-dom | ^6.6.3 | DOM matchers |
| TypeScript | ^5.8.3 | Type system (strict mode) |
| jsdom | ^26.1.0 | Test environment |

No DB, cache, queue, external API, feature flags, or analytics.

## Module Details

### `src/game-logic.ts` — Pure Game Engine

**Exports:**
- `GameState` — interface: `{ towers: number[][], diskCount: number, moves: number, status: 'playing' | 'invalid' | 'solved' }`
- `createInitialGame(diskCount)` — all disks on tower 0, largest at bottom (`[n, n-1, ..., 1]`)
- `isValidMove(game, from, to)` — enforces: source not empty, from ≠ to, smaller on larger only, not solved
- `moveDisk(game, from, to)` — returns new `GameState` (immutable). Auto-detects win.
- `checkWin(game)` — all disks on tower index 2 in descending order
- `getOptimalMoves(diskCount)` — `2^n - 1`
- `solveHanoi(n, from?, to?, aux?)` — recursive, returns `[from, to][]` move sequence

**Business rules visible in code:**
- Disks numbered 1 (smallest) to N (largest)
- Tower indices: 0=A, 1=B, 2=C (only tower 2 counts as win target)
- Win condition: all disks on tower 2, strictly descending `[n, n-1, ..., 1]`
- Move validation blocks on solved state
- Invalid moves return same towers with `status: 'invalid'`, move counter unchanged

### `src/App.tsx` — UI Component

**State:**
| State | Type | Purpose |
|-------|------|---------|
| `diskCount` | `number` | Selected disk count (3–8), used for New Game |
| `game` | `GameState` | Current game state |
| `selectedTower` | `number \| null` | Click-to-move: first click selects source |
| `isSolving` | `boolean` | Auto solve animation in progress |
| `moveLog` | `MoveLog[]` | History of valid moves for log panel |

**Interaction model:**
1. Click tower → selects source (if has disks)
2. Click another tower → attempts move
3. Click same tower → deselects
4. Invalid status auto-clears on any next interaction

**Auto Solve:** Resets to initial state, computes `solveHanoi(diskCount)`, replays at 500ms intervals via `setInterval`. Restart/New Game cancels.

### `src/use-timer.ts` — Timer Hook

- Starts on first valid move (not on render)
- Stops on solve
- Resets on restart/new game
- Uses `setInterval(1000)` + `useEffect` cleanup

## Test Coverage

**54 tests total, all passing.**

| Suite | Count | Coverage |
|-------|-------|----------|
| `game-logic.test.ts` | 29 | Init, valid/invalid moves, win detection, optimal moves, solver correctness (replays 3/4/5 disks) |
| `App.test.tsx` | 25 | Render, click-to-move, deselect, invalid feedback + auto-clear, move counter, restart, new game, timer start/stop/reset, solve state, disk range, auto solve (play, disabled state, cancel), move log (show, order, reset, auto solve) |

## Side Effects

- `setInterval` for timer (`use-timer.ts`) — cleaned up via `useEffect` return
- `setInterval` for auto solve animation (`App.tsx`) — cleaned up via `cancelAutoSolve`
- DOM `scrollIntoView` on log panel — triggered by `useEffect` on `moveLog` change
- No network requests, no localStorage, no cookies

## Risks and Unknowns

| Risk | Details |
|------|---------|
| Timer drift | `setInterval(1000)` is not precise; may drift over long sessions |
| Auto solve memory | `solveHanoi(8)` generates 255 moves array — negligible, but no upper bound enforced beyond UI select max of 8 |
| Auto solve closure | `handleAutoSolve` captures `initial` in closure and manually tracks `currentGame` outside React state — works but fragile if refactored |
| No persistence | Game state lost on page refresh — no save/resume |
| Single component | `App.tsx` is 246 lines with 5 pieces of state — could benefit from extraction if more features are added |
| Disk width formula | `20 + disk * 18` px — hardcoded, not responsive to tower container width on very small screens |

## Suggested Next Files/Modules to Inspect

- `src/App.css` — all layout/style decisions, responsive breakpoint at 480px
- `vite.config.ts` — Vitest config, jsdom environment
- `tsconfig.json` — strict mode with `noUncheckedIndexedAccess`
