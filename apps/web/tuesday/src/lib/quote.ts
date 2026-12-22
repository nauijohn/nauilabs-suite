import { ITEMS } from './items';
import { truckFor, type Load, type Truck } from './packing';

export const MILES = [5, 10, 25, 50] as const;

export interface Trip {
  miles: (typeof MILES)[number];
  flights: 0 | 1 | 2 | 3 | 4;
}

export interface Quote {
  truck: Truck;
  hours: number;
  labour: number;
  truckFee: number;
  distance: number;
  total: number;
}

export interface Stop {
  id: 'arrive' | 'load' | 'drive' | 'unload' | 'done';
  time: string;
}

const WRAP_MINUTES = 30;
const START = 8 * 60;

function workMinutes(load: Load, trip: Trip, crew: number) {
  const minutes = load.reduce((sum, p) => sum + ITEMS[p.item].minutes, 0);
  return (minutes * (10 + trip.flights)) / (10 * crew);
}

export function quote(load: Load, trip: Trip): Quote | null {
  if (!load.length) return null;
  const truck = truckFor(load);
  const rawMinutes =
    WRAP_MINUTES + workMinutes(load, trip, truck.crew) + trip.miles * 2;
  const hours = Math.max(2, Math.ceil(rawMinutes / 30) / 2);
  const labour = hours * truck.crew * 44;
  const truckFee = truck.fee;
  const distance = trip.miles * 3;
  return {
    truck,
    hours,
    labour,
    truckFee,
    distance,
    total: labour + truckFee + distance,
  };
}

function clock(minutes: number) {
  const rounded = Math.round(minutes / 5) * 5;
  const hour = Math.floor(rounded / 60) % 24;
  return `${hour % 12 || 12}:${String(rounded % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}

export function schedule(load: Load, trip: Trip): Stop[] {
  const price = quote(load, trip);
  if (!price) return [];
  const loading = START + WRAP_MINUTES;
  const driving = loading + workMinutes(load, trip, price.truck.crew) * 0.55;
  return [
    { id: 'arrive', time: clock(START) },
    { id: 'load', time: clock(loading) },
    { id: 'drive', time: clock(driving) },
    { id: 'unload', time: clock(driving + trip.miles * 2) },
    { id: 'done', time: clock(START + price.hours * 60) },
  ];
}
