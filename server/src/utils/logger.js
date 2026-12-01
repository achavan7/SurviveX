// Centralized server logging for SurviveX.
//
//   - `debug` / `debugThrottled` are development-only diagnostics
//   - `info` keeps the operational startup/shutdown messages
//   - `warn` / `warnThrottled` / `error` are always emitted (redacted), so real
//     production failures are never suppressed
//
// Connection strings, tokens and password hashes are redacted by key name or
// by value shape before anything is written to stdout/stderr.

import { config } from "../config/env.js";

const DEV = !config.isProduction;

const REDACTED = "[redacted]";

const SENSITIVE_KEY =
  /^(password|passwd|passwordhash|hash|token|accesstoken|refreshtoken|authorization|auth|secret|clientsecret|apikey|api_key|cookie|setcookie|email|userid|playerid|sessionid|jti|jwt|privatekey|credential|connectionstring|databaseurl)/i;

const SECRET_VALUE =
  /(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|[a-z][a-z0-9+.-]*:\/\/[^\s/@]+:[^\s/@]+@|bearer\s+[a-z0-9._-]+)/i;

const MAX_DEPTH = 4;

function redactString(value) {
  return SECRET_VALUE.test(value) ? REDACTED : value;
}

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

export function info(namespace, message, data) {
  console.log(`[survivex:${namespace}]`, ...format(message, data));
}

export function debug(namespace, message, data) {
  if (!DEV) return;
  console.debug(`[survivex:${namespace}]`, ...format(message, data));
}

const lastDebugAt = new Map();
const lastWarnAt = new Map();

function throttled(store, namespace, key, intervalMs, emit) {
  const mapKey = `${namespace}:${key}`;
  const now = Date.now();
  const last = store.get(mapKey);
  if (last !== undefined && now - last < intervalMs) return;
  store.set(mapKey, now);
  emit();
}

export function debugThrottled(namespace, key, intervalMs, message, data) {
  if (!DEV) return;
  throttled(lastDebugAt, namespace, key, intervalMs, () => {
    console.debug(`[survivex:${namespace}]`, ...format(message, data));
  });
}

export function warnThrottled(namespace, key, intervalMs, message, data) {
  throttled(lastWarnAt, namespace, key, intervalMs, () => {
    console.warn(`[survivex:${namespace}]`, ...format(message, data));
  });
}

export function warn(namespace, message, data) {
  console.warn(`[survivex:${namespace}]`, ...format(message, data));
}

export function error(namespace, message, errorValue) {
  console.error(`[survivex:${namespace}]`, ...format(message, errorValue));
}
