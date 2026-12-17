/**
 * Functional Composition Utility.
 * Composes single-argument functions from right to left: compose(f, g, h)(x) === f(g(h(x))).
 */

export function compose(...funcs) {
  if (funcs.length === 0) {
    return (arg) => arg;
  }

  if (funcs.length === 1) {
    return funcs[0];
  }

  return funcs.reduce((a, b) => (...args) => a(b(...args)));
}

