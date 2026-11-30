# SurviveX — Complete Security Audit (Milestone 1)

**Status:** Audit only — no source code was modified.
**Date:** 2026-11-30
**Scope:** `client/` (React + Vite + React Three Fiber), `server/` (Express + Prisma + PostgreSQL + Colyseus), Git-tracked configuration, deployment documentation.
**Method:** Static source review, console/log statement inventory, API route and middleware trace, Prisma schema review, environment-variable and Git-history inspection.

---

## 1. Executive summary

SurviveX is a functional multiplayer game with a **solid authentication foundation on the REST API** (bcrypt, JWT with issuer/audience/jti, server-side token revocation, safe player projections, centralized error envelope). The audit confirmed that password hashes are not returned by any endpoint and that production refuses to boot without a JWT secret.

However, the security boundary breaks down in three places:

1. **Multiplayer authority is effectively absent.** `GameRoom` copies client-supplied `x/y/z/rotY`, zone, cover, prop and disaster messages directly into authoritative state. Movement is sent every rendered frame with no rate limit, bounds check or speed check. Room joining is unauthenticated and accepts a client-chosen `sessionId` and spawn point.
2. **Session progress APIs have no authorization.** Any client with a session ID can read, modify and complete that session; the response also exposes the internal `userId`. Hiding routes in the frontend is not authorization.
3. **Logging is uncontrolled in hot paths.** Multiplayer state patches log player names and coordinates on every patch; the server logs full events, errors and health-check failures. These logs leak telemetry into browser consoles and server logs and add measurable overhead at 5–10 players.

Four **Critical/High** issues are game-integrity or access-control problems rather than credential theft. No hardcoded production credential was found in committed source. One tracked `client/.env` file exists (public API URL only), and `server/.env.example` contains a usable-looking JWT secret string that should be replaced with an explicit placeholder.

No live exploitation, browser performance measurement, or authenticated HTTP fuzzing was performed in this milestone — those are M6 activities. All statements below are based on source evidence.

### Finding counts

| Severity | Count |
|---|---:|
| Critical | 2 |
| High | 4 |
| Medium | 8 |
| Low | 2 |
| Informational | 4 |
| **Total** | **20** |

---

## 2. Risk classification

| Severity | Meaning in this project |
|---|---|
| **Critical** | Directly breaks multiplayer authority or lets an unauthenticated participant control shared game state for everyone. |
| **High** | Unauthorized data access/modification, missing authentication on a sensitive operation, or high-frequency sensitive telemetry. |
| **Medium** | Meaningful information disclosure, unsafe configuration defaults, log noise with possible sensitive content, or missing abuse controls. |
| **Low** | Minor detail leakage or hardening gap with limited impact. |
| **Informational** | Verified-correct control, tooling artefact, or known design limitation to track — not a defect to fix silently. |

---

## 3. Findings index

