// Password hashing and token signing primitives.
//
// bcrypt and jsonwebtoken are explicit dependencies (see package.json). Tokens
// carry a `jti` so logout can revoke one without invalidating every device.

import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "./env.js";

const ISSUER = "survivex";
const AUDIENCE = "survivex-web";

// Session access tokens are separate from login tokens. They are issued for a
// single game session and let guests continue without an account while keeping
// the raw session ID insufficient for reading or changing progress.
const SESSION_ISSUER = "survivex-session";
const SESSION_AUDIENCE = "survivex-web";
const SESSION_TOKEN_EXPIRES_IN = "90d";

export function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, config.bcryptRounds);
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (!passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAccessToken(player) {
  return jwt.sign(
    { sub: player.id, username: player.username },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
      issuer: ISSUER,
      audience: AUDIENCE,
      jwtid: randomUUID(),
    }
  );
}

/** Returns the verified payload, or throws if the token is invalid/expired. */
export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

/**
 * Capability token for one game session. It contains only the session id —
 * never a user id, email or password hash — and is bound to a different issuer
 * so a login token cannot be used as a session token or vice versa.
 */
export function signSessionToken(sessionId) {
  return jwt.sign({ sid: sessionId }, config.jwtSecret, {
    expiresIn: SESSION_TOKEN_EXPIRES_IN,
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE,
    jwtid: randomUUID(),
  });
}

/** Verifies a session capability token. Throws on invalid/expired tokens. */
export function verifySessionToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE,
  });
}
