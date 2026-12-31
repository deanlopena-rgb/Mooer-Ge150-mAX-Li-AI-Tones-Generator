import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number;
  disabled?: boolean;
  onChange: (nextValue: number) => void;
}

const DOT_COUNT = 15;
const START_ANGLE = -135;
const END_ANGLE = 135;

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  defaultValue,
  disabled = false,
  onChange,
}) => {
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; val: number } | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);

  const range = Math.max(1, max - min);
  const ratio = Math.max(0, Math.min(1, (value - min) / range));
  const angle = START_ANGLE + ratio * (END_ANGLE - START_ANGLE);
  const litDots = Math.round(ratio * DOT_COUNT);

  const clampAndSnap = (raw: number): number => {
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = step > 1 ? Math.round((clamped - min) / step) * step + min : Math.round(clamped);
    return Math.max(min, Math.min(max, snapped));
  };

  useEffect(() => {
    const el = knobRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      if (disabled) return;
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      const clamped = Math.max(min, Math.min(max, value + dir * step));
      const snapped = step > 1 ? Math.round((clamped - min) / step) * step + min : Math.round(clamped);
      onChange(Math.max(min, Math.min(max, snapped)));
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [disabled, min, max, step, value, onChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { y: e.clientY, val: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current || disabled) return;
    const deltaY = dragStartRef.current.y - e.clientY;
    const sensitivity = e.shiftKey ? 0.25 : 1;
    const nextVal = dragStartRef.current.val + (deltaY / 130) * range * sensitivity;
    onChange(clampAndSnap(nextVal));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(clampAndSnap(value + step));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(clampAndSnap(value - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    }
  };

  const handleDoubleClick = () => {
    if (disabled || defaultValue === undefined) return;
    onChange(clampAndSnap(defaultValue));
  };

  const displayVal = unit === 'Hz' && value >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${value}`;

  return (
    <div className={`flex flex-col items-center select-none ${disabled ? 'opacity-45' : ''}`}>
      <div
        ref={knobRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        onDoubleClick={handleDoubleClick}
        title="Drag up/down or scroll to adjust. Double-click to reset."
        className={`relative w-28 h-28 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9bc708] ${
          disabled ? 'cursor-not-allowed' : 'cursor-ns-resize'
        }`}
      >
        <svg viewBox="0 0 112 112" className="w-28 h-28 absolute inset-0 pointer-events-none">
          {Array.from({ length: DOT_COUNT }).map((_, i) => {
            const dotRatio = i / (DOT_COUNT - 1);
            const dotDeg = START_ANGLE + dotRatio * (END_ANGLE - START_ANGLE) - 90;
            const rad = (dotDeg * Math.PI) / 180;
            const cx = 56 + Math.cos(rad) * 44;
            const cy = 56 + Math.sin(rad) * 44;
            const isActive = i < litDots;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={isActive ? 2.6 : 2.1}
                fill={isActive && !disabled ? '#9bc708' : '#4a4c54'}
              />
            );
          })}
        </svg>

        <div
          className="knob-cap relative w-16 h-16 rounded-full border border-[#121316] transition-transform duration-75 ease-out"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <div
            className={`absolute left-1/2 top-1.5 -translate-x-1/2 w-[3.5px] h-5 rounded-full ${
              disabled ? 'bg-[#6e717a]' : 'bg-[#a6d40a]'
            }`}
          />
          <div className="absolute inset-2 rounded-full border border-white/[0.04]" />
        </div>
      </div>

      <span className="mt-1 text-[12px] font-semibold tracking-[0.06em] text-[#d7d9df] font-display uppercase">
        {label}
      </span>

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => onChange(clampAndSnap(value - step))}
          aria-label={`Decrease ${label}`}
          className="w-6 h-6 flex items-center justify-center rounded text-[#9fa3ad] hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5 fill-current" />
        </button>

        <span className="min-w-[44px] text-center text-sm font-mono font-medium text-[#f2f3f5] tabular-nums">
          {displayVal}
          {unit && unit !== 'Hz' ? <span className="text-[11px] text-[#989ca6] ml-0.5">{unit}</span> : null}
          {unit === 'Hz' && value < 1000 ? <span className="text-[10px] text-[#989ca6] ml-0.5">Hz</span> : null}
        </span>

        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => onChange(clampAndSnap(value + step))}
          aria-label={`Increase ${label}`}
          className="w-6 h-6 flex items-center justify-center rounded text-[#9fa3ad] hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5 fill-current" />
        </button>
      </div>
    </div>
  );
};
