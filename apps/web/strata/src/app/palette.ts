/**
 * Strata's colours, in one place: the stylesheet, the chart and the 3D scene
 * all read these, so a building, its bar and its legend entry always match.
 * The eras run like rock strata, oldest at the bottom: oxide, ochre,
 * sandstone, shale, slate, steel.
 */

/** One colour per era in `ERAS` order, then the grey for buildings with no recorded year. */
export const ERA_COLOURS = ['#7f2f24', '#b4532a', '#d18f3a', '#d8bd86', '#9aa79a', '#5f7886', '#a9c4d4', '#b9bbb8'] as const;

export const GROUND = {
  water: '#cdd6d9',
  land: '#e9ebe8',
  park: '#cfd9c6',
} as const;