| ID | Severity | File(s) | Line(s) | Title |
|---|---|---|---|---|
| F-01 | **Critical** | `server/src/multiplayer/gameRoom.js`, `client/src/App.jsx`, `client/src/components/Player.jsx`, `client/src/components/CoastalPlayer.jsx`, `client/src/services/multiplayer.js` | 65–100; 652–654, 672–674; 146–153; 125–132; 95–108 | Server blindly trusts client movement and gameplay state; no rate limit |
| F-02 | **Critical** | `server/src/server.js`, `server/src/multiplayer/gameRoom.js`, `client/src/services/multiplayer.js` | 53–56; 30–48; 55–60 | Colyseus room join is unauthenticated; client chooses identity, session and spawn |
| F-03 | **High** | `server/src/routes/sessionRoutes.js`, `server/src/services/sessionService.js`, `client/src/services/api.js` | 15–17; 247–445, 235; 58–75 | Session progress/complete endpoints allow unauthenticated IDOR; `userId` exposed |
| F-04 | **High** | `server/src/multiplayer/gameRoom.js`, `server/src/disasters/disasterServer.js`, `server/src/disasters/fireEventController.js` | 82–88; 12–54, 74–80; 8–24, 74–79 | Any client can trigger/extinguish disasters globally; no cooldown or parameter validation |
| F-05 | **High** | `client/src/App.jsx`, `client/src/services/multiplayer.js`, `client/src/components/Player.jsx` | 267, 280, 285, 291; 42, 62, 66, 79, 83, 87; 135 | High-frequency console logging of player identity, position and multiplayer messages |
| F-06 | **High** | `server/src/routes/authRoutes.js`, `server/src/services/authService.js` | 12–15; 132–150 | No rate limiting or uniform failure on authentication endpoints |
| F-07 | **Medium** | `server/src/middleware/errorHandler.js`, `server/src/services/healthService.js` | 25–37; 109–113 | Full error objects/stack traces and raw driver messages written to server logs |
| F-08 | **Medium** | `client/.gitignore`, `client/.env`, Git index | 26 | `client/.env` is Git-tracked and the ignore rule is malformed (`.env/` matches a directory) |
| F-09 | **Medium** | `server/.env.example`, `server/src/config/env.js` | `JWT_SECRET` line; 36–41, 62 | Example file contains a usable-looking JWT secret; fixed development fallback signing key |
| F-10 | **Medium** | `server/src/controllers/healthController.js` | 14–33 | Public health response discloses environment, DB status/latency and diagnostic text |
| F-11 | **Medium** | `server/src/server.js` | 14–43 | Colyseus CORS accepts any localhost/private-LAN origin even in production |
| F-12 | **Medium** | `server/src/server.js`, `server/src/app.js` | 59; 32–34 | Colyseus monitor mounted after the 404 handler — currently inert, but an unauthenticated admin surface if reordered |
| F-13 | **Medium** | `server/src/disasters/fireEventController.js`, `server/src/multiplayer/gameRoom.js` | 74–79, 114–130; 86–88 | Fire events log full payloads; extinguish call omits `strength`, producing `NaN` intensity |
| F-14 | **Medium** | `client/src/site/services/authStorage.js` | 31–48 | Bearer token persisted in `localStorage` when "remember me" is selected |
| F-15 | **Low** | `server/src/services/sessionService.js`, `server/src/services/missionService.js`, `server/src/services/authService.js` | 54, 138, 155, 164, 415–419; 31; 164 | API errors echo internal IDs and validation details |
| F-16 | **Low** | `server/src/app.js` | 10–27 | No security-header middleware (CSP, frame options, referrer policy) |
| F-17 | **Informational** | `client/src/App.jsx` | 339–360 | `window.__survivexDebug` teleport hook exists but is correctly gated behind `import.meta.env.DEV` |
| F-18 | **Informational** | `client/check-*.mjs`, `client/probe-*.mjs`, `server/tests/config.test.js`, `server/prisma/seed.js` | various | Extensive console usage in test/probe tooling and seed script — intentional, not application logging |
| F-19 | **Informational** | `client/src/App.jsx` | 666–677 | Coastal scene does not render remote players; multiplayer sync is classroom-only |
| F-20 | **Informational** | `server/src/multiplayer/playerSchema.js`, `client/src/game/hazards.js` | 4–19; 12–31 | No authoritative player-health model exists; "health" is client-local hazard intensity only |

---

## 4. Detailed findings

### F-01 — Server blindly trusts client movement and gameplay state — **Critical**

**Files / lines**
- `server/src/multiplayer/gameRoom.js:65–100`
- `client/src/components/Player.jsx:146–153`
- `client/src/components/CoastalPlayer.jsx:125–132`
- `client/src/App.jsx:652–654`, `672–674`
- `client/src/services/multiplayer.js:95–108`

**Evidence**

```js
// gameRoom.js
case "move":
  player.x = message.x;
  player.y = message.y;
  player.z = message.z;
  player.rotY = message.rotY;
  player.lastUpdate = Date.now();
  break;
case "zoneEnter":      player.currentZone = message.zoneId; break;
case "takeCover":      player.isCovered = message.isCovered; break;
case "propPickUp":     player.activeProp = message.propId; break;
```

The client calls `onPositionUpdate(...)` from inside `useFrame`, and the parent calls `multiplayerClient.sendMove(...)` from that callback with no throttle. The server writes those values straight into `SessionState.players`, which is broadcast to every client.

**Why it is a problem**
- Any client can teleport, move at unlimited speed, leave world bounds, or spoof another player's apparent position by sending a crafted `move` message.
- `zoneEnter`, `takeCover` and `propPickUp` are likewise client-authored; inventory/cover state has no server authority.
- Movement messages are generated at frame rate (~60/s per player). With 10 players this is roughly 600 inbound messages/second plus a state patch per player — avoidable CPU, bandwidth and React re-render cost.
- There is no per-client message budget, so a single malicious client can flood the room.

