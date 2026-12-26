/**
 * Canonical Redux Store Implementation.
 * Implements createStore with private state encapsulation, listener mutation guards,
 * plain object validation, and enhancer chaining.
 */

export const ActionTypes = {
  INIT: "@@tinkerverse/redux/INIT_" + Math.random().toString(36).substring(7),
  REPLACE: "@@tinkerverse/redux/REPLACE_" + Math.random().toString(36).substring(7),
};

function isPlainObject(obj) {
  if (typeof obj !== "object" || obj === null) return false;
  let proto = Object.getPrototypeOf(obj);
  return proto === null || proto === Object.prototype;
}

export function createStore(reducer, preloadedState, enhancer) {
  // Support createStore(reducer, enhancer)
  if (typeof preloadedState === "function" && typeof enhancer === "undefined") {
    enhancer = preloadedState;
    preloadedState = undefined;
  }

  if (typeof enhancer !== "undefined") {
    if (typeof enhancer !== "function") {
      throw new TypeError("Expected the enhancer to be a function.");
    }
    return enhancer(createStore)(reducer, preloadedState);
  }

  if (typeof reducer !== "function") {
    throw new TypeError("Expected the reducer to be a function.");
  }

  let currentReducer = reducer;
  let currentState = preloadedState;
  let currentListeners = [];
  let nextListeners = currentListeners;
  let isDispatching = false;

  function ensureCanMutateNextListeners() {
    if (nextListeners === currentListeners) {
      nextListeners = currentListeners.slice();
    }
  }

  function getState() {
    if (isDispatching) {
      throw new Error("You may not call store.getState() while the reducer is executing.");
    }
    return currentState;
  }

  function subscribe(listener) {
    if (typeof listener !== "function") {
      throw new TypeError("Expected the listener to be a function.");
    }
    if (isDispatching) {
      throw new Error("You may not call store.subscribe() while the reducer is executing.");
    }

    let isSubscribed = true;
    ensureCanMutateNextListeners();
    nextListeners.push(listener);

    return function unsubscribe() {
      if (!isSubscribed) {
        return;
      }
      if (isDispatching) {
        throw new Error("You may not unsubscribe from a store listener while the reducer is executing.");
      }

      isSubscribed = false;
      ensureCanMutateNextListeners();
      const index = nextListeners.indexOf(listener);
      nextListeners.splice(index, 1);
      currentListeners = null;
    };
  }

  function dispatch(action) {
    if (!isPlainObject(action)) {
      throw new TypeError("Actions must be plain objects.");
    }
    if (typeof action.type === "undefined") {
      throw new TypeError('Actions may not have an undefined "type" property.');
    }
    if (isDispatching) {
      throw new Error("Reducers may not dispatch actions.");
    }

    try {
      isDispatching = true;
      currentState = currentReducer(currentState, action);
    } finally {
      isDispatching = false;
    }

    const listeners = (currentListeners = nextListeners);
    for (let i = 0; i < listeners.length; i++) {
      const listener = listeners[i];
      try {
        listener();
      } catch (err) {
        // Isolate listener errors to prevent halting subsequent subscriber notifications
        if (typeof console !== "undefined" && typeof console.error === "function") {
          console.error("Uncaught exception in store listener:", err);
        }
      }
    }

    return action;
  }

  function replaceReducer(nextReducer) {
    if (typeof nextReducer !== "function") {
      throw new TypeError("Expected the nextReducer to be a function.");
    }
    if (isDispatching) {
      throw new Error("You may not call store.replaceReducer() while the reducer is executing.");
    }
    currentReducer = nextReducer;
    dispatch({ type: ActionTypes.REPLACE });
  }

  // Populate initial state tree
  dispatch({ type: ActionTypes.INIT });

  return {
    dispatch,
    subscribe,
    getState,
    replaceReducer,
  };
}

