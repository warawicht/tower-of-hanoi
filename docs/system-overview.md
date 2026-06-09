# System Overview

## Purpose

Browser-based Tower of Hanoi puzzle game. A single-page application where a player moves disks between three towers following the classic rules, with move tracking, timing, and an auto-solve feature.

## Scope

- **Covered:** Complete source code — game logic, UI component, timer hook, styles, tests, build config.
- **Not covered / unknown:** No backend, no deployment manifests, no CI/CD config, no environment configs, no monitoring setup.

## Context

- **Domain:** Puzzle/game. No business domain complexity beyond Tower of Hanoi rules.
- **Main user types:** Single anonymous player. No roles, no authentication.
- **Main use cases:**
  - Play the puzzle manually (click-to-move)
  - Watch the optimal solution via auto-solve
  - Adjust difficulty (3–8 disks)
  - Track progress (moves, timer, move history log)

## Architecture

- **Architecture style:** Two-layer — pure logic module + React UI shell.
- **Not a traditional N-tier or microservice.** Single-page client app with zero backend.

### Main modules

| Module | File | Responsibility |
|--------|------|----------------|
| Game Logic | `src/game-logic.ts` | Pure functions: init, validate moves, execute moves, detect win, compute optimal, solve. Zero side effects, zero framework dependency. |
| UI Component | `src/App.tsx` | Single React component. Owns all state, event handlers, auto-solve animation. Renders board, controls, status, move log. |
| Timer Hook | `src/use-timer.ts` | Custom React hook. Encapsulates `setInterval`-based timer with start/stop/reset API. |
| Styles | `src/App.css`, `src/index.css` | Component styles (responsive) and global base styles. |
| Tests | `src/game-logic.test.ts`, `src/App.test.tsx` | 54 tests total. Logic tests run without React; UI tests use jsdom + RTL. |
| Entry point | `src/main.tsx` | Mounts `<App />` into `#root` with React StrictMode. |

## Tech Stack

- **Language:** TypeScript (strict mode, `noUncheckedIndexedAccess`)
- **UI framework:** React 19
- **Build tool:** Vite 6 (dev server + production bundler)
- **Test framework:** Vitest 3 + React Testing Library 16 + jest-dom 6 + jsdom 26
- **Database:** None
- **Message broker / queue:** None
- **External integrations:** None
- **Configuration approach:** `vite.config.ts` for build/test settings; `tsconfig.json` for compiler options. No runtime config, no env vars.
- **Deployment/runtime hints:** `npm run build` produces static assets in `dist/`. Suitable for any static file host. Not confirmed from code.

## Entry Points

- **Main application entry point:** `src/main.tsx` → renders `<App />` into `index.html#root`
- **API/router entry points:** None. Single-page app, no routing.
- **Background jobs / consumers / schedulers:** None.
- **Build entry point:** `vite.config.ts` → `@vitejs/plugin-react`
- **Test entry point:** `vite.config.ts` → `test.setupFiles: ./src/test-setup.ts`

## Request Flows

### Flow: Manual Disk Move

1. User clicks a tower → `handleTowerClick(towerIndex)` called
2. If no source selected and tower has disks → tower highlighted as source (`selectedTower = towerIndex`)
3. User clicks a different tower → `isValidMove(game, from, to)` checks rules
4. If valid → `moveDisk(game, from, to)` returns new immutable `GameState`:
   - Disk popped from source, pushed to destination
   - Move counter incremented
   - `checkWin()` evaluated → status set to `'solved'` if all disks on tower C
5. `setGame(nextState)` triggers re-render
6. `setMoveLog(...)` appends entry to move history
7. Timer started (first move) or stopped (if solved)

### Flow: Auto Solve

1. User clicks "Auto Solve" → `handleAutoSolve()` called
2. Board resets to `createInitialGame(diskCount)`, `solveHanoi(diskCount)` computes optimal move sequence
3. `setInterval(500ms)` replays each move:
   - Calls `moveDisk(currentGame, from, to)` using closure-local state
   - Updates React state + move log per step
4. On completion: `setIsSolving(false)`, timer stops, status = "solved"

## Key Dependencies

### Internal (module-level)

```
main.tsx → App.tsx → game-logic.ts
                 → use-timer.ts
                 → App.css, index.css
```

- `App.tsx` depends on all other runtime modules
- `game-logic.ts` has zero internal dependencies (standalone)
- `use-timer.ts` depends only on React

### External

- None. No APIs, no databases, no third-party services.

## Risks and Unknowns

| Area | Status |
|------|--------|
| Deployment target | Not confirmed from code. Static `dist/` output suggests any CDN/host, but no Dockerfile, CI config, or deploy scripts exist. |
| Persistence | Not confirmed. No localStorage, no IndexedDB. Game state lost on refresh. |
| Analytics / monitoring | Not confirmed. No tracking, no error reporting, no logging. |
| Accessibility beyond basic | Partially confirmed. `aria-label` on towers and disk count selector, `role="status"` on game status, native `<button>` focus. No ARIA live regions for move announcements, no keyboard shortcuts. |
| Browser compatibility | Not confirmed. Uses modern React 19, Vite 6, ES2020 target. No polyfills or browserlist config visible. |
| Performance at max disks (8) | Not confirmed. Auto solve generates 255 moves for 8 disks — negligible for computation but produces 255 DOM log entries. |
| Production readiness | Not confirmed. No error boundaries, no service worker, no offline support. |

## File References

| File | Why it matters |
|------|---------------|
| `src/game-logic.ts` | Core domain logic — all game rules, state transitions, solver algorithm |
| `src/App.tsx` | Single UI component — all state, handlers, rendering |
| `src/use-timer.ts` | Timer hook — only extracted side effect |
| `src/main.tsx` | React mount point |
| `package.json` | Dependencies, scripts, project metadata |
| `vite.config.ts` | Build and test configuration |
| `tsconfig.json` | TypeScript strict mode settings |
| `src/game-logic.test.ts` | 29 pure logic tests — documents all rule behaviors |
| `src/App.test.tsx` | 25 UI tests — documents all interaction behaviors |
| `src/App.css` | Responsive layout, component styles |
| `index.html` | SPA shell, Vite entry |