**Recommended solution (M5)**
Treat clients as input devices: send desired direction/timestamp, not final coordinates. On the server clamp delta time, enforce maximum speed and world bounds (reuse shared constants), validate zone IDs against an allowlist, validate prop IDs against a known set, and rate-limit messages per session. Keep the client-side prediction for responsiveness but reconcile against the authoritative position.

---

### F-02 — Colyseus room join is unauthenticated — **Critical**

**Files / lines**
- `server/src/server.js:53–56`
- `server/src/multiplayer/gameRoom.js:30–48`
- `client/src/services/multiplayer.js:55–60`

**Evidence**

```js
// server.js
gameServer.define("game_room", GameRoom);

// gameRoom.js
onJoin(client, options) {
  const player = new Player();
  player.id = client.sessionId;
  player.name = options.name || `player-${client.sessionId.slice(0, 8)}`;
  player.x = options.spawnX || -1.6;
  player.z = options.spawnZ || 6.9;
  this.state.players.set(client.sessionId, player);
}
```

`joinOrCreate("game_room", { sessionId, name, spawnX, spawnZ })` sends all of those values from the browser; the server never checks a token or verifies that the caller owns `sessionId`.

**Why it is a problem**
- Anyone who learns a session ID can join the same room and observe every player's name and live position, or grief the session.
- A caller can choose any display name and spawn point, including coordinates outside the world.
- Because room reuse is keyed on a client-supplied string, unrelated sessions can be merged into one shared room.
- Reconnection creates a brand-new `sessionId` and therefore a new identity; there is no reconnection token.

**Recommended solution (M5)**
Pass the verified JWT in `joinOrCreate` options, verify it server-side with the existing `verifyAccessToken` helper, bind the room's `sessionId` to the verified user/session, and ignore client-supplied spawn/name except as validated display hints. Add a reconnect ticket if seamless reconnect is required.

---

### F-03 — Session progress/complete endpoints allow unauthenticated IDOR — **High**

**Files / lines**
- `server/src/routes/sessionRoutes.js:15–17`
- `server/src/services/sessionService.js:247–445` and `:235`
- `client/src/services/api.js:58–75`

**Evidence**

```js
router.get("/:sessionId/progress", getProgress);          // no requireAuth
router.put("/:sessionId/progress", updateProgress);       // no requireAuth
router.post("/:sessionId/complete", completeSession);     // no requireAuth
```

```js
// sessionService.js:231–238 — returned to the client
return { ...presentSession(result.session), userId: result.session.userId, ... };
```

The client stores the session ID in `sessionStorage` (`App.jsx:118–128`) and sends no `Authorization` header on progress or completion calls.

**Why it is a problem**
- Any party who obtains a session ID can read another player's visited zones and completion status, add arbitrary zones (from the validated allowlist), or mark the session complete.
- Returning `userId` in a mostly-public response exposes an internal account identifier that can be correlated with other data.
- `storedSessionMatchesIdentity()` in the client compares a locally stored `ownerId`; that is a UX guard, not an authorization control, and is trivially editable.

**Recommended solution (M3)**
Apply `optionalAuth` (or `requireAuth` for accounts) to all three routes. On the server compare `req.user?.id` with the session owner; permit the legacy guest path only for sessions whose owner is a guest user, and never allow an authenticated token to act on a different user's session. Remove `userId` from the public response and expose only the fields the client actually needs. Preserve guest play as required by the project rules.

---

### F-04 — Any client can trigger and extinguish disasters globally — **High**

**Files / lines**
- `server/src/multiplayer/gameRoom.js:82–88`
- `server/src/disasters/disasterServer.js:12–54`, `74–80`, `88–95`
- `server/src/disasters/fireEventController.js:8–24`, `74–79`

**Evidence**

```js
case "disasterTrigger": disasterServer.triggerFromClient(message.disasterType); break;
case "extinguishFire":  disasterServer.extinguishFire(message.fireId); break;
```

```js
triggerDisaster(type, params = {}) {
  ...
  duration: params.duration || 30000,
  ...params                       // caller-controlled spread of arbitrary fields
}
this.room.broadcast("disasterStart", { type, startTime, duration });
```

`disasterServer` and `fireEventController` are module singletons with one `room` reference; `GameRoom.onCreate` calls `disasterServer.setRoom(this)`.

