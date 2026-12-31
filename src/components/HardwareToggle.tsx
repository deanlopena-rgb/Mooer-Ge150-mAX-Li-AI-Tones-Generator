import React from 'react';

interface HardwareToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  size?: 'sm' | 'md';
}

export const HardwareToggle: React.FC<HardwareToggleProps> = ({
  checked,
  onChange,
  label,
  size = 'md',
}) => {
  const trackClass = size === 'sm' ? 'w-7 h-3.5' : 'w-10 h-5';
  const thumbClass = size === 'sm' ? 'w-2.5 h-2.5' : 'w-4 h-4';
  const shiftClass = size === 'sm' ? (checked ? 'translate-x-3.5' : 'translate-x-0.5') : checked ? 'translate-x-5' : 'translate-x-0.5';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? 'Toggle switch'}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center shrink-0 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9bc708] cursor-pointer ${trackClass} ${
        checked ? 'bg-[#9bc708]' : 'bg-[#45474f]'
      }`}
    >
      <span
        className={`inline-block rounded-full bg-[#e9eaee] shadow-sm transition-transform duration-150 ease-out ${thumbClass} ${shiftClass}`}
      />
    </button>
  );
};
