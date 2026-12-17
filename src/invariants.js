/**
 * Deep State Immutability Invariant Middleware.
 * Recursively freezes the state tree in development to detect illegal state mutations in-place.
 */

export function deepFreeze(obj) {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }

  // Freeze self
  Object.freeze(obj);

  // Freeze children recursively
  const propNames = Object.getOwnPropertyNames(obj);
  for (const name of propNames) {
    const value = obj[name];
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return obj;
}

export function createImmutableStateInvariantMiddleware() {
  return ({ getState }) =>
    (next) =>
    (action) => {
      const stateBefore = getState();
      deepFreeze(stateBefore);

      const result = next(action);

      const stateAfter = getState();
      deepFreeze(stateAfter);

      return result;
    };
}

