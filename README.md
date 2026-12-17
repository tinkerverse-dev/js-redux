# js-redux

A predictable state container and memoized selector toolkit implemented in pure JavaScript ES modules without third-party dependencies.

The implementation covers `createStore` with dispatch re-entrancy guards, `combineReducers`, right-to-left `compose`, `applyMiddleware`, thunk middleware with optional `extraArgument`, Reselect-style `createSelector` memoization, action/reducer builders, and runtime invariant checks.

## Architecture

```text
src/
|-- createStore.js         # Store state, listener queue, replaceReducer, and dispatch guards
|-- combineReducers.js     # Slice delegation and state-shape validation
|-- compose.js             # Right-to-left function composition
|-- applyMiddleware.js     # Middleware enhancer wrapping dispatch
|-- middleware.js          # Thunk and logger middleware helpers
|-- selector.js            # Shallow-equality memoized derived selectors
|-- actionHelpers.js       # Action creator and reducer builder utilities
|-- bindActionCreators.js  # Dispatcher binding helper
`-- invariants.js          # Explicit runtime invariant assertions
```

## Quick Start

```bash
npm test
```

## Scope Boundaries

Time-travel DevTools protocol bindings and Redux Toolkit Immer proxies are left out so state updates remain explicit plain-object transitions.

## License

MIT License. See [LICENSE](LICENSE).
