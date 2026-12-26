# js-redux

[![CI](https://github.com/tinkerverse-dev/js-redux/actions/workflows/ci.yml/badge.svg)](https://github.com/tinkerverse-dev/js-redux/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A predictable state container, middleware pipeline, and memoized selector toolkit implemented in pure JavaScript ES modules with zero external dependencies.

The library implements `createStore` with re-entrancy guards across `getState`, `subscribe`, `dispatch`, and `replaceReducer`, `combineReducers` with referential-equality preservation, right-to-left `compose`, `applyMiddleware`, thunk middleware with `withExtraArgument`, Reselect-style `createSelector`/`createStructuredSelector` memoization, null-prototype `createReducer`/`createAction` helpers, and recursive `deepFreeze` immutability checks.

## Architecture

```text
Action / Thunk Function
   |
   v
applyMiddleware(thunk, logger, invariant)  <-- compose() right-to-left chain
   |
   v
createStore(reducer, preloadedState)       <-- isDispatching re-entrancy guard
   |
   +--> combineReducers({ sliceA, sliceB }) / createReducer (Object.create(null) map)
   +--> subscribe() snapshot listener queue (isolated error handling)
   `--> createSelector() memoized derived views (Object.is shallow equality)
```

```text
src/
|-- createStore.js         # Encapsulated state, listener snapshots, replaceReducer, re-entrancy guards
|-- combineReducers.js     # Slice delegation, undefined-return guard, structural sharing
|-- compose.js             # Right-to-left functional composition
|-- applyMiddleware.js     # Enhancer chaining middlewares around dispatch
|-- middleware.js          # Thunk (withExtraArgument) and structured logger middleware
|-- selector.js            # Memoized createSelector and createStructuredSelector (Object.is)
|-- actionHelpers.js       # createAction (with prepare callback) and null-prototype createReducer
|-- bindActionCreators.js  # Action creator dispatch binder
|-- invariants.js          # Cycle-safe deepFreeze and immutability invariant middleware
`-- index.js               # Unified ESM public entrypoint
```

## Quick Start

Run the native Node.js test suite:

```bash
npm test
```

Sample output:

```text
# tests 26
# pass 26
# fail 0
```

## Programmatic Usage

```js
import { createStore, applyMiddleware, thunkMiddleware, createAction, createReducer, createSelector } from "./src/index.js";

const increment = createAction("counter/increment");
const reducer = createReducer({ count: 0 }, (builder) => {
  builder.addCase(increment, (state, action) => ({ count: state.count + (action.payload ?? 1) }));
});

const store = createStore(reducer, applyMiddleware(thunkMiddleware));
const selectDouble = createSelector([(s) => s.count], (count) => count * 2);

store.dispatch(increment(5));
console.log(selectDouble(store.getState())); // 10
```

## Design Trade-Offs and Scope

- **Null-prototype action dispatch maps**: `createReducer` stores handlers in `Object.create(null)` and verifies own properties so actions like `{ type: "toString" }` or `{ type: "constructor" }` never collide with `Object.prototype`.
- **Explicit immutable updates**: Immer draft proxies and browser DevTools time-travel extensions are intentionally omitted so state transitions remain explicit plain-object operations checked by `createImmutableStateInvariantMiddleware`.
- **Shallow `Object.is` memoization**: `createSelector` caches the latest input tuple (handling `NaN` accurately) rather than maintaining an unbounded LRU cache.

## License

MIT License. See [LICENSE](LICENSE).
