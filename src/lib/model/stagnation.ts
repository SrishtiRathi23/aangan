import { STAGNATION } from './constants';

export type StuckReason = 'cold_calm' | 'damp_haze' | 'windy' | 'calm' | 'mixed';

export interface WeatherNow {
  tempC: number;
  humidityPct: number;
  windKmh: number;
}

/**
 * Why smog is (or is not) stuck near the ground today, from live weather.
 * Rules, checked in order:
 * 1. wind above 12 km/h: wind should clear some smog;
 * 2. wind below 6 km/h and below 15 °C: cold, still air traps smoke (winter inversion);
 * 3. humidity at least 85% and below 18 °C: damp haze holds particles;
 * 4. wind below 6 km/h: calm air, little mixing;
 * 5. otherwise: mixed conditions.
 */
export function stuckReason(weather: WeatherNow): StuckReason {
  if (weather.windKmh > STAGNATION.windyKmh) return 'windy';
  const calm = weather.windKmh < STAGNATION.calmWindKmh;
  if (calm && weather.tempC < STAGNATION.coldTempC) return 'cold_calm';
  if (weather.humidityPct >= STAGNATION.dampHumidityPct && weather.tempC < STAGNATION.dampTempC)
    return 'damp_haze';
  if (calm) return 'calm';
  return 'mixed';
}
