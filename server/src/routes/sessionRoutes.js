import { Router } from "express";
import {
  completeSession,
  createSession,
  getProgress,
  updateProgress,
} from "../controllers/sessionController.js";
import { optionalAuth } from "../middleware/optionalAuth.js";
import { requireSessionAccess } from "../middleware/sessionAccess.js";

const router = Router();

// Creation can start as a guest or with a verified identity. Progress and
// completion require ownership proof: a login token for the owner, a signed
// session capability token, or the narrow legacy-guest migration path.
router.post("/", optionalAuth, createSession);
router.get("/:sessionId/progress", optionalAuth, requireSessionAccess, getProgress);
router.put("/:sessionId/progress", optionalAuth, requireSessionAccess, updateProgress);
router.post("/:sessionId/complete", optionalAuth, requireSessionAccess, completeSession);

export default router;
