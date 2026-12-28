import { IST_OFFSET, type City } from "@/data/cities";
import { fromIso } from "./time";

const RAD = Math.PI / 180;

function dayOfYear(iso: string): number {
  const date = fromIso(iso);
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.round((date.getTime() - start.getTime()) / 86_400_000);
}

/**
 * Height of the sun above the horizon, in degrees, at a clock time.
 * Standard approximation (declination plus the equation of time), good to within a degree or so.
 */
export function sunHeight(city: City, iso: string, minutes: number): number {
  const n = dayOfYear(iso);
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (n + 10));
  const b = ((2 * Math.PI) / 364) * (n - 81);
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const solarMinutes = minutes + 4 * (city.longitude - 15 * IST_OFFSET) + equationOfTime;
  const hourAngle = (solarMinutes / 60 - 12) * 15;
  const sine =
    Math.sin(city.latitude * RAD) * Math.sin(declination * RAD) +
    Math.cos(city.latitude * RAD) * Math.cos(declination * RAD) * Math.cos(hourAngle * RAD);
  return Math.asin(sine) / RAD;
}

export interface SunDay {
  /** Minutes after midnight, for the upper edge of the sun with refraction. */
  rise: number;
  set: number;
  /** Highest and lowest height of the day, in degrees. */
  top: number;
  bottom: number;
}

export function sunDay(city: City, iso: string): SunDay {
  const edge = -0.833;
  const day: SunDay = { rise: 0, set: 0, top: -90, bottom: 90 };
  let before = sunHeight(city, iso, 0);
  for (let m = 1; m < 1440; m++) {
    const now = sunHeight(city, iso, m);
    if (before < edge && now >= edge) day.rise = m;
    if (before >= edge && now < edge) day.set = m;
    day.top = Math.max(day.top, now);
    day.bottom = Math.min(day.bottom, now);
    before = now;
  }
  return day;
}
