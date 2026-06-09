# API Endpoint & Message Consumer Catalog

## Scope

- **Files reviewed:** `src/App.tsx`, `src/main.tsx`, `src/game-logic.ts`, `src/use-timer.ts`, `index.html`
- **What may be missing:** Nothing — this is a complete client-side SPA with no backend. All source files were reviewed.

## HTTP Endpoints

This application has **no HTTP endpoints**. It is a client-side single-page application (React SPA) served as static files. There is no server, no router, no API layer, no controller code.

The only HTTP transaction is the initial page load:

| Method | Path | Handler / Function | Auth | Middleware | Source File | Notes |
|--------|------|--------------------|------|------------|-------------|-------|
| GET | `/` | Static file serving (Vite dev server or static host) | no | none | `index.html` | SPA shell. Not an application endpoint — standard static file serving. |

All game logic runs entirely in the browser via JavaScript. No XHR/fetch calls exist in the codebase.

## Message Consumers

This application has **no message consumers**. There is no Kafka, RabbitMQ, SQS, Pub/Sub, Redis Streams, WebSocket, or any other message infrastructure.

| Type | Topic / Queue / Stream | Consumer Group / Subscription | Handler / Function | Source File | Main Side Effects | Notes |
|------|------------------------|-------------------------------|--------------------|-------------|-------------------|-------|

*No rows — no message consumers exist in this codebase.*

## Internal Event-like Mechanisms

While there are no network-level endpoints or consumers, the application does have internal event-like patterns worth documenting for onboarding:

### DOM Event Handlers (User Interaction)

| Event | Target | Handler | Source File | Behavior |
|-------|--------|---------|-------------|----------|
| `click` | Tower buttons (`<button aria-label="tower N">`) | `handleTowerClick(i)` | `src/App.tsx:60` | Select source, deselect, or attempt disk move |
| `click` | "New Game" button | `handleNewGame()` | `src/App.tsx:110` | Reset with selected disk count |
| `click` | "Restart" button | `handleRestart()` | `src/App.tsx:102` | Reset keeping current disk count |
| `click` | "Auto Solve" button | `handleAutoSolve()` | `src/App.tsx:118` | Reset + replay optimal solution at 500ms intervals |
| `change` | Disk count `<select>` | `setDiskCount(Number(e.target.value))` | `src/App.tsx:172` | Updates disk count state (does not reset game) |

### Timer Interval

| Mechanism | Trigger | Source File | Side Effect |
|-----------|---------|-------------|-------------|
| `setInterval(1000)` | `timer.start()` called on first valid move | `src/use-timer.ts:10` | Increments `elapsedSeconds` state every second |
| `setInterval(500)` | `handleAutoSolve()` | `src/App.tsx:133` | Replays one move per tick from optimal solution |

## Observations

- **No auth concerns** — no endpoints to secure, no user identity, no sessions.
- **No network security surface** — the application makes zero network requests after initial page load.
- **No retry / dead-letter concerns** — no message consumers, no async I/O.
- **No payment / money movement / sensitive data paths** — this is a puzzle game.
- **Timer drift risk** — `setInterval(1000)` is used for the game timer. Not precise over long durations. Acceptable for a game, but worth noting.
- **Auto solve interval cleanup** — `cancelAutoSolve()` clears the interval, but if the component unmounts unexpectedly, the interval reference may not be cleaned. Not observed in practice due to single-page nature.

## Coverage Gaps

- No gaps — all source files reviewed. The codebase is 9 files totaling ~600 lines.
- No backend exists to catalog.
- No configuration files reference external services, queues, or API endpoints.

## File References

- `src/App.tsx`: Only component with event handlers (effectively the "router" for user interaction)
- `src/main.tsx`: React mount point — confirms no routing library or API setup
- `src/game-logic.ts`: Pure logic — confirms no I/O, no side effects, no network calls
- `src/use-timer.ts`: Timer hook — confirms only `setInterval`-based mechanism
- `index.html`: SPA shell — confirms static-only serving
- `package.json`: Dependencies list — confirms no HTTP client, no message library, no API framework