**Why it is a problem**
- No authorization, cooldown, or per-room state: one client can start/end earthquakes and fires for every player in whatever room is currently registered.
- `...params` lets a caller override internal fields such as `startTime`/`duration`.
- The auto-end `setTimeout` is never assigned to `this.disasterTimer`, so `clear()` cannot cancel it (`disasterServer.js:50–52`, `88–90`); timers can fire after room disposal.
- No current client code sends `disasterTrigger` (the `E` key only changes local `disasterState` in `App.jsx:238–246`), but the server message handler is live and reachable by any Colyseus client.

**Recommended solution (M5)**
Move disaster scheduling into `GameRoom` instance state (no singleton), allowlist disaster types, clamp duration, add a cooldown, require a verified room member and optionally a host role, and store/cancel timer handles on dispose.

---

### F-05 — High-frequency console logging of player identity and state — **High**

**Files / lines**
- `client/src/App.jsx:267`, `280`, `285`, `291`
- `client/src/services/multiplayer.js:42`, `46`, `62`, `66`, `79`, `83`, `87`
- `client/src/components/Player.jsx:135`

**Evidence**

```js
// App.jsx — inside onStateChange callback
console.log("[Multiplayer] State update - myId:", myId, "players count:", state.players.size);
for (const [id, player] of state.players) {
  console.log(`[Multiplayer] Remote player: ${player.name || id}, pos: ${player.x.toFixed(2)}, ${player.z.toFixed(2)}`);
}
```

`onStateChange` fires once per Colyseus state patch, not once per user action. `Player.jsx:135` logs `Picked up: ...` from inside `useFrame` and repeats while `F` is held near a prop.

**Why it is a problem**
- Player session IDs, display names and live coordinates are exposed to anyone with devtools access, and are captured by screen sharing, error-reporting tools and session-replay scripts.
- The log volume scales with player count: 1 + N lines per patch, with no sampling or throttle.
- `console.error("[Multiplayer] Join failed", e)` logs a full exception object that can contain endpoint and connection details.
- Console work and string allocations occur in a patch/frame-adjacent path.

**Recommended solution (M2)**
Introduce a single debug utility gated by `import.meta.env.DEV`, remove per-patch and per-frame logs, provide an opt-in throttled movement tracer for local development, and redact tokens/passwords/IDs by key name. Keep genuine production `error`/`warn` calls through an explicit safe channel.

**Verified absent:** no `console.*` statement logs a password, password hash, JWT or `Authorization` header anywhere in `client/src` or `server/src`.

---

### F-06 — No rate limiting or uniform failure on authentication endpoints — **High**

**Files / lines:** `server/src/routes/authRoutes.js:12–15`, `server/src/services/authService.js:132–150`, `46–56`

**Evidence**
`POST /auth/login` and `POST /auth/register` are mounted without any limiter. Login returns `INVALID_CREDENTIALS` for both unknown email and wrong password (good), while registration returns distinct `EMAIL_TAKEN` / `USERNAME_TAKEN` responses.

**Why it is a problem**
- Unlimited login attempts allow credential stuffing/brute force against a remote database.
- Unlimited registration attempts can be used to enumerate registered emails/usernames and to create large numbers of guest records.
- bcrypt work factor 12 makes each attempt moderately expensive, so an attacker can also consume server CPU.

**Recommended solution (M3 + future work)**
Standardize 401/409 responses so enumeration is not trivially distinguishable, add input validation and body-shape checks at the route layer, and add IP/account-scoped rate limiting. A limiter dependency was not introduced during this audit; decide on a minimal implementation in M3 or record it as a future recommendation.

---

### F-07 — Full error objects and raw driver messages written to server logs — **Medium**

**Files / lines:** `server/src/middleware/errorHandler.js:25–37`, `server/src/services/healthService.js:109–113`

**Evidence**

```js
if (!isOperational && statusCode >= 500) {
  console.error("[error]", error);     // full Error object
  ...
}
if (!config.isProduction && error.stack) console.error("[error]", error.stack);

// healthService.js
console.error("[health] database check failed:", error.message);
```

**Why it is a problem**
- A health endpoint is polled repeatedly, so a database outage produces one raw driver message per poll. Driver messages can include host/port details.
- Unexpected 500s dump stack traces and error properties to stdout; those logs are commonly retained by hosting providers and may include request-derived values.

**Recommended solution (M2/M3)**
Route server logs through the same centralized logger, redact known secret-bearing keys, keep one-line operational summaries, and throttle repeated health-check failures. Continue returning the generic `"An unexpected error occurred."` body in production.

