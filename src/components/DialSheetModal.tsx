import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { MOOER_MODULES, getModelByIndex } from '../data/mooerCatalog';
import type { PresetPatch } from '../types/ge150';

interface DialSheetModalProps {
  patch: PresetPatch;
  onClose: () => void;
  onExportJson: () => void;
}

export const DialSheetModal: React.FC<DialSheetModalProps> = ({
  patch,
  onClose,
  onExportJson,
}) => {
  const [copied, setCopied] = useState(false);

  const buildPlainTextSheet = () => {
    const lines = [
      `MOOER GE150 MAX LI — ${patch.slotCode} ${patch.name}`,
      `Tempo: ${patch.bpm} BPM | Rhythm Vol: ${patch.rhythmVol} | CAB-L: ${patch.cabL ? 'ON' : 'OFF'} | CAB-R: ${patch.cabR ? 'ON' : 'OFF'} | EXP: ${patch.expTarget}`,
      '',
    ];
    for (const mod of MOOER_MODULES) {
      const state = patch.modules[mod.key];
      const model = getModelByIndex(mod.key, state.modelIndex);
      if (!state.enabled) {
        lines.push(`[${mod.shortLabel}] BYPASS`);
      } else {
        const paramLine = model.params
          .map((p) => {
            const v = state.params[p.key] ?? p.defaultValue;
            return `${p.label}: ${v}${p.unit || ''}`;
          })
          .join('  |  ');
        const subSuffix =
          mod.key === 'delay' && state.subdivision && state.subdivision !== 'FREE'
            ? `  |  SUB: ${state.subdivision}`
            : '';
        lines.push(`[${mod.shortLabel}] ON — ${model.code} (${model.basedOn})`);
        lines.push(`   ${paramLine}${subSuffix}`);
      }
    }
    if (patch.aiNotes?.guitarAdvice) {
      lines.push('', `Guitar Tip: ${patch.aiNotes.guitarAdvice}`);
    }
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSheet());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Physical Pedal Dial Sheet"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-[#222328] border border-[#3f424b] rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#2a2b31] border-b border-[#383a42]">
          <div>
            <h2 className="text-base font-display font-bold tracking-[0.04em] text-[#f0f1f4] uppercase">
              Pedal Dial Sheet — {patch.slotCode} {patch.name}
            </h2>
            <p className="text-xs text-[#9fa3ae] mt-0.5 tabular-nums">
              {patch.bpm} BPM · CAB-L {patch.cabL ? 'ON' : 'OFF'} · CAB-R {patch.cabR ? 'ON' : 'OFF'} · EXP {patch.expTarget}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#35373f] hover:bg-[#434650] text-xs font-medium text-[#eceef2] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#9bc708]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#9bc708] hover:bg-[#addc0e] text-[#141517] text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dial sheet"
              className="p-1.5 rounded text-[#9fa3ae] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="border border-[#34363e] rounded overflow-hidden divide-y divide-[#30323a]">
            {MOOER_MODULES.map((mod) => {
              const state = patch.modules[mod.key];
              const model = getModelByIndex(mod.key, state.modelIndex);
              return (
                <div
                  key={mod.key}
                  className="px-4 py-3 bg-[#1a1b1f] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
                >
                  <div className="w-24 shrink-0 flex items-center justify-between sm:block">
                    <span className="text-xs font-display font-bold tracking-[0.04em] text-[#d6d9e0]">
                      {mod.shortLabel}
                    </span>
                    <span
                      className={`text-[10px] font-mono sm:block mt-0.5 ${
                        state.enabled ? 'text-[#9bc708]' : 'text-[#6e727c]'
                      }`}
                    >
                      {state.enabled ? 'ACTIVE' : 'BYPASS'}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    {state.enabled ? (
                      <>
                        <div className="text-xs font-mono font-semibold text-[#f1f2f5]">
                          {model.code}{' '}
                          <span className="font-sans font-normal text-[#8e929e]">
                            ({model.basedOn})
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#cfd3dc]">
                          {model.params.map((p) => (
                            <span key={p.key}>
                              <span className="text-[#8e929e]">{p.label}:</span>{' '}
                              <span className="text-[#e9ebf0] font-semibold">
                                {state.params[p.key] ?? p.defaultValue}
                                {p.unit || ''}
                              </span>
                            </span>
                          ))}
                          {mod.key === 'delay' && state.subdivision && state.subdivision !== 'FREE' && (
                            <span>
                              <span className="text-[#8e929e]">SUB:</span>{' '}
                              <span className="text-[#9bc708] font-semibold">{state.subdivision}</span>
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-[#6f737d]">Turn module off on pedal</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {patch.aiNotes?.guitarAdvice && (
            <div className="mt-4 text-xs text-[#cfd2da] leading-relaxed">
              <span className="text-[#9bc708] font-semibold mr-1.5">Guitar Knob Tip:</span>
              {patch.aiNotes.guitarAdvice}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
