// Ember Isle — config.js
// Every tuning number for the game lives here, so balancing is one file.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const WATER_MARGIN = 90; // sand ring thickness around the grass
export const GRASS_MARGIN = 170; // playable grass starts here

export const DAY_LEN = 150; // seconds per full day/night cycle
export const DAY_FRACTION = 0.55; // first 55% of the cycle is daylight
export const NIGHT_START = DAY_FRACTION;

export const PLAYER_SPEED = 235;
export const PLAYER_RADIUS = 18;
export const GATHER_RANGE = 78;
export const GATHER_COOLDOWN = 0.38;

export const HUNGER_DRAIN = 0.42; // per second
export const STARVE_DAMAGE = 2.5; // health per second while hunger is 0
export const DAY_REGEN = 1.2; // health per second in daylight while fed
export const CAMPFIRE_HEAL = 2.5; // health per second near a lit campfire
export const CAMPFIRE_HEAL_RANGE = 150;

export const WOLF_SPEED = 185;
export const WOLF_TOUCH_DAMAGE = 12;
export const WOLF_TOUCH_COOLDOWN = 1.1;
export const WOLF_LIGHT_REPEL = 205; // wolves will not step inside a campfire's glow

export const CAMPFIRE_LIGHT = 235;
export const TORCH_LIGHT = 140;

export const BUILDINGS = {
  campfire: { name: 'Campfire', key: '1', wood: 5, stone: 3, berry: 0, radius: 26 },
  wall: { name: 'Palisade', key: '2', wood: 4, stone: 0, berry: 0, radius: 22 },
  torch: { name: 'Torch', key: '3', wood: 2, stone: 1, berry: 0, radius: 14 },
};

export const BERRY_FOOD = 18; // hunger restored by one berry
export const BERRY_HEAL = 2;

export const START = {
  health: 100,
  hunger: 100,
  wood: 0,
  stone: 0,
  berry: 2,
};