---

### F-08 — Tracked `client/.env` and malformed ignore rule — **Medium**

**Evidence**
- `git ls-files` lists `client/.env`.
- `client/.gitignore:26` is `.env/` — a trailing slash, so it ignores a **directory** named `.env`, not the file.
- `server/.gitignore:5` is `.env` and `git ls-files` confirms `server/.env` is **not** tracked.
- Key-name-only inspection of `client/.env` shows `VITE_API_BASE_URL` (a build-time public value). No secret value was read or printed.

**Why it is a problem**
The current file is not secret, but the broken ignore rule makes it easy to commit a future private value. `VITE_*` variables are embedded into the browser bundle by Vite, so any secret placed there would be public immediately.

**Recommended solution (M4)**
Change the rule to `.env` and `.env.*` (with `!.env.example`), untrack `client/.env`, keep only examples in Git, and verify with `git check-ignore`.

---

### F-09 — Usable-looking example JWT secret and fixed development fallback — **Medium**

**Evidence (no values printed)**
- `server/.env.example` contains a `JWT_SECRET` value that is non-empty, 33 characters and not an obvious `your-...`/`change-me` placeholder. Its literal value is deliberately not reproduced here.
- `server/src/config/env.js:62` uses `jwtSecret || "survivex-development-only-secret"`.
- `server/src/config/env.js:36–41` correctly refuses to boot in production without `JWT_SECRET`.

**Why it is a problem**
Copying the example file to a real deployment would produce a known signing key, allowing token forgery. The fixed fallback is acceptable for local development/tests but must never be reachable in production.

**Recommended solution (M4)**
Replace the example value with an unmistakable placeholder (for example `REPLACE_WITH_RANDOM_32_BYTE_VALUE`), document `openssl rand -hex 32`, and verify that the production guard remains in place. **Do not rotate any deployed secret as part of this audit.**

---

### F-10 — Public health response discloses environment and database details — **Medium**

**File / lines:** `server/src/controllers/healthController.js:14–33`

**Evidence**
Response includes `environment`, `uptimeSeconds`, `database.status` and `database.latencyMs`; error responses include `database.message` and the full data object as `details`.

**Why it is a problem**
Unauthenticated callers can fingerprint the deployment, measure backend latency and read diagnostic text. This is useful reconnaissance even though it contains no credentials.

**Recommended solution (M3)**
Keep a minimal public liveness response (`status`, maybe `database.status`), move detailed diagnostics to an authenticated/admin endpoint or server log, and never expose latency/messages publicly in production.

---

### F-11 — Colyseus CORS accepts local origins in every environment — **Medium**

**File / lines:** `server/src/server.js:14–43`

**Evidence**
`getCorsHeaders` accepts any origin matching localhost, `127.0.0.1`, RFC1918 LAN addresses with no `NODE_ENV` check. Disallowed origins receive `Access-Control-Allow-Origin: null`.

**Why it is a problem**
The production allowlist can be bypassed by any request that presents a local-network `Origin` header. `Access-Control-Allow-Origin: null` is not a meaningful authorization control and can be misinterpreted. The Express CORS middleware in `app.js:18–23` uses the correct configured list; only the Colyseus path is loose.

**Recommended solution (M4)**
Apply the same `config.corsOrigins` allowlist to Colyseus in production, keep the LAN convenience only when `!config.isProduction`, and omit CORS headers entirely for disallowed origins.

---

### F-12 — Unauthenticated Colyseus monitor registered after the 404 handler — **Medium**

**Files / lines:** `server/src/server.js:59`, `server/src/app.js:32–34`

**Evidence**
`createApp()` registers `notFoundHandler` and `errorHandler` before `server.js` calls `app.use("/colyseus", monitor())`. Express matches middleware in order, so `/colyseus/*` currently reaches the 404 handler first.

**Why it is a problem**
The monitor is effectively unreachable today (this should be **verified** in M6), but it is an unauthenticated admin surface that would expose room and client data if the middleware order changed. Keeping dead privileged middleware is unnecessary risk.

**Recommended solution (M3/M4)**
Remove the middleware, or mount it only when `!config.isProduction` and behind authentication, before `notFoundHandler`. Verify with an HTTP request that `/colyseus` returns 404 or 401 in production.

---

### F-13 — Fire event logging and broken extinguish argument — **Medium**

