import { checkDatabase } from "../services/healthService.js";

// GET /api/health
// Reports both halves of the stack, so "the API is up" and "the database is
// reachable" are never confused:
//   200 -> everything works
//   503 -> API answered, but the database is missing or unreachable
// The same JSON envelope is used either way.
export async function getHealth(_req, res) {
  const database = await checkDatabase();
  const healthy = database.status === "connected";

  // Keep the public health response intentionally small: deployment platforms
  // need a status code, not environment details, latency or driver diagnostics.
  const data = {
    status: healthy ? "ok" : "degraded",
    service: "survivex-api",
    timestamp: new Date().toISOString(),
  };

  if (healthy) {
    return res.status(200).json({ success: true, data });
  }

  return res.status(503).json({
    success: false,
    error: {
      code: "DATABASE_UNAVAILABLE",
      message: "The database is not reachable.",
    },
  });
}
