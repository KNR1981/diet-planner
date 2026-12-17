/**
 * Workout activities with standard MET values (Compendium of Physical
 * Activities, rounded). Ported from prototype.html.
 */
export interface Activity {
  id: string;
  name: string;
  met: number;
  hint: string;
}

export const ACTIVITIES: Activity[] = [
  { id: "walk", name: "Brisk walk", met: 4.3, hint: "About 6 km/h" },
  { id: "run", name: "Running", met: 8.3, hint: "Steady jog" },
  { id: "cycle", name: "Cycling", met: 6.8, hint: "Moderate pace" },
  { id: "weights", name: "Weight training", met: 5, hint: "Gym or home" },
  { id: "hiit", name: "HIIT", met: 8, hint: "Intervals" },
  { id: "skip", name: "Skipping rope", met: 11.8, hint: "Fast" },
  { id: "swim", name: "Swimming", met: 6, hint: "Laps" },
  { id: "yoga", name: "Yoga", met: 2.5, hint: "Hatha, gentle" },
  { id: "badminton", name: "Badminton", met: 5.5, hint: "Social game" },
  { id: "cricket", name: "Cricket", met: 5, hint: "Batting, fielding" },
  { id: "dance", name: "Dancing", met: 5, hint: "Zumba, garba" },
  { id: "stairs", name: "Stair climbing", met: 8.8, hint: "Up and down" },
];

export const MINUTE_CHOICES = [15, 20, 30, 45, 60, 90] as const;
export const MAX_MINUTES = 300;

export function activityById(id: string): Activity | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}

/** Clamps typed minutes to 1–300; anything unusable becomes 0. */
export function cleanMinutes(x: unknown): number {
  const n = Math.round(Number(x));
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_MINUTES, n) : 0;
}
