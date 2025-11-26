export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type ZombieBehavior = 'lurking' | 'hunting' | 'flanking';
export type ZombieType = 'stalker' | 'runner' | 'shrieker' | 'nightmare';

export interface Zombie {
  id: number;
  location: Coordinates;
  behavior: ZombieBehavior;
  type: ZombieType;
  flankTarget?: Coordinates;
}

export type GameStatus = 'initial' | 'welcome' | 'start' | 'playing' | 'safe' | 'caught' | 'tutorial'; // 'initial', 'welcome', 'tutorial' are new

// --- NEW TYPES FOR ITEMS & PLAYER STATE ---

export interface Item {
  id: string;
  name: string;
  description: string;
}


export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
}

export interface PlayerState {
  scrapParts: number;
  inventory: Item[];
  xp: number;
  level: number;
  achievements: Achievement[];
}

export interface PointOfInterest {
  id: string;
  location: Coordinates;
  type: 'supply_cache';
  items: Item[];
}