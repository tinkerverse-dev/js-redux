/**
 * Reducer Combiner and State Slicing Module.
 * Merges independent domain reducers into a single composite reducer
 * with referential equality preservation and undefined return detection.
 */

export function combineReducers(reducers) {
  if (typeof reducers !== "object" || reducers === null) {
    throw new TypeError("combineReducers expected a non-null reducers object.");
  }
  const reducerKeys = Object.keys(reducers);
  const finalReducers = Object.create(null);

  for (let i = 0; i < reducerKeys.length; i++) {
    const key = reducerKeys[i];
    if (typeof reducers[key] === "function") {
      finalReducers[key] = reducers[key];
    }
  }

  const finalReducerKeys = Object.keys(finalReducers);

  return function combination(state = {}, action) {
    let hasChanged = false;
    const nextState = {};

    for (let i = 0; i < finalReducerKeys.length; i++) {
      const key = finalReducerKeys[i];
      const reducer = finalReducers[key];
      const previousStateForKey = state[key];
      const nextStateForKey = reducer(previousStateForKey, action);

      if (typeof nextStateForKey === "undefined") {
        const actionType = action && typeof action.type !== "undefined" ? String(action.type) : "undefined";
        throw new Error(
          `Reducer for key "${key}" returned undefined when processing action "${actionType}".`
        );
      }

      nextState[key] = nextStateForKey;
      hasChanged = hasChanged || nextStateForKey !== previousStateForKey;
    }

    hasChanged = hasChanged || finalReducerKeys.length !== Object.keys(state).length;
    return hasChanged ? nextState : state;
  };
}
