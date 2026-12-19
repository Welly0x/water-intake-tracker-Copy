import { useCallback, useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { CircularWaterProgress } from './components/CircularWaterProgress';
import {
  DAILY_GOAL_ML,
  STORAGE_KEY,
  type WaterState,
  getLocalDateKey,
  getMsUntilNextLocalMidnight,
  loadOrRolloverWaterState,
  saveWaterState,
} from './utils/waterStorage';

const QUICK_ADD_AMOUNTS = [250, 500, 1000] as const;

export default function App() {
  const [waterState, setWaterState] = useState<WaterState>(() =>
    loadOrRolloverWaterState()
  );

  const syncWithCurrentDay = useCallback(() => {
    const nextState = loadOrRolloverWaterState();
    setWaterState((prev) => {
      if (
        prev.intake === nextState.intake &&
        prev.date === nextState.date &&
        prev.lastResetDate === nextState.lastResetDate
      ) {
        return prev;
      }
      return nextState;
    });
  }, []);

  useEffect(() => {
    let midnightTimer: number | undefined;

    const scheduleMidnightCheck = () => {
      const delay = getMsUntilNextLocalMidnight();
      midnightTimer = window.setTimeout(() => {
        syncWithCurrentDay();
        scheduleMidnightCheck();
      }, delay);
    };

    scheduleMidnightCheck();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncWithCurrentDay();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        syncWithCurrentDay();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorage);

    return () => {
      if (midnightTimer !== undefined) {
        window.clearTimeout(midnightTimer);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorage);
    };
  }, [syncWithCurrentDay]);

  const handleAddWater = (amount: number) => {
    const current = loadOrRolloverWaterState();
    const today = getLocalDateKey();
    const nextState: WaterState = {
      intake: current.intake + amount,
      date: today,
      lastResetDate: current.lastResetDate || today,
    };
    saveWaterState(nextState);
    setWaterState(nextState);
  };

  const handleReset = () => {
    const current = loadOrRolloverWaterState();
    const today = getLocalDateKey();
    const nextState: WaterState = {
      intake: 0,
      date: today,
      lastResetDate: current.lastResetDate || today,
    };
    saveWaterState(nextState);
    setWaterState(nextState);
  };

  const { intake } = waterState;
  const remaining = Math.max(DAILY_GOAL_ML - intake, 0);
  const excess = Math.max(intake - DAILY_GOAL_ML, 0);
  const goalReached = intake >= DAILY_GOAL_ML;

  return (
    <main className="min-h-screen w-full bg-[#292929] flex items-center justify-center p-3 sm:p-4">
      <section
        aria-label="Water Intake Tracker"
        className="w-full max-w-[312px] bg-[#292929] border border-[#414141] rounded-[12px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <h1 className="text-[14px] font-medium tracking-[0.01em] text-white whitespace-nowrap">
            Water Intake
          </h1>

          <button
            type="button"
            onClick={handleReset}
            disabled={intake === 0}
            aria-label="Reset today's water intake to 0 ml"
            className="inline-flex items-center gap-1.5 px-2 py-1 min-h-[28px] rounded-[6px] text-[12px] font-medium text-[#a3a3a3] hover:text-white hover:bg-[#333333] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#a3a3a3] disabled:cursor-default transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7cb8e8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <CircularWaterProgress intake={intake} goal={DAILY_GOAL_ML} />

        <div
          className="mt-4 mb-5 min-h-[38px] flex flex-col items-center justify-center text-center"
          aria-live="polite"
        >
          {goalReached ? (
            <>
              <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7cb8e8] whitespace-nowrap">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Daily Goal Completed</span>
              </p>
              {excess > 0 && (
                <p className="mt-0.5 text-[12px] text-[#a3a3a3] tabular-nums">
                  +{excess} ml above goal
                </p>
              )}
            </>
          ) : (
            <p className="text-[13px] text-[#a3a3a3] tabular-nums">
              <span className="font-medium text-white">{remaining} ml</span>{' '}
              remaining
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {QUICK_ADD_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => handleAddWater(amount)}
              className="min-h-[44px] px-1.5 sm:px-2 rounded-[8px] border border-[#414141] bg-[#292929] text-[12px] sm:text-[13px] font-medium text-white tabular-nums hover:bg-[#333333] hover:border-[#575757] active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7cb8e8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              +{amount} ml
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
