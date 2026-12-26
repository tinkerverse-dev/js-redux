/**
 * Comprehensive Automated Test Suite for State Management (Redux/Reselect).
 * Runs on Node.js native test runner.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  createStore,
  combineReducers,
  compose,
  applyMiddleware,
  thunkMiddleware,
  createLoggerMiddleware,
  bindActionCreators,
  createSelector,
  createStructuredSelector,
  createAction,
  createReducer,
  createImmutableStateInvariantMiddleware,
  deepFreeze,
} from "../src/index.js";

// 1. Core Store & Dispatcher
test("createStore initializes with reducer default state", () => {
  function counter(state = 0, action) {
    switch (action.type) {
      case "INC":
        return state + 1;
      default:
        return state;
    }
  }
  const store = createStore(counter);
  assert.equal(store.getState(), 0);
});

test("dispatch updates state synchronously", () => {
  function counter(state = 10, action) {
    if (action.type === "ADD") {
      return state + action.payload;
    }
    return state;
  }
  const store = createStore(counter);
  store.dispatch({ type: "ADD", payload: 5 });
  assert.equal(store.getState(), 15);
  store.dispatch({ type: "ADD", payload: 20 });
  assert.equal(store.getState(), 35);
});

test("subscribe notifies registered listeners upon dispatch", () => {
  let callCount = 0;
  function reducer(state = 0, action) {
    return action.type === "TICK" ? state + 1 : state;
  }
  const store = createStore(reducer);
  const unsubscribe = store.subscribe(() => {
    callCount++;
  });

  store.dispatch({ type: "TICK" });
  store.dispatch({ type: "TICK" });
  assert.equal(callCount, 2);

  unsubscribe();
  store.dispatch({ type: "TICK" });
  assert.equal(callCount, 2);
});

test("unsubscribe inside a listener callback is safe and does not corrupt array", () => {
  function reducer(state = 0, action) {
    return state + 1;
  }
  const store = createStore(reducer);

  let l1Calls = 0;
  let l2Calls = 0;
  let unsubscribeL1;

  unsubscribeL1 = store.subscribe(() => {
    l1Calls++;
    unsubscribeL1();
  });

  store.subscribe(() => {
    l2Calls++;
  });

  store.dispatch({ type: "ACTION_1" });
  assert.equal(l1Calls, 1);
  assert.equal(l2Calls, 1);

  store.dispatch({ type: "ACTION_2" });
  assert.equal(l1Calls, 1);
  assert.equal(l2Calls, 2);
});

test("dispatch throws error if action is not a plain object or missing type", () => {
  const store = createStore((s = {}) => s);
  assert.throws(() => store.dispatch("INVALID"), /Actions must be plain objects/);
  assert.throws(() => store.dispatch({}), /Actions may not have an undefined "type"/);
});

test("replaceReducer updates active reducer dynamically", () => {
  const store = createStore((state = "A") => state);
  assert.equal(store.getState(), "A");

  store.replaceReducer((state = "B", action) => {
    return action.type === "SWITCH" ? "C" : state;
  });
  store.dispatch({ type: "SWITCH" });
  assert.equal(store.getState(), "C");
});

// 2. combineReducers
test("combineReducers slices state into domain branches", () => {
  function todos(state = [], action) {
    if (action.type === "ADD_TODO") {
      return [...state, action.text];
    }
    return state;
  }
  function visibilityFilter(state = "SHOW_ALL", action) {
    if (action.type === "SET_FILTER") {
      return action.filter;
    }
    return state;
  }

  const rootReducer = combineReducers({ todos, visibilityFilter });
  const store = createStore(rootReducer);

  assert.deepEqual(store.getState(), {
    todos: [],
    visibilityFilter: "SHOW_ALL",
  });

  store.dispatch({ type: "ADD_TODO", text: "Learn state management" });
  assert.deepEqual(store.getState(), {
    todos: ["Learn state management"],
    visibilityFilter: "SHOW_ALL",
  });
});

test("combineReducers preserves referential equality if no slice changed", () => {
  function sliceA(state = { count: 0 }, action) {
    return action.type === "INC_A" ? { count: state.count + 1 } : state;
  }
  function sliceB(state = { name: "test" }, action) {
    return state;
  }

  const rootReducer = combineReducers({ sliceA, sliceB });
  const store = createStore(rootReducer);

  const state1 = store.getState();
  store.dispatch({ type: "UNRELATED_ACTION" });
  const state2 = store.getState();

  assert.equal(state1, state2);
});

test("combineReducers throws clear error if a reducer returns undefined", () => {
  function faultyReducer(state = null, action) {
    if (action.type === "BROKEN") {
      return undefined;
    }
    return state;
  }
  const rootReducer = combineReducers({ faulty: faultyReducer });
  const store = createStore(rootReducer);
  assert.throws(() => {
    store.dispatch({ type: "BROKEN" });
  }, /returned undefined/);
});

// 3. Functional Composition & Middleware Pipeline
test("compose composes functions from right to left", () => {
  const add2 = (x) => x + 2;
  const mult3 = (x) => x * 3;
  const square = (x) => x * x;

  const pipeline = compose(square, mult3, add2);
  // add2(3) = 5 -> mult3(5) = 15 -> square(15) = 225
  assert.equal(pipeline(3), 225);

  assert.equal(compose()(42), 42);
  assert.equal(compose(add2)(10), 12);
});

test("applyMiddleware executes in correct nested order", () => {
  const trace = [];

  const middlewareA = () => (next) => (action) => {
    trace.push("A_IN");
    const result = next(action);
    trace.push("A_OUT");
    return result;
  };

  const middlewareB = () => (next) => (action) => {
    trace.push("B_IN");
    const result = next(action);
    trace.push("B_OUT");
    return result;
  };

  function reducer(state = 0, action) {
    if (action.type === "RUN") {
      trace.push("REDUCER");
      return state + 1;
    }
    return state;
  }

  const store = createStore(reducer, applyMiddleware(middlewareA, middlewareB));
  store.dispatch({ type: "RUN" });

  assert.deepEqual(trace, ["A_IN", "B_IN", "REDUCER", "B_OUT", "A_OUT"]);
  assert.equal(store.getState(), 1);
});

test("thunkMiddleware supports asynchronous dispatch with Promises", async () => {
  function counter(state = 0, action) {
    return action.type === "SET" ? action.value : state;
  }

  const store = createStore(counter, applyMiddleware(thunkMiddleware));

  // Async action creator
  const fetchValue = (val) => async (dispatch) => {
    await new Promise((r) => setTimeout(r, 10));
    dispatch({ type: "SET", value: val });
    return "done";
  };

  const res = await store.dispatch(fetchValue(99));
  assert.equal(res, "done");
  assert.equal(store.getState(), 99);
});

test("loggerMiddleware records action and state transitions", () => {
  const logEntries = [];
  const logger = createLoggerMiddleware(logEntries);

  function reducer(state = 0, action) {
    return action.type === "ADD" ? state + action.payload : state;
  }

  const store = createStore(reducer, applyMiddleware(logger));
  store.dispatch({ type: "ADD", payload: 7 });

  assert.equal(logEntries.length, 1);
  assert.equal(logEntries[0].prevState, 0);
  assert.equal(logEntries[0].nextState, 7);
  assert.deepEqual(logEntries[0].action, { type: "ADD", payload: 7 });
});

// 4. Action Creators & Selectors
test("bindActionCreators wraps functions and object maps", () => {
  const add = (n) => ({ type: "ADD", payload: n });
  const sub = (n) => ({ type: "SUB", payload: n });

  function reducer(state = 0, action) {
    if (action.type === "ADD") return state + action.payload;
    if (action.type === "SUB") return state - action.payload;
    return state;
  }

  const store = createStore(reducer);
  const actions = bindActionCreators({ add, sub }, store.dispatch);

  actions.add(10);
  assert.equal(store.getState(), 10);
  actions.sub(4);
  assert.equal(store.getState(), 6);
});

test("createSelector memoizes derived calculations and avoids recomputations", () => {
  const state = {
    items: [
      { id: 1, val: 10, category: "A" },
      { id: 2, val: 20, category: "A" },
      { id: 3, val: 30, category: "B" },
    ],
    filter: "A",
  };

  const getItems = (s) => s.items;
  const getFilter = (s) => s.filter;

  const selectFilteredItems = createSelector(
    [getItems, getFilter],
    (items, filter) => items.filter((item) => item.category === filter)
  );

  const res1 = selectFilteredItems(state);
  assert.equal(res1.length, 2);
  assert.equal(selectFilteredItems.recomputations(), 1);

  // Calling with exact same state returns cached result
  const res2 = selectFilteredItems(state);
  assert.equal(res1, res2);
  assert.equal(selectFilteredItems.recomputations(), 1);

  // Changing unrelated property on state clone
  const updatedState = { ...state, filter: "B" };
  const res3 = selectFilteredItems(updatedState);
  assert.equal(res3.length, 1);
  assert.equal(res3[0].id, 3);
  assert.equal(selectFilteredItems.recomputations(), 2);
});

test("reducers cannot dispatch actions while evaluating", () => {
  let store;
  function illegalReducer(state = 0, action) {
    if (action.type === "TRIGGER_RECURSION") {
      store.dispatch({ type: "ILLEGAL_DISPATCH" });
    }
    return state;
  }
  store = createStore(illegalReducer);
  assert.throws(() => {
    store.dispatch({ type: "TRIGGER_RECURSION" });
  }, /Reducers may not dispatch actions/);
});

test("createSelector supports multi-parameter selectors with props", () => {
  const getItems = (state) => state.items;
  const getTargetCategory = (state, category) => category;

  const selectByCategory = createSelector(
    [getItems, getTargetCategory],
    (items, targetCategory) => items.filter((i) => i.category === targetCategory)
  );

  const state = {
    items: [
      { id: 1, category: "books" },
      { id: 2, category: "games" },
    ],
  };

  const books = selectByCategory(state, "books");
  assert.equal(books.length, 1);
  assert.equal(books[0].category, "books");
  assert.equal(selectByCategory.recomputations(), 1);

  const booksAgain = selectByCategory(state, "books");
  assert.equal(booksAgain, books);
  assert.equal(selectByCategory.recomputations(), 1);
});

test("createStore handles preloadedState argument correctly", () => {
  function reducer(state = 0, action) {
    return action.type === "ADD" ? state + action.payload : state;
  }
  const store = createStore(reducer, 100);
  assert.equal(store.getState(), 100);
  store.dispatch({ type: "ADD", payload: 25 });
  assert.equal(store.getState(), 125);
});

// 5. Hardened Features (RTK Helpers, Invariant Dev Middleware, Structured Selectors)
test("createAction generates action creators with match and string coercion", () => {
  const increment = createAction("counter/increment");
  const add = createAction("counter/add", (amount) => ({ payload: amount * 2 }));

  assert.equal(increment.type, "counter/increment");
  assert.equal(String(increment), "counter/increment");

  const action1 = increment();
  assert.deepEqual(action1, { type: "counter/increment", payload: undefined });
  assert.equal(increment.match(action1), true);
  assert.equal(increment.match({ type: "other" }), false);

  const action2 = add(5);
  assert.deepEqual(action2, { type: "counter/add", payload: 10, meta: undefined, error: undefined });
});

test("createReducer handles actions via builder and action map without switch", () => {
  const increment = createAction("counter/increment");
  const decrement = createAction("counter/decrement");

  const counterReducer = createReducer(0, (builder) => {
    builder
      .addCase(increment, (state) => state + 1)
      .addCase(decrement, (state) => state - 1);
  });

  const store = createStore(counterReducer);
  store.dispatch(increment());
  store.dispatch(increment());
  assert.equal(store.getState(), 2);
  store.dispatch(decrement());
  assert.equal(store.getState(), 1);
});

test("createImmutableStateInvariantMiddleware catches illegal state mutations", () => {
  const immutableMiddleware = createImmutableStateInvariantMiddleware();

  function reducer(state = { items: ["a"] }, action) {
    if (action.type === "ILLEGAL_MUTATE") {
      // Direct array push should fail because state is frozen
      state.items.push("b");
    }
    return state;
  }

  const store = createStore(reducer, applyMiddleware(immutableMiddleware));
  assert.throws(() => {
    store.dispatch({ type: "ILLEGAL_MUTATE" });
  }, /(not extensible|read only|frozen)/i);
});

test("createStructuredSelector combines multiple selectors into structured object", () => {
  const selectUser = (state) => state.user.name;
  const selectCount = (state) => state.counter.value;

  const selectDashboard = createStructuredSelector({
    userName: selectUser,
    totalScore: selectCount,
  });

  const state = {
    user: { name: "Alice" },
    counter: { value: 42 },
  };

  const res = selectDashboard(state);
  assert.deepEqual(res, { userName: "Alice", totalScore: 42 });
});

test("thunkMiddleware.withExtraArgument injects external services to async actions", async () => {
  const mockApi = {
    fetchProfile: async () => ({ name: "Bob" }),
  };

  const customThunk = thunkMiddleware.withExtraArgument(mockApi);
  function userReducer(state = null, action) {
    return action.type === "SET_USER" ? action.payload : state;
  }

  const store = createStore(userReducer, applyMiddleware(customThunk));

  const loadProfile = () => async (dispatch, getState, api) => {
    const profile = await api.fetchProfile();
    dispatch({ type: "SET_USER", payload: profile.name });
    return profile;
  };

  await store.dispatch(loadProfile());
  assert.equal(store.getState(), "Bob");
});

test("listener exception isolation prevents a failing listener from blocking others", () => {
  function reducer(state = 0, action) {
    return state + 1;
  }
  const store = createStore(reducer);

  let l2Ran = false;
  store.subscribe(() => {
    throw new Error("Broken listener simulation");
  });
  store.subscribe(() => {
    l2Ran = true;
  });

  store.dispatch({ type: "ANY" });
  assert.equal(l2Ran, true);
});



test("createReducer ignores Object.prototype keys like toString and constructor", () => {
  const reducer = createReducer({ count: 0 }, (builder) => {
    builder.addCase("INC", (state) => ({ count: state.count + 1 }));
  });
  const s1 = reducer(undefined, { type: "toString" });
  const s2 = reducer(s1, { type: "constructor" });
  const s3 = reducer(s2, { type: "valueOf" });
  assert.deepEqual(s3, { count: 0 });
  assert.deepEqual(reducer(s3, { type: "INC" }), { count: 1 });
});

test("combineReducers validates input, replaceReducer guards re-entrancy, selector handles NaN, and deepFreeze handles cycles", () => {
  assert.throws(() => combineReducers(null), TypeError);

  let storeRef = null;
  const badReducer = (state = 0, action) => {
    if (action.type === "TRIGGER") {
      storeRef.replaceReducer((s = 0) => s);
    }
    return state;
  };
  storeRef = createStore(badReducer);
  assert.throws(() => storeRef.dispatch({ type: "TRIGGER" }), /replaceReducer/);

  const nanSelector = createSelector([(s) => s.val], (v) => v);
  nanSelector({ val: Number.NaN });
  nanSelector({ val: Number.NaN });
  assert.equal(nanSelector.recomputations(), 1);

  const cyclic = { name: "root" };
  cyclic.self = cyclic;
  deepFreeze(cyclic);
  assert.ok(Object.isFrozen(cyclic));
});
