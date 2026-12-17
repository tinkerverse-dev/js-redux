/**
 * Canonical Built-in Middlewares for Asynchronous and Logging Flows,
 * with Thunk dependency injection support.
 */

function createThunkMiddleware(extraArgument) {
  return ({ dispatch, getState }) =>
    (next) =>
    (action) => {
      if (typeof action === "function") {
        return action(dispatch, getState, extraArgument);
      }
      return next(action);
    };
}

export const thunkMiddleware = createThunkMiddleware();
thunkMiddleware.withExtraArgument = createThunkMiddleware;

export function createLoggerMiddleware(logCollector = null) {
  return ({ getState }) =>
    (next) =>
    (action) => {
      const prevState = getState();
      const result = next(action);
      const nextState = getState();

      if (logCollector && typeof logCollector.push === "function") {
        logCollector.push({
          action,
          prevState,
          nextState,
        });
      }
      return result;
    };
}
