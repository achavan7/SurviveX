// Centralized browser logging for SurviveX.
//
// Rules enforced here:
//   - detailed debug output exists only in development builds
//   - genuine warnings and errors are always preserved
//   - credential/PII keys and token-like strings are redacted before logging
//   - hot-path helpers return before allocating objects or strings
//
// Nothing in this module changes gameplay state.

const DEV = Boolean(import.meta.env?.DEV);

export const DEV_MODE = DEV;

const REDACTED = "[redacted]";

// Keys whose values must never reach a console (credentials, account identity).
const SENSITIVE_KEY =
  /^(password|passwd|passwordhash|hash|token|accesstoken|refreshtoken|authorization|auth|secret|clientsecret|apikey|api_key|cookie|setcookie|email|userid|playerid|sessionid|jti|jwt|privatekey|credential)/i;

// Value shapes that are secret regardless of the key they appear under.
const SECRET_VALUE =
  /(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|[a-z][a-z0-9+.-]*:\/\/[^\s/@]+:[^\s/@]+@|bearer\s+[a-z0-9._-]+)/i;

const MAX_DEPTH = 4;

function redactString(value) {
  return SECRET_VALUE.test(value) ? REDACTED : value;
}

/** Exported for the M6 bundle/log tests; not used on hot paths. */
export function redactForLog(value, seen = new WeakSet(), depth = 0) {
  if (typeof value === "string") return redactString(value);
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value) || depth >= MAX_DEPTH) return REDACTED;

  seen.add(value);

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message),
      ...(DEV ? { stack: redactString(value.stack ?? "") } : {}),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactForLog(item, seen, depth + 1));
  }

  const safe = {};
  for (const [key, item] of Object.entries(value)) {
    safe[key] = SENSITIVE_KEY.test(key)
      ? REDACTED
      : redactForLog(item, seen, depth + 1);
  }
  return safe;
}

function format(message, data) {
  const safeMessage = redactString(String(message));
  return data === undefined
    ? [safeMessage]
    : [safeMessage, redactForLog(data, new WeakSet(), 0)];
}

/** Development-only diagnostic. No-op (and no allocation of log text) in prod. */
export function debug(namespace, message, data) {
  if (!DEV) return;
  console.debug(`[survivex:${namespace}]`, ...format(message, data));
}

/**
 * Development-only diagnostic that emits at most once per `intervalMs` per key.
 * Callers on hot paths should guard with `if (DEV_MODE)` so the data object is
 * not allocated in production.
 */
const lastDebugAt = new Map();

export function debugThrottled(namespace, key, intervalMs, message, data) {
  if (!DEV) return;

  const mapKey = `${namespace}:${key}`;
  const now = Date.now();
  const last = lastDebugAt.get(mapKey);
  if (last !== undefined && now - last < intervalMs) return;
  lastDebugAt.set(mapKey, now);

  console.debug(`[survivex:${namespace}]`, ...format(message, data));
}

// Movement is the one hot-path debug that is deliberately allowed to show
// coordinates, but only at 1 Hz in development and with no intermediate object.
const MOVEMENT_INTERVAL_MS = 1000;
let lastMovementAt = 0;

export function debugMovement(x, y, z, rotY) {
  if (!DEV) return;

  const now = Date.now();
  if (now - lastMovementAt < MOVEMENT_INTERVAL_MS) return;
  lastMovementAt = now;

  const round = (value) => Math.round(value * 100) / 100;
  console.debug("[survivex:movement]", {
    x: round(x),
    y: round(y),
    z: round(z),
    rotY: round(rotY),
  });
}

/** Genuine warnings are preserved in every environment, with redaction. */
export function logWarn(namespace, message, data) {
  console.warn(`[survivex:${namespace}]`, ...format(message, data));
}

/** Genuine errors are preserved in every environment, with redaction. */
export function logError(namespace, message, error) {
  const safeMessage = redactString(String(message));
  if (error instanceof Error) {
    console.error(
      `[survivex:${namespace}]`,
      safeMessage,
      redactForLog(error, new WeakSet(), 0)
    );
    return;
  }
  if (error !== undefined) {
    console.error(`[survivex:${namespace}]`, safeMessage, redactForLog(error, new WeakSet(), 0));
    return;
  }
  console.error(`[survivex:${namespace}]`, safeMessage);
}