**Files / lines:** `server/src/disasters/fireEventController.js:74–79`, `114–130`; `server/src/multiplayer/gameRoom.js:86–88`

**Evidence**

```js
console.log(`[FireEvent] Broadcasting to room ${roomId}:`, event); // includes positions
...
extinguishFire(fireId, strength) { fire.intensity -= strength * 0.3; ... }
```

`gameRoom.js` calls `disasterServer.extinguishFire(message.fireId)` with no strength.

**Why it is a problem**
- Every fire start/spread/out event logs its full payload, including coordinates.
- With `strength === undefined`, `fire.intensity` becomes `NaN`, so the `<= 0` check never succeeds and the server-side extinguish path cannot complete. This is a functional defect found during the audit; it is reported rather than fixed in M1.

**Recommended solution (M2/M5)**
Remove or debug-gate the payload log, and define a server-owned extinguish strength (with client input limited to a validated interaction request).

---

### F-14 — Bearer token persisted in localStorage — **Medium**

**File / lines:** `client/src/site/services/authStorage.js:31–48`

**Evidence**
`writeSession()` writes `{ token, player, remember }` to `localStorage` when `remember` is true, otherwise `sessionStorage`.

**Why it is a problem**
Any XSS in the React tree or a third-party script can read the token from persistent storage. Tokens live for 7 days by default (`config.jwtExpiresIn`). No token value was observed in logs.

**Recommended solution (future)**
Prefer `HttpOnly`, `Secure`, `SameSite` cookies for sessions. If that is out of scope for these milestones, at least document the residual risk and keep `remember me` opt-in.

---

### F-15 — API errors echo internal IDs and validation details — **Low**

**Files / lines:** `sessionService.js:54`, `138`, `155`, `164`, `415–419`; `missionService.js:31`; `authService.js:164`

**Evidence**
Messages such as `Session not found: ${sessionId}`, `User not found: ${providedUserId}`, `Mission not found: ${idOrCode}` and `details.remainingZones` are returned to callers.

**Why it is a problem**
Confirms existence of identifiers and reveals the zone checklist. Impact is limited because IDs are `cuid` values, not sequential.

**Recommended solution (M3)**
Use stable generic messages (`"Session not found."`) with a machine-readable code; keep exact identifiers in server logs only when needed.

---

### F-16 — No security-header middleware — **Low**

**File / lines:** `server/src/app.js:10–27`

**Evidence**
Only `x-powered-by` is disabled. No CSP, `X-Frame-Options`, `Referrer-Policy` or `X-Content-Type-Options` headers are set by the app (the static host may add some for the frontend).

**Why it is a problem**
Missing defense-in-depth against clickjacking, MIME sniffing and some XSS payloads. Lower priority because the game is a Vite SPA served separately.

**Recommended solution (future)**
Add a small, explicit header middleware or a well-vetted dependency if the team approves adding one; do not introduce a large new dependency just for headers.

---

### F-17 — Development-only teleport hook — **Informational**

**File / lines:** `client/src/App.jsx:339–360`

`window.__survivexDebug.setPlayerPosition()` is exposed only when `import.meta.env?.DEV` is true and is cleaned up on unmount. This is correct. **Verify in M6** that the production bundle contains no such hook. Do not remove it — the probe scripts depend on related debug hooks.

---

### F-18 — Console usage in tooling is intentional — **Informational**

`client/check-browser.mjs`, `check-collision.mjs`, `check-mission2.mjs`, `check-phase2.mjs`, `probe-frames.mjs`, `probe-player.mjs`, `probe-raf.mjs`, `probe-trace.mjs`, `server/prisma/seed.js` and `server/tests/config.test.js` use `console.*` for test output. These are developer tools, not application runtime paths. They were excluded from the M2 console-cleanup scope.

**Inventory (application source only)**

| Path | `console.log` | `console.warn` | `console.error` |
|---|---:|---:|---:|
| `client/src` | 10 | 1 | 1 |
| `server/src` | 14 | 3 | 6 |

---

### F-19 — Coastal scene has no remote player rendering — **Informational**

**File / lines:** `client/src/App.jsx:666–677`

The classroom branch maps `remotePlayers` to `<RemotePlayer>`; the coastal branch does not. Multiplayer state is still received and stored, but other players are invisible in Coastal District. Recorded as an existing feature gap — **do not silently change gameplay behavior** during the security milestones.

---

### F-20 — No authoritative player-health model — **Informational**

