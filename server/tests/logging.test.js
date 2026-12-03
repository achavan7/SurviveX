// Milestone 2 tests: logging must stay useful without leaking credentials,
// tokens or private identifiers, and detailed debug output must stay dev-only.
//
// The client has no test runner of its own, so its pure logging helpers are
// imported here with Node's built-in test runner. In Node, `import.meta.env`
// is undefined, which is equivalent to a production build for the DEV guard.

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { redactForLog, warnThrottled } from "../src/utils/logger.js";
import {
  redactForLog as redactClientForLog,
  debug as clientDebug,
} from "../../client/src/services/debugLog.js";

const serverDir = fileURLToPath(new URL("..", import.meta.url));

// Obvious dummy value used only to exercise the JWT-shaped redaction rule.
const JWT_LIKE =
  "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0LXVzZXIifQ.signaturevalue";

test("server logger redacts credentials, tokens and private identifiers", () => {
  const safe = redactForLog({
    password: "unit-test-password",
    passwordHash: "unit-test-hash",
    authorization: `Bearer ${JWT_LIKE}`,
    apiKey: "unit-test-key",
    userId: "user-123",
    sessionId: "session-123",
    email: "test@example.test",
    databaseUrl: "postgres://user:pass@db.example.test:5432/app",
    jwt: JWT_LIKE,
    nested: {
      safeField: "visible-value",
      secret: "unit-test-secret",
    },
  });

  for (const key of [
    "password",
    "passwordHash",
    "authorization",
    "apiKey",
    "userId",
    "sessionId",
    "email",
    "databaseUrl",
    "jwt",
  ]) {
    assert.equal(safe[key], "[redacted]", `${key} must be redacted`);
  }

  assert.equal(safe.nested.secret, "[redacted]");
  assert.equal(safe.nested.safeField, "visible-value");
});

test("client logger redacts the same sensitive shapes", () => {
  const safe = redactClientForLog({
    password: "unit-test-password",
    token: JWT_LIKE,
    userId: "user-123",
    playerId: "player-123",
    email: "test@example.test",
    safeField: "visible-value",
    nested: { accessToken: JWT_LIKE },
  });

  assert.equal(safe.password, "[redacted]");
  assert.equal(safe.token, "[redacted]");
  assert.equal(safe.userId, "[redacted]");
  assert.equal(safe.playerId, "[redacted]");
  assert.equal(safe.email, "[redacted]");
  assert.equal(safe.nested.accessToken, "[redacted]");
  assert.equal(safe.safeField, "visible-value");
});

test("client debug diagnostics are inert outside a development build", () => {
  const original = console.debug;
  const emitted = [];
  console.debug = (...args) => emitted.push(args);

  try {
    clientDebug("test", "debug-should-not-emit", { public: 1 });
  } finally {
    console.debug = original;
  }

  assert.equal(emitted.length, 0);
});

test("repeated warnings are throttled but never permanently suppressed", () => {
  const originalNow = Date.now;
  const originalWarn = console.warn;
  const emitted = [];
  let now = 1_700_000_000_000;

  Date.now = () => now;
  console.warn = (...args) => emitted.push(args);

  try {
    warnThrottled("test", "m2-throttle-key", 10_000, "first", { n: 1 });
    warnThrottled("test", "m2-throttle-key", 10_000, "second", { n: 2 });
    assert.equal(emitted.length, 1);
    assert.match(String(emitted[0][0]), /m2-throttle-key|first|survivex:test/);

    now += 10_001;
    warnThrottled("test", "m2-throttle-key", 10_000, "third", { n: 3 });
    assert.equal(emitted.length, 2);
  } finally {
    Date.now = originalNow;
    console.warn = originalWarn;
  }
});

test("production server debug is suppressed while errors remain visible and redacted", () => {
  const script = `
    const debugCalls = [];
    const errorCalls = [];
    console.debug = (...args) => debugCalls.push(args);
    console.error = (...args) => errorCalls.push(args);

    const { debug, error } = await import('./src/utils/logger.js');
    debug('test', 'debug-should-not-emit');
    error('test', 'real failure', new Error('token=${JWT_LIKE}'));

    console.log(JSON.stringify({ debugCalls, errorCalls }));
  `;

  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", script],
    {
      cwd: serverDir,
      env: {
        ...process.env,
        NODE_ENV: "production",
        JWT_SECRET: "unit-test-only-not-a-real-secret",
      },
      encoding: "utf8",
    }
  );

  assert.equal(result.status, 0, result.stderr);

  const output = JSON.parse(result.stdout.trim());
  assert.equal(output.debugCalls.length, 0);
  assert.equal(output.errorCalls.length, 1);
  assert.ok(!result.stdout.includes(JWT_LIKE));
});
