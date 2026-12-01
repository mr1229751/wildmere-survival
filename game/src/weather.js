// weather.js — Wildmere's moods: clear days, morning fog and rain storms with lightning.
// Weather is planned per day from the run's seeded RNG, announced on the HUD, and it bites:
// rain soaks Warmth away even in daylight, so a storm is a resource decision, not a screensaver.

export function createWeather() {
  return { kind: 'clear', rain: 0, fog: 0, flash: 0, thunderT: 6, bannerSub: '' };
}

/** Roll tomorrow's (or today's) weather and set the banner line that warns the player. */
export function planDay(g) {
  const w = g.weather;
  const roll = g.rng();
  if (g.survival.day <= 1) w.kind = 'clear';
  else if (roll < 0.34) w.kind = 'storm';
  else if (roll < 0.58) w.kind = 'fog';
  else w.kind = 'clear';
  w.bannerSub = w.kind === 'storm' ? 'Storm coming — build a fire and eat well'
    : w.kind === 'fog' ? 'Fog on the morning tide — wolves hide in it'
      : 'Clear skies over Wildmere';
  if (g.survival.day > 1) g.weatherNote = w.bannerSub;
}

export function updateWeather(g, dt) {
  const w = g.weather;
  const t = g.survival.t;
  // Storms gather after mid-morning, rage through the afternoon, and blow out by dusk.
  let rainTarget = 0;
  if (w.kind === 'storm') {
    if (t > 45 && t < 130) rainTarget = Math.min(1, (t - 45) / 18, (130 - t) / 14 + 0.25);
    rainTarget = Math.max(0, rainTarget);
  }
  w.rain += (rainTarget - w.rain) * Math.min(1, dt * 0.7);
  // Fog clings to the early morning and burns off.
  const fogTarget = w.kind === 'fog' && t < 62 ? Math.max(0, 0.85 - t / 75) : 0;
  w.fog += (fogTarget - w.fog) * Math.min(1, dt * 0.5);
  // Lightning while the storm is strong.
  w.flash = Math.max(0, w.flash - dt * 3.2);
  if (w.rain > 0.55) {
    w.thunderT -= dt;
    if (w.thunderT <= 0) {
      w.thunderT = 4 + g.rng() * 8;
      w.flash = 1;
      g.audio.thunder();
    }
  }
}
