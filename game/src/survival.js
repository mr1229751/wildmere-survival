// survival.js — the day-night clock and the three needs that kill you slowly:
// Health, Hunger and Warmth. Owns the rules for starving, freezing, recovering and cooking.
import { fireDistance } from './building.js';
import { planDay } from './weather.js';
import { recordRun } from './save.js';

export const DAY_LEN = 150;
export const NIGHT_LEN = 75;
export const CYCLE = DAY_LEN + NIGHT_LEN;
const START_T = 26; // the castaway washes up mid-morning

export function createSurvival() {
  return {
    day: 1,
    t: START_T,
    health: 100,
    hunger: 100,
    warmth: 100,
    darkness: 0,
    isNight: false,
    phase: 'day',
    cookT: 0,
    cookProgress: 0,
  };
}

/** 0 in full day, up to 0.82 at the depth of night; ramps through dusk and dawn. */
export function darknessAt(t) {
  if (t < 132) return 0;
  if (t < 152) return ((t - 132) / 20) * 0.82;
  if (t < 205) return 0.82;
  if (t < CYCLE) return 0.82 * (1 - (t - 205) / (CYCLE - 205));
  return 0;
}

export function phaseAt(t) {
  if (t < 132) return 'day';
  if (t < 152) return 'dusk';
  if (t < 205) return 'night';
  return 'dawn';
}

/** Minutes-and-seconds label for the clock face, e.g. "Day" time as a sun position 0..1. */
export function sunFraction(s) {
  return s.t / CYCLE;
}

export function updateSurvival(g, dt) {
  const s = g.survival;
  s.t += dt;
  while (s.t >= CYCLE) {
    s.t -= CYCLE;
    s.day += 1;
    planDay(g);
    g.banner = { text: `— DAY ${s.day} —`, sub: g.weather.bannerSub || '', until: g.time + 4 };
  }
  s.darkness = darknessAt(s.t);
  s.phase = phaseAt(s.t);
  s.isNight = s.t >= 148;

  // Hunger: a full belly lasts about five and a half minutes of play.
  s.hunger = Math.max(0, s.hunger - dt * (100 / 330));

  // Warmth: nights are cold, storms are colder; fire and a carried torch push back.
  const p = g.player;
  const nearFire = fireDistance(g, p.x, p.y) < 185;
  const sheltered = nearFire || (g.hasTorch && g.torchOn);
  if (s.isNight || g.weather.rain > 0.25) {
    if (sheltered) {
      s.warmth = Math.min(100, s.warmth + dt * (nearFire ? 14 : 5));
    } else {
      const drain = (s.isNight ? 100 / 95 : 0) + g.weather.rain * (100 / 160);
      s.warmth = Math.max(0, s.warmth - dt * drain);
    }
  } else {
    s.warmth = Math.min(100, s.warmth + dt * 6);
  }

  // Consequences and recovery.
  if (s.hunger <= 0) s.health -= dt * 2.2;
  if (s.warmth <= 0) s.health -= dt * 3.2;
  if (s.hunger > 55 && s.warmth > 35 && s.health > 0) s.health = Math.min(100, s.health + dt * 1.1);
  s.health = Math.max(0, s.health);

  // Cooking: stand by a lit campfire with raw meat and it cooks itself, one piece per 3 seconds.
  if (nearFire && g.inv.rawMeat > 0) {
    s.cookT += dt;
    s.cookProgress = s.cookT / 3;
    if (s.cookT >= 3) {
      s.cookT = 0;
      s.cookProgress = 0;
      g.inv.rawMeat -= 1;
      g.inv.cookedMeat += 1;
      g.audio.pop();
      g.floaters.push({ x: p.x, y: p.y - 34, text: '+1 Cooked Meat', color: '#ffb35c', t: 0, life: 1.1 });
    }
  } else {
    s.cookT = 0;
    s.cookProgress = 0;
  }

  if (s.health <= 0 && g.mode === 'play') {
    g.mode = 'defeat';
    g.audio.howl();
    recordRun(g.records, g.stats, s.day, false);
  }
}
