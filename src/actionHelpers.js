/**
 * Redux Toolkit-style Action and Reducer Helpers.
 * Reduces boilerplate and provides type-safe action creators and builder reducers.
 */

export function createAction(type, prepareAction) {
  function actionCreator(...args) {
    if (prepareAction) {
      const prepared = prepareAction(...args);
      if (!prepared || typeof prepared !== "object") {
        throw new Error("prepareAction did not return an object");
      }
      return {
        type,
        payload: prepared.payload,
        meta: prepared.meta,
        error: prepared.error,
      };
    }
    return {
      type,
      payload: args[0],
    };
  }

  actionCreator.type = type;
  actionCreator.toString = () => type;
  actionCreator.match = (action) => Boolean(action && action.type === type);

  return actionCreator;
}

export function createReducer(initialState, actionsMapOrBuilder) {
  const actionsMap = Object.create(null);

  if (typeof actionsMapOrBuilder === "function") {
    const builder = {
      addCase(actionCreatorOrType, reducer) {
        if (typeof reducer !== "function") {
          throw new TypeError("addCase expects a reducer function.");
        }
        const type =
          typeof actionCreatorOrType === "function" && actionCreatorOrType.type
            ? actionCreatorOrType.type
            : String(actionCreatorOrType);
        actionsMap[type] = reducer;
        return builder;
      },
    };
    actionsMapOrBuilder(builder);
  } else if (typeof actionsMapOrBuilder === "object" && actionsMapOrBuilder !== null) {
    for (const key of Object.keys(actionsMapOrBuilder)) {
      actionsMap[key] = actionsMapOrBuilder[key];
    }
  } else {
    throw new TypeError("createReducer expects a builder function or an actions map object.");
  }

  return function reducer(state = initialState, action) {
    if (!action || typeof action.type === "undefined") {
      return state;
    }
    if (!Object.prototype.hasOwnProperty.call(actionsMap, action.type)) {
      return state;
    }
    const handler = actionsMap[action.type];
    if (typeof handler === "function") {
      return handler(state, action);
    }
    return state;
  };
}
