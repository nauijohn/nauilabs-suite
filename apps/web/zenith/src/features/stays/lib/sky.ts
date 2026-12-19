/**
 * The Bortle scale in words. 1 is as dark as the Earth gets; 9 is a city
 * centre. Zenith lists nothing above 3.
 */
export function skyWords(bortle: number): { readonly name: string; readonly detail: string } {
  if (bortle <= 1) return { name: 'Pristine dark sky', detail: 'The Milky Way casts shadows. As dark as it gets.' }
  if (bortle === 2) return { name: 'Truly dark sky', detail: 'The Milky Way is richly detailed from horizon to horizon.' }
  if (bortle === 3) return { name: 'Rural dark sky', detail: 'A faint glow low on one horizon; the Milky Way is still striking.' }
  return { name: 'Country sky', detail: 'Darker than any town, with some glow on the horizon.' }
}

/** How each amenity key from the API reads on the page. Unknown keys are shown as written. */
const AMENITIES: Record<string, string> = {
  telescope: 'Telescope',
  'guided-night': 'Guided night tours',
  'star-charts': 'Star charts',
  'red-light-torches': 'Red-light torches',
  'fire-pit': 'Fire pit',
  'wood-stove': 'Wood stove',
  'hot-tub': 'Hot tub',
  'outdoor-bath': 'Outdoor bath',
  kitchen: 'Kitchen',
  breakfast: 'Breakfast',
  wifi: 'Wi-Fi',
  'off-grid-power': 'Off-grid power',
}
export const amenityLabel = (key: string): string => AMENITIES[key] ?? key

const KINDS: Record<string, string> = { cabin: 'Cabin', dome: 'Dome', tent: 'Tent', observatory: 'Observatory' }
export const kindLabel = (kind: string): string => KINDS[kind] ?? kind
