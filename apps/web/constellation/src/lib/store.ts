import { useStore as useZustandStore } from 'zustand'
import { createStore as createZustandStore, type StoreApi } from 'zustand/vanilla'

/**
 * A zustand store made by a component rather than once for the app. Used for
 * client state that belongs to one open page and changes many times a second
 * (the other people's pointers on a board): only the components that read the
 * part that changed are drawn again.
 */
export type Store<T> = StoreApi<T>

export const createStore = <T>(initial: T): Store<T> => createZustandStore<T>()(() => initial)

/** Reads one part of a store. `select` must answer the same object while that part is unchanged. */
export const useStore = <T, S>(store: Store<T>, select: (value: T) => S): S => useZustandStore(store, select)
