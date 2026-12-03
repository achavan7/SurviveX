// Authorization for session progress/completion routes.
//
// Possession of a session ID alone is not enough. Access is granted when one of
// these is true:
//   1. a verified login token belongs to the session owner (optionalAuth ran
//      before this middleware and attached `req.user`);
//   2. a valid session capability token matches the requested session ID;
//   3. a legacy guest session supplies its stored owner ID. This exists only
//      so saved guest sessions from before the capability-token upgrade keep
//      working. The session owner must be a guest (no passwordHash), and the
//      response includes a fresh capability token so the client can migrate.
//
// All decisions are made from database state, never from a client-supplied
// "isOwner" flag.

import { AppError } from "../errors/AppError.js";
import { getPrisma, isDatabaseConfigured } from "../config/database.js";
import { verifySessionToken } from "../config/auth.js";

const MAX_ID_LENGTH = 128;

function fail(statusCode, code, message) {
  throw new AppError(message, { statusCode, code });
}

function cleanId(value) {
  return typeof value === "string" ? value.trim() : "";
}

export async function requireSessionAccess(req, _res, next) {
  try {
    const sessionId = cleanId(req.params.sessionId);
    if (!sessionId || sessionId.length > MAX_ID_LENGTH) {
      fail(400, "INVALID_INPUT", "Invalid session id.");
    }

    if (!isDatabaseConfigured()) {
      fail(503, "DATABASE_UNAVAILABLE", "DATABASE_URL is not set. Add it to server/.env.");
    }

    const prisma = getPrisma();
    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        userId: true,
        user: { select: { passwordHash: true } },
      },
    });

    // Use the same 404 as the service layer so callers cannot distinguish
    // "missing" from "not mine" through a different response shape.
    if (!session) fail(404, "SESSION_NOT_FOUND", "Session not found.");

    // 1. Signed-in owner. optionalAuth attaches only verified, non-revoked
    //    users, so a forged Authorization header cannot reach this branch.
    if (req.user?.id && req.user.id === session.userId) {
      req.sessionAccess = { sessionId, userId: session.userId, via: "account" };
      return next();
    }

    // 2. Capability token issued with the session. The signed sid must match
    //    the route parameter exactly; a token for another session is rejected.
    const sessionToken = cleanId(req.get("x-session-token"));
    if (sessionToken) {
      let payload;
      try {
        payload = verifySessionToken(sessionToken);
      } catch {
        fail(403, "SESSION_FORBIDDEN", "You do not have access to this session.");
      }

      if (!payload?.sid || payload.sid !== sessionId) {
        fail(403, "SESSION_FORBIDDEN", "You do not have access to this session.");
      }

      req.sessionAccess = { sessionId, userId: session.userId, via: "capability" };
      return next();
    }

    // 3. Legacy guest migration. New sessions never need this: the client
    //    stores the capability token instead. Keep the fallback narrow: guest
    //    owner only, no password hash, and the stored owner ID must match the
    //    database. Account-owned sessions require a login token or capability.
    const legacyOwnerId = cleanId(req.get("x-legacy-owner-id"));
    if (legacyOwnerId && !session.user?.passwordHash && legacyOwnerId === session.userId) {
      req.sessionAccess = { sessionId, userId: session.userId, via: "legacy-guest" };
      return next();
    }

    return fail(403, "SESSION_FORBIDDEN", "You do not have access to this session.");
  } catch (error) {
    return next(error);
  }
}
