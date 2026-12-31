// The app's state container: a record of signals (and computeds) exposed as
// plain properties — a read of a property reads the signal (so a read inside
// a component body tracks it), a write sets it. A `set` hook intercepts the
// write of the few fields with behaviour (the drag overlay's deferred
// clear), so the common fields need no boilerplate at all.

import type { Accessor, Signal } from "nsh";

/** A field: a signal (readable and writable) or a computed (readable). */
export type Field<T> = Signal<T> | Accessor<T>;

/** A field's property type: its value, not the signal. */
export type FieldValue<F> =
  F extends Signal<infer V> ? V : F extends Accessor<infer V> ? V : never;

/** The store's property shape. */
export type Store<T extends Record<string, Field<unknown>>> = {
  [K in keyof T]: FieldValue<T[K]>;
};

/** Per-field write hooks, each run instead of the plain set. */
export type SetHooks<T extends Record<string, Field<unknown>>> = {
  [K in keyof T]?: (
    value: FieldValue<T[K]>,
    set: (value: FieldValue<T[K]>) => void,
  ) => void;
};

export function store<T extends Record<string, Field<unknown>>>(
  fields: T,
  hooks: SetHooks<T> = {},
): Store<T> {
  const record = fields as Record<string, Field<unknown>>;
  const hookMap = hooks as Record<
    string,
    ((value: unknown, set: (value: unknown) => void) => void) | undefined
  >;
  return new Proxy({} as Store<T>, {
    get(_target, prop) {
      if (typeof prop !== "string" || !(prop in record)) {
        return undefined;
      }
      return record[prop]();
    },
    set(_target, prop, value) {
      if (typeof prop !== "string" || !(prop in record)) {
        return true;
      }
      const signal = record[prop] as Signal<unknown>;
      const set = signal.set.bind(signal);
      const hook = hookMap[prop];
      if (hook) {
        hook(value, set);
      } else {
        set(value);
      }
      return true;
    },
  });
}