**Files / lines:** `server/src/multiplayer/playerSchema.js:4–19`, `client/src/game/hazards.js:12–31`

`Player` schema contains position, zone, cover and prop fields but no health/hp field. "Health-like" state (fire intensity, smoke coverage) is computed client-side; cover is a client-sent boolean (F-01).

**Why it matters for M5:** "prevent clients from modifying health" is currently satisfied by absence, not by enforcement. If health is introduced later, it must be server-owned. Do not invent a new health system during these milestones.

---

## 5. Controls verified as already correct (do not rewrite)

| Control | Evidence |
|---|---|
| Password hashes never returned | `authService.js:65–74` `presentPlayer()` selects only id/username/email/timestamps; `playerService.js:38–48` uses an explicit `select`; tests `authApi.test.js:95–110, 149` and `playerApi.test.js:116–132` assert this. |
| JWT verification is strict | `config/auth.js:23–42` sets issuer/audience/jti/expiry; `middleware/auth.js:15–61` checks signature, jti revocation and current database user. |
| Production secret guard | `config/env.js:36–41` throws when `NODE_ENV=production` and `JWT_SECRET` is absent. |
| Protected routes are protected | `/auth/logout`, `/auth/me` (`authRoutes.js:14–15`) and `/player/summary` (`playerRoutes.js:9`) use `requireAuth`. |
| Verified identity wins over client `userId` | `sessionService.js:95–114` rejects a body `userId` without a token and overrides it when a token is present. |
| Zone progress is server-computed | `sessionService.js:247–328` validates `zoneId` against `ZONE_IDS`, stores a deduplicated set and recomputes percentage; completion requires all zones (`409` otherwise). |
| Parameterized database access | Prisma queries and `$queryRaw` tagged templates with bound parameters in `sessionService.js`; no string-interpolated SQL found. |
| Standardized error envelope | `middleware/errorHandler.js` and `notFound.js`; non-operational 500s return a generic message. |
| Technology header disabled | `app.js:13`. |
| Server secrets not tracked | `git ls-files` shows no `server/.env` in any commit; only `.env.example` files and `client/.env`. |
| No private `VITE_` variables | `client/vite.config.js:9` loads only the `VITE_` prefix; client code reads only `VITE_API_BASE_URL` / `VITE_WS_URL`. |
| No credential logging | No password, hash, JWT or `Authorization` value is written to any application log statement. |

---

## 6. Prioritized remediation roadmap

| Priority | Finding(s) | Milestone | Action |
|---|---|---|---|
| P0 | F-01, F-02, F-04 | M5 | Server authority: validate movement, identity, room membership and disaster requests; per-room state; rate limits. |
| P0 | F-03 | M3 | Authorize session read/update/complete; remove `userId` from public response; preserve guest flow. |
| P1 | F-05, F-07, F-13 | M2 | Centralized, environment-gated logger; remove per-patch/per-frame logs; redact secrets; throttle repeats. |
| P1 | F-08, F-09, F-11 | M4 | Fix `.gitignore`, untrack `client/.env`, replace example secret placeholder, unify CORS allowlist. |
| P2 | F-06, F-10, F-12, F-15 | M3 | Validation, generic errors, health minimization, remove/gate monitor, decide on rate limiting. |
| P3 | F-14, F-16 | Future | Cookie-based sessions and security headers — document, do not silently redesign auth. |
| Track only | F-17–F-20 | M6/M7 | Verify DEV gating and bundle contents; document feature gaps and absent health model. |

**Containment guidance:** F-01/F-02/F-04 are live game-integrity issues. Until M5 is implemented and tested, keep multiplayer exposure limited to trusted test environments; do not announce or open the game room to untrusted players. No production configuration was changed during this audit.

---

## 7. Testing limitations (M1)

- No source code was changed; no fix was validated.
- No live HTTP requests, browser session, Colyseus client or database queries were executed.
- No performance numbers were measured — all statements about message/log frequency are derived from code paths, not observation.
- No credential values were read or reproduced. Secret files were inspected only for variable names, presence/absence of values and Git tracking status.
- Deployment provider dashboards (Vercel/Render/Neon) were not accessible; environment configuration there is documented from `DEPLOYMENT.md` only.
- These limitations are addressed in M6 where the environment permits.

---

## 8. Next step

Await approval to begin **Milestone 2 — Console Logging Protection**, which will address F-05, F-07 and F-13 without changing game behavior.
