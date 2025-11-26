import type { Item } from '../types';

export const availableItems: Item[] = [
  {
    id: 'lure',
    name: 'Noise Maker',
    description: 'Creates a loud noise at a distance to attract zombies.'
  },
  {
    id: 'smoke_grenade',
    name: 'Smoke Grenade',
    description: 'Temporarily obscures you from zombie sight and sound for 5 seconds.'
  }
];

export const itemCosts: Record<string, number> = {
  lure: 50,
  smoke_grenade: 75,
};
