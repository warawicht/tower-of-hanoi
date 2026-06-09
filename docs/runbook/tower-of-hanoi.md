# Runbook: Tower of Hanoi

## Metadata

- **Service name:** Tower of Hanoi
- **Service type:** Static SPA (client-side only)
- **Primary language/runtime:** TypeScript / React 19 / Vite 6
- **Deployment/runtime:** Static files served by CDN or static host — unknown (no deployment config in repo)
- **Owner/team:** unknown
- **Last reviewed:** unknown

## Purpose

This runbook covers incident response for the Tower of Hanoi static web application. Since this is a client-side SPA with no backend, the incident surface is narrow: serving failures, broken builds, or browser-side bugs.

**Intended for:**
- Static asset serving failures (CDN/host down)
- Broken production builds (bad deploy)
- Browser-side runtime errors reported by users

## Typical Symptoms

| Symptom | Likely Cause | Severity |
|---------|-------------|----------|
| Users report blank page | Build failed, missing `dist/` assets, or `index.html` not served | High |
| Users report 404 on `/` | Static host misconfigured or down | High |
| Users report stale/old version | CDN cache not invalidated after deploy | Medium |
| Game state lost on every interaction | JS bundle not loading — check browser console for errors | High |
| Auto solve animation hangs | Browser throttling `setInterval` in background tab (expected behavior) | Low |
| Timer drifts significantly | `setInterval(1000)` drift — inherent to implementation, not an incident | Low |
| Disk widths overflow on mobile | CSS issue at small screen sizes (< 360px width) | Low |

## Quick Checks

### Service Health

```bash
# Check if static assets are being served
curl -s -o /dev/null -w "%{http_code}" <DEPLOY_URL>/
# Expected: 200

# Check if JS bundle loads
curl -s -o /dev/null -w "%{http_code}" <DEPLOY_URL>/assets/index-*.js
# Expected: 200

# Check if CSS loads
curl -s -o /dev/null -w "%{http_code}" <DEPLOY_URL>/assets/index-*.css
# Expected: 200
```

> `DEPLOY_URL` is unknown — confirm with ops team.

### Build Integrity

```bash
# Clone and build locally to verify
git clone <REPO_URL> && cd tower-of-hanoi
npm ci
npx tsc -b --noEmit   # TypeScript check
npm test               # 54 tests should pass
npx vite build          # Should produce dist/

# Verify dist output
ls -la dist/
# Expected: index.html, assets/index-*.js, assets/index-*.css
```

### Test Suite

```bash
# Run full test suite
npx vitest run
# Expected: PASS (54), FAIL (0)

# If tests fail, check:
npx vitest run --reporter=verbose
```

## Incident Response Procedures

### Scenario 1: Blank Page / Site Down

1. **Confirm:** `curl -s -o /dev/null -w "%{http_code}" <DEPLOY_URL>/`
   - If non-200 → static host/CDN issue → escalate to ops/hosting provider
   - If 200 but blank page → JS bundle issue → proceed to step 2
2. **Check JS bundle:** Open `<DEPLOY_URL>` in browser, check DevTools Console for errors
   - If `Failed to load module` → broken build or missing assets → proceed to **Rollback**
3. **Check latest deploy:** Verify `dist/` was uploaded correctly
   - Compare file hashes in `dist/assets/` against a known-good build

### Scenario 2: Broken Production Build

1. **Reproduce locally:**
   ```bash
   npm ci && npx vite build
   ```
2. **If build fails:**
   - Check `tsc -b --noEmit` for type errors
   - Check `npm test` for test failures
3. **If build succeeds but app is broken:**
   - Open `dist/index.html` locally in browser
   - Check for runtime errors in console
4. **Root cause is likely:** a recent commit introduced a bug
   - `git log --oneline -10` to find recent changes
   - Test with `git stash` or checkout previous commit

### Scenario 3: Stale Version Served (CDN Cache)

1. **Confirm:** Compare deployed asset hashes against latest build
2. **Workaround:** Invalidate CDN cache for `/*` or `/assets/*`
   - Exact mechanism unknown — depends on hosting provider
3. **Prevention:** Consider adding cache-busting hashes to asset filenames (Vite does this by default via `index-[hash].js`)

## Rollback Procedure

1. **Identify last known-good commit:**
   ```bash
   git log --oneline -20
   ```
2. **Checkout and rebuild:**
   ```bash
   git checkout <good-commit>
   npm ci
   npm test
   npx vite build
   ```
3. **Redeploy `dist/` to static host**
   - Deploy mechanism unknown — confirm with ops team
4. **Verify:** `curl` the deploy URL and confirm 200 + working app

> No CI/CD pipeline, Dockerfile, or deployment scripts exist in the repo. Rollback is manual.

## Build & Deploy Reference

### Local Commands

| Command | Purpose |
|---------|---------|
| `npm ci` | Install exact dependencies from lockfile |
| `npm test` | Run all 54 tests |
| `npx tsc -b --noEmit` | TypeScript type check |
| `npx vite build` | Production build → `dist/` |
| `npm run dev` | Dev server on `localhost:5173` |

### Build Output

```
dist/
├── index.html              # SPA entry point
└── assets/
    ├── index-<hash>.js     # JS bundle (~198 KB, ~62 KB gzipped)
    └── index-<hash>.css    # Styles (~2.6 KB, ~0.9 KB gzipped)
```

### No Deployment Automation

- No Dockerfile
- No CI/CD config (`.github/workflows`, `Jenkinsfile`, etc.)
- No Kubernetes manifests
- No deployment scripts
- **Unknown:** How `dist/` gets deployed to production

## Monitoring & Observability

### What Exists

- **Test suite:** 54 tests (`npx vitest run`)
- **TypeScript compiler:** Catches type errors at build time

### What Does NOT Exist

| Missing | Impact |
|---------|--------|
| Health check endpoint | Cannot monitor uptime programmatically — but static hosting typically has its own health checks |
| Application logs | No `console.log` in production code, no logging library |
| Error tracking (Sentry, etc.) | Runtime JS errors invisible to team unless users report them |
| Analytics | No usage tracking, no page views, no event tracking |
| Uptime monitoring | No Pingdom/UptimeRobot/health check configured |
| Performance monitoring | No Core Web Vitals tracking |
| Alerting | No alerts configured |

### Recommended Minimum Observability

If this service matters to users, consider adding:
1. Uptime check on `<DEPLOY_URL>/` (external ping)
2. Sentry or similar for client-side JS error capture
3. Basic page view analytics

## Escalation

| Level | Action |
|-------|--------|
| **L1** | Follow this runbook. Run build + tests locally. |
| **L2** | If static host/CDN is down → contact hosting provider. If code bug → find owner via `git log`. |
| **L3** | Unknown — no escalation path documented. Confirm with ops team. |

**Unknown:** Who owns this service. No CODEOWNERS file, no contact info in repo.

## File References

| File | Why it matters |
|------|---------------|
| `package.json` | Dependencies, build/test scripts |
| `vite.config.ts` | Build config, test environment setup |
| `tsconfig.json` | TypeScript strict settings |
| `src/main.tsx` | React mount point — first JS that runs |
| `src/App.tsx` | All runtime logic — source of potential JS errors |
| `src/game-logic.ts` | Pure logic — unlikely to cause runtime errors (no I/O) |
| `src/use-timer.ts` | Timer hook — source of interval-related issues |
