export const DAILY_GOAL_ML = 2000;
export const STORAGE_KEY = 'notion_water_intake_tracker_v1';

export interface WaterState {
  intake: number;
  date: string;
  lastResetDate: string;
}

/**
 * Formats a Date into YYYY-MM-DD using the user's local timezone.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates milliseconds until shortly after the next local midnight.
 */
export function getMsUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    100
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}

function sanitizeIntake(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value);
}

export function saveWaterState(state: WaterState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

/**
 * Loads persisted intake state and performs an idempotent daily reset
 * when the local calendar date changes.
 */
export function loadOrRolloverWaterState(now: Date = new Date()): WaterState {
  const today = getLocalDateKey(now);
  let raw: string | null = null;

  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { intake: 0, date: today, lastResetDate: today };
  }

  if (!raw) {
    const initial: WaterState = { intake: 0, date: today, lastResetDate: today };
    saveWaterState(initial);
    return initial;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      const initial: WaterState = { intake: 0, date: today, lastResetDate: today };
      saveWaterState(initial);
      return initial;
    }

    const record = parsed as Partial<WaterState>;
    const storedDate = typeof record.date === 'string' ? record.date : '';
    const storedLastReset =
      typeof record.lastResetDate === 'string' ? record.lastResetDate : '';
    const storedIntake = sanitizeIntake(record.intake);

    if (storedDate !== today) {
      // Prevent duplicate daily resets if another tab or check already reset today.
      if (storedLastReset !== today) {
        const rolledOver: WaterState = {
          intake: 0,
          date: today,
          lastResetDate: today,
        };
        saveWaterState(rolledOver);
        return rolledOver;
      }

      const synced: WaterState = {
        intake: storedIntake,
        date: today,
        lastResetDate: today,
      };
      saveWaterState(synced);
      return synced;
    }

    return {
      intake: storedIntake,
      date: today,
      lastResetDate: storedLastReset || today,
    };
  } catch {
    const fallback: WaterState = { intake: 0, date: today, lastResetDate: today };
    saveWaterState(fallback);
    return fallback;
  }
}
