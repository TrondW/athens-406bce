// Historically accurate Summer 406 BCE (astronomical year -405) astronomy for Athens
// using astronomy-engine (VSOP87 + Delta T + precession/nutation).
// Observer: Acropolis of Athens (37.9715°N, 23.7267°E, 156 m ASL).
import * as Astronomy from 'astronomy-engine';
import { ATHENS_ORIGIN } from './enu.js';
import { LIGHT } from '../life/calendar.js';

const ATHENS_OBSERVER = new Astronomy.Observer(ATHENS_ORIGIN.lat, ATHENS_ORIGIN.lon, 156);
const DEG2RAD = Math.PI / 180;

// Summer 406 BCE (Great Panathenaea, late Hekatombaion ≈ mid-August 406 BCE)
// Astronomical year numbering has year 0 = 1 BCE, so 406 BCE = year -405.
export const DEFAULT_DATE_406BCE = Object.freeze({
  astronomicalYear: -405,
  month: 8,
  day: 12,
  localSolarHour: 9.5, // Mid-morning "Plethousa Agora" (Full Market)
});

/**
 * The sun's own hour for an hour of the city's day. A lived day of the story
 * (life/calendar.js) brings its own sunrise and sunset: then the light and the
 * dark are each stretched or drawn together to fit them. Every other date is
 * taken by the sun.
 */
export function sunHour({localSolarHour:h=DEFAULT_DATE_406BCE.localSolarHour,rise=null,set=null}={}){
  if(rise==null||set==null)return h;
  const {rise:a,set:b}=LIGHT;
  if(h>=a&&h<=b)return rise+(h-a)*(set-rise)/(b-a);
  const k=(24-set+rise)/(24-b+a);
  return h<a?rise-(a-h)*k:set+(h-b)*k;
}

/**
 * Convert an astronomical year (e.g. -405 for 406 BCE), proleptic calendar month (1..12),
 * day (1..31), and Athens local solar time (hours, UTC+1.58h ≈ 23.7267°E / 15) into an AstroTime.
 */
export function makeAthensTime({
  astronomicalYear = DEFAULT_DATE_406BCE.astronomicalYear,
  month = DEFAULT_DATE_406BCE.month,
  day = DEFAULT_DATE_406BCE.day,
  localSolarHour = DEFAULT_DATE_406BCE.localSolarHour,
  rise = null, set = null,
} = {}) {
  // Exact local mean solar offset for Athens longitude (23.7267°E -> +1.5818h from UT)
  const utHour = sunHour({localSolarHour,rise,set}) - ATHENS_ORIGIN.lon / 15.0;
  // Julian Day Number (proleptic Gregorian-compatible AstroTime days since J2000.0 = JD 2451545.0)
  const y = month <= 2 ? astronomicalYear - 1 : astronomicalYear;
  const m = month <= 2 ? month + 12 : month;
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const jd0 = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
  const jd = jd0 + utHour / 24.0;
  const utDaysSinceJ2000 = jd - 2451545.0;
  return Astronomy.MakeTime(utDaysSinceJ2000);
}

/**
 * Compute Sun and Moon horizontal coordinates and Three.js unit direction vectors (+X East, +Y Up, -Z North)
 * for Athens in 406 BCE.
 */
export function computeAthensSkyState(dateSpec = DEFAULT_DATE_406BCE) {
  const time = makeAthensTime(dateSpec);

  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, time, ATHENS_OBSERVER, true, true);
  const sunHor = Astronomy.Horizon(time, ATHENS_OBSERVER, sunEq.ra, sunEq.dec, 'normal');

  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, time, ATHENS_OBSERVER, true, true);
  const moonHor = Astronomy.Horizon(time, ATHENS_OBSERVER, moonEq.ra, moonEq.dec, 'normal');

  return {
    time,
    sun: {
      azimuthDeg: sunHor.azimuth,
      altitudeDeg: sunHor.altitude,
      dir: azAltToThreeDir(sunHor.azimuth, sunHor.altitude),
    },
    moon: {
      azimuthDeg: moonHor.azimuth,
      altitudeDeg: moonHor.altitude,
      dir: azAltToThreeDir(moonHor.azimuth, moonHor.altitude),
    },
    localSolarHour: dateSpec.localSolarHour ?? DEFAULT_DATE_406BCE.localSolarHour,
  };
}

/**
 * Convert compass azimuth (deg clockwise from North) & altitude (deg above horizon)
 * to Three.js unit direction vector (+X East, +Y Up, -Z North).
 */
export function azAltToThreeDir(azimuthDeg, altitudeDeg) {
  const az = azimuthDeg * DEG2RAD;
  const el = altitudeDeg * DEG2RAD;
  const c = Math.cos(el);
  return [c * Math.sin(az), Math.sin(el), -c * Math.cos(az)];
}
