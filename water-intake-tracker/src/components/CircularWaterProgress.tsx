interface CircularWaterProgressProps {
  intake: number;
  goal: number;
}

const SIZE = 136;
const STROKE_WIDTH = 8;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CircularWaterProgress({
  intake,
  goal,
}: CircularWaterProgressProps) {
  const ratio = Math.min(Math.max(intake / goal, 0), 1);
  const strokeDashoffset = CIRCUMFERENCE * (1 - ratio);
  const percentage = Math.round(ratio * 100);

  return (
    <div
      className="relative flex items-center justify-center mx-auto select-none"
      style={{ width: SIZE, height: SIZE }}
      role="progressbar"
      aria-label="Daily water intake progress"
      aria-valuemin={0}
      aria-valuemax={goal}
      aria-valuenow={intake}
      aria-valuetext={`${intake} ml of ${goal} ml (${percentage}%)`}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="-rotate-90 block"
        aria-hidden="true"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#383838"
          strokeWidth={STROKE_WIDTH}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#7cb8e8"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          className="progress-ring-stroke"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="text-[24px] font-semibold leading-none tracking-[-0.02em] text-white tabular-nums">
          {intake}
          <span className="text-[14px] font-medium text-[#e0e0e0] ml-1">ml</span>
        </span>
        <span className="mt-1.5 text-[12px] font-normal text-[#a3a3a3] tabular-nums">
          / {goal} ml
        </span>
      </div>
    </div>
  );
}
