export type ItemId =
  | 'sofa'
  | 'armchair'
  | 'bed'
  | 'singleBed'
  | 'bookcase'
  | 'wardrobe'
  | 'drawers'
  | 'tvStand'
  | 'desk'
  | 'officeChair'
  | 'table'
  | 'chair'
  | 'coffeeTable'
  | 'fridge'
  | 'washer'
  | 'tv'
  | 'lamp'
  | 'plant'
  | 'box';

export interface Item {
  id: ItemId;
  label: string;
  w: number;
  h: number;
  minutes: number;
  fragile?: true;
}

export const ITEMS: Record<ItemId, Item> = {
  sofa: { id: 'sofa', label: 'Sofa', w: 10, h: 5, minutes: 60 },
  armchair: { id: 'armchair', label: 'Armchair', w: 5, h: 5, minutes: 30 },
  bed: { id: 'bed', label: 'Double bed', w: 10, h: 4, minutes: 90 },
  singleBed: { id: 'singleBed', label: 'Single bed', w: 6, h: 4, minutes: 60 },
  bookcase: { id: 'bookcase', label: 'Bookcase', w: 4, h: 9, minutes: 45 },
  wardrobe: { id: 'wardrobe', label: 'Wardrobe', w: 4, h: 9, minutes: 75 },
  drawers: { id: 'drawers', label: 'Drawers', w: 3, h: 3, minutes: 24 },
  tvStand: { id: 'tvStand', label: 'TV stand', w: 8, h: 3, minutes: 30 },
  desk: { id: 'desk', label: 'Desk', w: 8, h: 4, minutes: 45 },
  officeChair: {
    id: 'officeChair',
    label: 'Office chair',
    w: 4,
    h: 6,
    minutes: 15,
  },
  table: { id: 'table', label: 'Dining table', w: 9, h: 4, minutes: 45 },
  chair: { id: 'chair', label: 'Chair', w: 2, h: 5, minutes: 9 },
  coffeeTable: {
    id: 'coffeeTable',
    label: 'Coffee table',
    w: 7,
    h: 3,
    minutes: 24,
  },
  fridge: { id: 'fridge', label: 'Fridge', w: 5, h: 10, minutes: 90 },
  washer: { id: 'washer', label: 'Washer', w: 4, h: 5, minutes: 75 },
  tv: { id: 'tv', label: 'TV', w: 7, h: 5, minutes: 30, fragile: true },
  lamp: {
    id: 'lamp',
    label: 'Floor lamp',
    w: 2,
    h: 9,
    minutes: 12,
    fragile: true,
  },
  plant: {
    id: 'plant',
    label: 'Plant',
    w: 3,
    h: 7,
    minutes: 12,
    fragile: true,
  },
  box: { id: 'box', label: 'Box', w: 3, h: 3, minutes: 12 },
};

export type PresetId = 'studio' | 'oneBed' | 'threeBed';

export const PRESETS: Record<
  PresetId,
  { label: string; items: readonly ItemId[] }
> = {
  studio: {
    label: 'Studio',
    items: [
      'box',
      'sofa',
      'box',
      'officeChair',
      'drawers',
      'tv',
      'desk',
      'box',
      'box',
      'box',
      'bed',
      'box',
    ],
  },
  oneBed: {
    label: '1 bed',
    items: [
      'fridge',
      'drawers',
      'drawers',
      'sofa',
      'chair',
      'tvStand',
      'desk',
      'wardrobe',
      'bed',
      'table',
      'chair',
      'tv',
      'lamp',
      'box',
      'box',
      'box',
      'box',
      'box',
      'box',
    ],
  },
  threeBed: {
    label: '3 bed',
    items: [
      'wardrobe',
      'plant',
      'bookcase',
      'fridge',
      'bed',
      'singleBed',
      'singleBed',
      'sofa',
      'washer',
      'tvStand',
      'armchair',
      'table',
      'chair',
      'drawers',
      'chair',
      'lamp',
      'chair',
      'chair',
      'tv',
      'drawers',
      'box',
      'box',
      'box',
      'box',
      'desk',
      'box',
      'box',
      'box',
      'box',
    ],
  },
};
