/**
 * Reselect-style Memoized Selector Engine.
 * Caches derived state computations and recalculates only when inputs change.
 */

function defaultEqualityCheck(a, b) {
  return Object.is(a, b);
}

function areArgumentsShallowEqual(equalityCheck, prev, next) {
  if (prev === null || next === null || prev.length !== next.length) {
    return false;
  }
  for (let i = 0; i < prev.length; i++) {
    if (!equalityCheck(prev[i], next[i])) {
      return false;
    }
  }
  return true;
}

export function createSelector(...funcs) {
  let resultFunc;
  let inputSelectors;

  if (Array.isArray(funcs[0])) {
    inputSelectors = funcs[0];
    resultFunc = funcs[1];
  } else {
    resultFunc = funcs.pop();
    inputSelectors = funcs;
  }

  if (typeof resultFunc !== "function") {
    throw new TypeError(
      `createSelector expects an output function after the inputs, but received: [${typeof resultFunc}]`
    );
  }

  for (let i = 0; i < inputSelectors.length; i++) {
    if (typeof inputSelectors[i] !== "function") {
      throw new TypeError(
        `createSelector expects all input selectors to be functions, but input at index ${i} was [${typeof inputSelectors[
          i
        ]}]`
      );
    }
  }

  let lastArgs = null;
  let lastResult = null;
  let recomputations = 0;

  function selector(state, ...params) {
    const currentArgs = [];
    for (let i = 0; i < inputSelectors.length; i++) {
      currentArgs.push(inputSelectors[i](state, ...params));
    }

    if (areArgumentsShallowEqual(defaultEqualityCheck, lastArgs, currentArgs)) {
      return lastResult;
    }

    lastResult = resultFunc(...currentArgs);
    lastArgs = currentArgs;
    recomputations++;
    return lastResult;
  }

  selector.recomputations = () => recomputations;
  selector.resetRecomputations = () => {
    recomputations = 0;
    lastArgs = null;
    lastResult = null;
  };

  return selector;
}

export function createStructuredSelector(selectorsObject) {
  if (typeof selectorsObject !== "object" || selectorsObject === null) {
    throw new TypeError(
      "createStructuredSelector expects an object whose properties are selectors."
    );
  }

  const keys = Object.keys(selectorsObject);
  const inputSelectors = keys.map((key) => selectorsObject[key]);

  return createSelector(inputSelectors, (...values) => {
    const structuredResult = {};
    for (let i = 0; i < keys.length; i++) {
      structuredResult[keys[i]] = values[i];
    }
    return structuredResult;
  });
}


