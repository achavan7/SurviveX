// Multiplayer client service using Colyseus SDK 0.18
// Must match server's colyseus version exactly

import {
  DEV_MODE,
  debug,
  debugMovement,
  logError,
  logWarn,
} from "./debugLog.js";
import { throttle } from "../game/performance.js";

const MOVE_THROTTLE_MS = 55; // ~18 movement updates per second
const MOVE_EPSILON = 1e-4;

function sameTransform(a, b) {
  if (!a || !b) return false;
  return (
    Math.abs(a.x - b.x) < MOVE_EPSILON &&
    Math.abs(a.y - b.y) < MOVE_EPSILON &&
    Math.abs(a.z - b.z) < MOVE_EPSILON &&
    Math.abs(a.rotY - b.rotY) < MOVE_EPSILON
  );
}

const IsBrowser = typeof window !== "undefined";

function toWsUrl(url) {
  return url.replace(/^http:/, "ws:").replace(/^https:/, "wss:");
}

// Resolve the Colyseus endpoint. Env vars are baked in at BUILD time, so a
// deployed frontend must set VITE_WS_URL (and VITE_API_BASE_URL) and rebuild.
// With no env vars, derive it from the page itself: on localhost that gives
// ws://localhost:4000, and on a LAN dev server it gives ws://<your-ip>:4000.
function resolveWsUrl() {
  const explicit = import.meta.env.VITE_WS_URL;
  if (explicit) return toWsUrl(explicit);

  const api = import.meta.env.VITE_API_BASE_URL;
  // "/api" is the Vite dev proxy — it is not a usable WebSocket host.
  if (api && /^https?:\/\//.test(api)) {
    return toWsUrl(api.replace(/\/api\/?$/, ""));
  }

  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.hostname}:4000`;
}

class MultiplayerClient {
  constructor() {
    this.client = null;
    this.room = null;
    this.onStateChange = null;
    this.disasterListeners = new Set();
    this.lastMoveInput = null;
    this.throttledSendMove = throttle((x, y, z, rotY) => {
      if (!this.room) return;
      // The logger returns before allocating in production and throttles to 1 Hz in development.
      debugMovement(x, y, z, rotY);
      this.room.send("move", { x, y, z, rotY });
    }, MOVE_THROTTLE_MS);
  }

  async initialize() {
    if (!IsBrowser) return false;

    try {
      const { Client } = await import("@colyseus/sdk");
      this.Client = Client;
      const wsUrl = resolveWsUrl();
      debug("multiplayer", "Connecting", { endpoint: wsUrl });
      this.client = new Client(wsUrl);
      return true;
    } catch {
      logWarn("multiplayer", "@colyseus/sdk not available, using local mode");
      return false;
    }
  }

  async joinRoom(sessionId, { name, spawnX, spawnZ }) {
    if (!this.Client || !this.client) return null;

    try {
      this.room = await this.client.joinOrCreate("game_room", {
        sessionId,
        name,
        spawnX,
        spawnZ,
      });

      this.throttledSendMove.cancel();
      this.lastMoveInput = null;
      debug("multiplayer", "Joined room", { roomId: this.room.roomId ?? this.room.id });
      this.setupRoomListeners();
      return this.room;
    } catch (e) {
      logError("multiplayer", "Join failed", e);
      return null;
    }
  }

  setupRoomListeners() {
    if (!this.room) return;

    this.room.onStateChange((state) => {
      if (this.onStateChange) this.onStateChange(state);
    });

    // Event payloads contain player identities; log only the event type in
    // development, never the raw message.
    this.room.onMessage("disasterStart", (message) => {
      if (DEV_MODE) debug("multiplayer", "Disaster event", { type: message?.type });
      this.emitDisasterEvent({ ...message, messageType: "disasterStart" });
    });

    this.room.onMessage("disasterEnd", (message) => {
      if (DEV_MODE) debug("multiplayer", "Disaster end", { type: message?.type });
      this.emitDisasterEvent({ ...message, messageType: "disasterEnd" });
    });

    this.room.onMessage("disasterEvent", (message) => {
      if (DEV_MODE) debug("multiplayer", "Fire event", { type: message?.type });
      this.emitDisasterEvent({ ...message, messageType: "disasterEvent" });
    });

    this.room.onMessage("fireExtinguished", (message) => {
      if (DEV_MODE) debug("multiplayer", "Fire extinguished event");
      this.emitDisasterEvent({
        ...message,
        type: "fireExtinguished",
        messageType: "fireExtinguished",
      });
    });

    this.room.onMessage("playerJoined", () => {
      if (DEV_MODE) debug("multiplayer", "Player joined event");
    });

    this.room.onMessage("playerLeft", () => {
      if (DEV_MODE) debug("multiplayer", "Player left event");
    });
  }

  /**
   * Send player movement to server (throttled, skips unchanged frames, and
   * flushes the final resting position when movement stops).
   * Uses Colyseus SDK format: room.send(type, payload)
   */
  sendMove(x, y, z, rotY) {
    if (!this.room) return;
    const next = { x, y, z, rotY };
    if (sameTransform(this.lastMoveInput, next)) return;
    this.lastMoveInput = next;
    this.throttledSendMove(x, y, z, rotY);
  }

  sendZoneEnter(zoneId) {
    if (!this.room) return;
    this.room.send("zoneEnter", { zoneId });
  }

  sendAction(type, data) {
    if (!this.room) return;
    this.room.send(type, data);
  }

  onDisasterEvent(listener) {
    if (typeof listener !== "function") return () => {};
    this.disasterListeners.add(listener);
    return () => {
      this.disasterListeners.delete(listener);
    };
  }

  emitDisasterEvent(event) {
    for (const listener of this.disasterListeners) {
      listener(event);
    }
  }

  triggerDisaster(disasterType) {
    this.sendAction("disasterTrigger", { disasterType });
  }

  sendExtinguishFire(fireId, strength = 0.5) {
    if (!fireId) return;
    this.sendAction("extinguishFire", { fireId, strength });
  }

  leave() {
    this.throttledSendMove.cancel();
    this.lastMoveInput = null;
    if (this.room) {
      this.room.leave();
      this.room = null;
    }
  }
}

export const multiplayerClient = new MultiplayerClient();