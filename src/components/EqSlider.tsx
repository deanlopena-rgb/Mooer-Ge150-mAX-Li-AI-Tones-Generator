import React from 'react';

interface EqSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

export const EqSlider: React.FC<EqSliderProps> = ({
  label,
  value,
  min,
  max,
  disabled = false,
  onChange,
}) => {
  const pct = ((value - min) / (max - min)) * 100;
  const zeroPct = ((0 - min) / (max - min)) * 100;
  const barBottom = Math.min(pct, zeroPct);
  const barHeight = Math.abs(pct - zeroPct);

  return (
    <div className={`flex flex-col items-center gap-2.5 select-none ${disabled ? 'opacity-45' : ''}`}>
      <span className="text-xs font-mono text-[#e5e7eb] tabular-nums min-w-[44px] text-center">
        {value > 0 ? `+${value}` : value} dB
      </span>

      <div className="relative w-10 h-40 flex items-center justify-center">
        <div className="relative w-2 h-36 rounded-full bg-[#151618] border border-[#3a3c44]">
          <div className="absolute left-[-7px] right-[-7px] top-1/2 -translate-y-1/2 h-[1px] bg-[#63666f]" />
          <div
            className={`absolute left-0 right-0 rounded-full ${disabled ? 'bg-[#6c6f78]' : 'bg-[#9bc708]'}`}
            style={{
              bottom: `${barBottom}%`,
              height: `${barHeight}%`,
            }}
          />
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          disabled={disabled}
          aria-label={`${label} EQ band`}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute w-36 h-10 -rotate-90 appearance-none bg-transparent cursor-pointer disabled:cursor-not-allowed accent-[#9bc708] focus-visible:outline-none"
        />
      </div>

      <span className="text-[12px] font-display font-semibold tracking-[0.04em] text-[#cfd2da]">
        {label}
      </span>
    </div>
  );
};
