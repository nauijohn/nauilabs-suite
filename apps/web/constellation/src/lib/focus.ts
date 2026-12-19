/** Focuses a field when it appears. A stable function, so React calls it once, on mount. */
export const focusOnMount = (element: HTMLElement | null): void => element?.focus()
