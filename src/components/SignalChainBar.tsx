import React from 'react';
import { MOOER_MODULES } from '../data/mooerCatalog';
import type { ModuleKey, PatchModules } from '../types/ge150';

interface SignalChainBarProps {
  modules: PatchModules;
  selectedModule: ModuleKey;
  onSelectModule: (key: ModuleKey) => void;
  onToggleModule: (key: ModuleKey) => void;
}

function ModuleIcon({ moduleKey, className }: { moduleKey: ModuleKey; className?: string }) {
  const stroke = 'currentColor';
  switch (moduleKey) {
    case 'fxComp':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="8" height="8" rx="1" />
          <rect x="16" y="4" width="8" height="8" rx="1" />
          <rect x="4" y="16" width="8" height="8" rx="1" />
          <rect x="16" y="16" width="8" height="8" rx="1" />
        </svg>
      );
    case 'dsOd':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 14h4l2-6 3 12 3-14 3 14 2-6h7" />
        </svg>
      );
    case 'amp':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="7" width="22" height="15" rx="2" />
          <line x1="7" y1="12" x2="21" y2="12" />
          <circle cx="8" cy="17" r="1" fill={stroke} />
          <circle cx="12" cy="17" r="1" fill={stroke} />
          <circle cx="16" cy="17" r="1" fill={stroke} />
          <circle cx="20" cy="17" r="1" fill={stroke} />
        </svg>
      );
    case 'cab':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="20" height="20" rx="2" />
          <rect x="8" y="8" width="12" height="12" rx="1.5" />
          <circle cx="14" cy="14" r="2.2" />
        </svg>
      );
    case 'nsGate':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 22V6l8 2v16l-8-2z" />
          <path d="M15 8h6v14h-6" />
          <path d="M18 12l3 3-3 3" />
        </svg>
      );
    case 'eq':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <line x1="6" y1="5" x2="6" y2="23" />
          <line x1="11.3" y1="5" x2="11.3" y2="23" />
          <line x1="16.6" y1="5" x2="16.6" y2="23" />
          <line x1="22" y1="5" x2="22" y2="23" />
          <rect x="4.5" y="9" width="3" height="4" fill={stroke} />
          <rect x="9.8" y="14" width="3" height="4" fill={stroke} />
          <rect x="15.1" y="7" width="3" height="4" fill={stroke} />
          <rect x="20.5" y="12" width="3" height="4" fill={stroke} />
        </svg>
      );
    case 'mod':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 20l4-13 4 13 4-13 4 13 4-13 2 7" />
        </svg>
      );
    case 'delay':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 22V6h3v16h4V10h3v12h4v-8h3v8h3v-4" />
        </svg>
      );
    case 'reverb':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="20" height="20" rx="1.5" />
          <rect x="8" y="8" width="12" height="12" rx="1" />
          <rect x="12" y="12" width="4" height="4" />
        </svg>
      );
  }
}

export const SignalChainBar: React.FC<SignalChainBarProps> = ({
  modules,
  selectedModule,
  onSelectModule,
  onToggleModule,
}) => {
  return (
    <div className="relative w-full py-5 px-4 overflow-x-auto">
      <div className="relative flex items-center justify-between min-w-[740px] max-w-[980px] mx-auto">
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#555861] pointer-events-none"
        />

        {MOOER_MODULES.map((mod) => {
          const state = modules[mod.key];
          const isSelected = selectedModule === mod.key;
          const isEnabled = state.enabled;

          return (
            <button
              key={mod.key}
              type="button"
              onClick={() => onSelectModule(mod.key)}
              onDoubleClick={() => onToggleModule(mod.key)}
              title={`${mod.shortLabel}: ${isEnabled ? 'ON' : 'OFF'} (double-click to toggle)`}
              className={`group relative z-10 flex flex-col items-center justify-center w-[76px] h-[74px] rounded-md transition-all duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9bc708] ${
                isSelected
                  ? 'bg-[#25262a] border-2 border-[#9bc708] shadow-[0_0_0_1px_rgba(155,199,8,0.2)]'
                  : 'bg-[#232428] border border-[#3e4047] hover:border-[#6a6e7a]'
              }`}
            >
              <span
                className={`text-[10px] font-display font-bold tracking-[0.04em] leading-none mb-2 whitespace-nowrap ${
                  isEnabled ? 'text-[#9bc708]' : 'text-[#848893]'
                }`}
              >
                {mod.shortLabel}
              </span>
              <ModuleIcon
                moduleKey={mod.key}
                className={`w-7 h-7 transition-colors ${
                  isEnabled ? 'text-[#9bc708]' : 'text-[#737782] group-hover:text-[#989ca8]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
