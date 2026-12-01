// Lightweight performance helpers for frame-loop throttling and React state bailouts.

/**
 * Limits `fn` to run at most once per `ms` milliseconds, while guaranteeing one
 * trailing call with the latest arguments after the cooldown window ends.
 */
export function throttle(fn, ms) {
  if (ms <= 0) {
    const passthrough = function (...args) {
      return fn.apply(this, args);
    };
    passthrough.cancel = () => {};
    return passthrough;
  }

  let lastCallTime = -Infinity;
  let timerId = null;
  let pendingArgs = null;
  let pendingThis = null;

  const throttled = function (...args) {
    const now = performance.now();
    const elapsed = now - lastCallTime;

    if (elapsed >= ms) {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      pendingArgs = null;
      pendingThis = null;
      lastCallTime = now;
      fn.apply(this, args);
      return;
    }

    // Save the latest arguments so the trailing call delivers the final update.
    pendingArgs = args;
    pendingThis = this;

    if (timerId === null) {
      const remaining = ms - elapsed;
      timerId = setTimeout(() => {
        timerId = null;
        lastCallTime = performance.now();
        const latestArgs = pendingArgs;
        const latestThis = pendingThis;
        pendingArgs = null;
        pendingThis = null;
        if (latestArgs) {
          fn.apply(latestThis, latestArgs);
        }
      }, remaining);
    }
  };

  throttled.cancel = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    pendingArgs = null;
    pendingThis = null;
  };

  return throttled;
}

/**
 * Returns a checker for R3F `useFrame` callbacks that returns `true` roughly
 * `hz` times per second based on accumulated frame `delta` (in seconds).
 */
export function createFrameThrottle(hz) {
  const interval = hz > 0 ? 1 / hz : 0;
  // Start full so the first check runs immediately, then wait `interval` seconds.
  let elapsed = interval;

  return (delta) => {
    if (interval <= 0) return true;
    elapsed += delta;
    if (elapsed < interval) return false;
    elapsed %= interval;
    return true;
  };
}

/**
 * Shallowly compares two values (or plain objects by top-level keys).
 */
export function shallowEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) {
    return false;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      !Object.is(a[key], b[key])
    ) {
      return false;
    }
  }

  return true;
}
