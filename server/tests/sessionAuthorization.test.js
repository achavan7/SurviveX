// Milestone 3 tests: session progress/complete authorization and response
// hardening. Uses the real Express app and PostgreSQL, like the existing API
// tests, and cleans up every row it creates.

import test from "node:test";
import assert from "node:assert/strict";

import { createApp } from "../src/app.js";
import {
  disconnectDatabase,
  getPrisma,
  isDatabaseConfigured,
} from "../src/config/database.js";

const PREFIX = `sa${Date.now().toString(36)}`;
const PASSWORD = "Sup3rSecret!";
const MISSION_CODE = "001";

let server;
let baseUrl;

function username(suffix) {
  return `${PREFIX}_${suffix}`;
}

function email(suffix) {
  return `${PREFIX}_${suffix}@example.test`;
}

async function api(method, path, body, access = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (access.token) headers.Authorization = `Bearer ${access.token}`;
  if (access.sessionToken) headers["X-Session-Token"] = access.sessionToken;
  if (access.legacyOwnerId) headers["X-Legacy-Owner-Id"] = access.legacyOwnerId;
  if (access.tamperedToken) headers["X-Session-Token"] = access.tamperedToken;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
    headers: response.headers,
  };
}

async function createGuestSession(suffix) {
  const result = await api("POST", "/sessions", {
    username: username(suffix),
    missionCode: MISSION_CODE,
  });
  assert.equal(result.status, 201);
  return result.body.data;
}

async function createAccount(suffix) {
  const registered = await api("POST", "/auth/register", {
    username: username(suffix),
    email: email(suffix),
    password: PASSWORD,
    confirmPassword: PASSWORD,
  });
  assert.equal(registered.status, 201);

  const loggedIn = await api("POST", "/auth/login", {
    email: email(suffix),
    password: PASSWORD,
  });
  assert.equal(loggedIn.status, 200);
  return {
    player: registered.body.data,
    token: loggedIn.body.data.token,
  };
}

async function createAccountSession(account) {
  const result = await api(
    "POST",
    "/sessions",
    { missionCode: MISSION_CODE },
    { token: account.token }
  );
  assert.equal(result.status, 201);
  return result.body.data;
}

test.before(async () => {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not set; these tests need a real database.");
  }
  const app = createApp();
  server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  if (isDatabaseConfigured()) {
    await getPrisma().user.deleteMany({ where: { username: { startsWith: PREFIX } } });
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
});

test("session ID alone is not enough to read or change progress", async () => {
  const session = await createGuestSession("idor");
  const path = `/sessions/${session.sessionId}/progress`;

  for (const result of [
    await api("GET", path),
    await api("PUT", path, { zoneId: "windows" }),
    await api("POST", `/sessions/${session.sessionId}/complete`),
  ]) {
    assert.equal(result.status, 403);
    assert.equal(result.body.error.code, "SESSION_FORBIDDEN");
  }
});

test("a valid capability token authorizes a guest session", async () => {
  const session = await createGuestSession("capability");
  assert.ok(session.sessionToken);
  assert.equal(session.userId, undefined);

  const read = await api(
    "GET",
    `/sessions/${session.sessionId}/progress`,
    undefined,
    { sessionToken: session.sessionToken }
  );
  assert.equal(read.status, 200);
  assert.equal(read.body.data.sessionId, session.sessionId);
  assert.ok(read.body.data.sessionToken, "responses must issue a fresh token");

  const update = await api(
    "PUT",
    `/sessions/${session.sessionId}/progress`,
    { zoneId: "windows" },
    { sessionToken: session.sessionToken }
  );
  assert.equal(update.status, 200);
  assert.equal(update.body.data.progress, 20);
});

test("tampered and cross-session capability tokens are rejected", async () => {
  const first = await createGuestSession("tokenfirst");
  const second = await createGuestSession("tokensecond");

  const tampered = await api(
    "GET",
    `/sessions/${first.sessionId}/progress`,
    undefined,
    { tamperedToken: `${first.sessionToken.slice(0, -2)}xx` }
  );
  assert.equal(tampered.status, 403);
  assert.equal(tampered.body.error.code, "SESSION_FORBIDDEN");

  const crossSession = await api(
    "GET",
    `/sessions/${first.sessionId}/progress`,
    undefined,
    { sessionToken: second.sessionToken }
  );
  assert.equal(crossSession.status, 403);
  assert.equal(crossSession.body.error.code, "SESSION_FORBIDDEN");
});

test("the verified owner can use a login token; another account cannot", async () => {
  const owner = await createAccount("owner");
  const attacker = await createAccount("attacker");
  const session = await createAccountSession(owner);

  const allowed = await api(
    "GET",
    `/sessions/${session.sessionId}/progress`,
    undefined,
    { token: owner.token }
  );
  assert.equal(allowed.status, 200);

  const denied = await api(
    "GET",
    `/sessions/${session.sessionId}/progress`,
    undefined,
    { token: attacker.token }
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, "SESSION_FORBIDDEN");
});

test("legacy guest owner IDs work only for guest sessions", async () => {
  const guest = await createGuestSession("legacy");
  const stored = await getPrisma().gameSession.findUnique({
    where: { id: guest.sessionId },
    select: { userId: true },
  });

  const migrated = await api(
    "GET",
    `/sessions/${guest.sessionId}/progress`,
    undefined,
    { legacyOwnerId: stored.userId }
  );
  assert.equal(migrated.status, 200);
  assert.ok(migrated.body.data.sessionToken, "legacy access must issue a token");

  const account = await createAccount("legacyaccount");
  const accountSession = await createAccountSession(account);
  const denied = await api(
    "GET",
    `/sessions/${accountSession.sessionId}/progress`,
    undefined,
    { legacyOwnerId: account.player.id }
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, "SESSION_FORBIDDEN");
});

test("public responses hide internal ids, details and diagnostics", async () => {
  const health = await api("GET", "/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.data.status, "ok");
  assert.equal(health.body.data.service, "survivex-api");
  assert.ok(!("environment" in health.body.data));
  assert.ok(!("uptimeSeconds" in health.body.data));
  assert.ok(!("database" in health.body.data));

  const missing = await api("GET", "/sessions/not-a-real-session/progress");
  assert.equal(missing.status, 404);
  assert.ok(!JSON.stringify(missing.body).includes("not-a-real-session"));

  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-frame-options"), "DENY");
  assert.equal(health.headers.get("referrer-policy"), "no-referrer");
});
