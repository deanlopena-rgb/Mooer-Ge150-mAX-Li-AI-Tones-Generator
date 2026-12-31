import React, { useMemo, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { MODULE_MAP, getModelByIndex } from '../data/mooerCatalog';
import type { ModuleKey, PatchModules } from '../types/ge150';
import type { AuditionRiffType } from '../utils/toneEngine';
import {
  DELAY_SUBDIVISIONS,
  type DelaySubdivision,
  isValidSubdivision,
} from '../utils/delaySubdivision';
import { RotaryKnob } from './RotaryKnob';
import { EqSlider } from './EqSlider';
import { HardwareToggle } from './HardwareToggle';

interface ModuleInspectorProps {
  modules: PatchModules;
  selectedModule: ModuleKey;
  bpm: number;
  aiReason?: string;
  isPlaying: boolean;
  riffType: AuditionRiffType;
  onRiffTypeChange: (riff: AuditionRiffType) => void;
  onTogglePlay: () => void;
  onToggleModuleEnabled: (key: ModuleKey, enabled: boolean) => void;
  onSelectModel: (key: ModuleKey, modelIndex: number) => void;
  onChangeParam: (key: ModuleKey, paramKey: string, value: number) => void;
  onSetDelaySubdivision: (subdivision: DelaySubdivision) => void;
  onTapTempo: () => void;
}

const RIFF_OPTIONS: Array<{ id: AuditionRiffType; label: string }> = [
  { id: 'clean', label: 'Clean Chords' },
  { id: 'blues', label: 'Blues Lead' },
  { id: 'rock', label: 'Rock Riff' },
  { id: 'metal', label: 'Metal Chug' },
  { id: 'ambient', label: 'Ambient Swell' },
];

export const ModuleInspector: React.FC<ModuleInspectorProps> = ({
  modules,
  selectedModule,
  bpm,
  aiReason,
  isPlaying,
  riffType,
  onRiffTypeChange,
  onTogglePlay,
  onToggleModuleEnabled,
  onSelectModel,
  onChangeParam,
  onSetDelaySubdivision,
  onTapTempo,
}) => {
  const [modelSearch, setModelSearch] = useState('');
  const modDef = MODULE_MAP[selectedModule];
  const modState = modules[selectedModule];
  const activeModel = getModelByIndex(selectedModule, modState.modelIndex);

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return modDef.models;
    return modDef.models.filter(
      (m) =>
        m.code.toLowerCase().includes(q) ||
        m.basedOn.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  }, [modDef.models, modelSearch]);

  const knobParams = activeModel.params.filter((p) => p.control !== 'slider');
  const sliderParams = activeModel.params.filter((p) => p.control === 'slider');

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#26272b] border border-[#3a3c43] rounded-md overflow-hidden">
      {/* Header Row matching screenshot */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#34363c] bg-[#2a2b30]">
        <div className="flex items-center gap-6 min-w-[210px]">
          <h2 className="text-[15px] font-display font-bold tracking-[0.04em] text-[#e6e7ec] uppercase">
            {modDef.title}
          </h2>
          <HardwareToggle
            checked={modState.enabled}
            onChange={(val) => onToggleModuleEnabled(selectedModule, val)}
            label={`Enable ${modDef.title}`}
          />
          <span className="text-xs font-mono text-[#9ea2ac]">
            {modState.enabled ? 'ON' : 'BYPASS'}
          </span>
        </div>

        <div className="flex-1 flex flex-wrap items-center justify-between gap-3 min-w-[240px]">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-sm font-display font-bold tracking-[0.05em] text-[#f0f1f4] uppercase whitespace-nowrap">
              {modDef.title} - {activeModel.code}
            </span>
            <span className="hidden lg:inline text-xs text-[#9fa3ae] truncate">
              · {activeModel.basedOn}
            </span>
          </div>

          {/* Live Web Audio Audition Control */}
          <div className="flex items-center gap-2 shrink-0">
            <Volume2 className="w-3.5 h-3.5 text-[#8f939e]" aria-hidden="true" />
            <select
              aria-label="Preview guitar riff style"
              value={riffType}
              onChange={(e) => onRiffTypeChange(e.target.value as AuditionRiffType)}
              className="bg-[#1b1c20] border border-[#3e4047] rounded px-2 py-1 text-xs text-[#dcdfe6] focus-visible:outline-2 focus-visible:outline-[#9bc708]"
            >
              {RIFF_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-[#b2df16] text-[#141517]'
                  : 'bg-[#35373e] text-[#f0f1f4] hover:bg-[#444750]'
              }`}
            >
              {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              {isPlaying ? 'Stop' : 'Preview'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Deck */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        {/* Model Selection Scroll List */}
        <div className="w-full md:w-[238px] shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-[#34363c] bg-[#1a1b1f] max-h-[220px] md:max-h-none">
          {modDef.models.length > 12 && (
            <div className="p-2 border-b border-[#2b2c32]">
              <input
                type="text"
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
                placeholder={`Filter ${modDef.models.length} models...`}
                className="w-full bg-[#121316] border border-[#32343b] rounded px-2.5 py-1.5 text-xs text-[#e5e7ec] placeholder-[#6c707a] focus-visible:outline-2 focus-visible:outline-[#9bc708]"
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto py-1">
            {filteredModels.map((model) => {
              const isActive = model.index === modState.modelIndex;
              return (
                <button
                  key={model.index}
                  type="button"
                  onClick={() => onSelectModel(selectedModule, model.index)}
                  className={`w-full text-left px-3.5 py-2 text-[12px] font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-[#9bc708] text-[#141517] font-semibold'
                      : 'text-[#d1d4dc] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate font-mono">{model.code}</span>
                </button>
              );
            })}
            {filteredModels.length === 0 && (
              <div className="px-4 py-6 text-xs text-[#7c808b] text-center">No models match “{modelSearch}”.</div>
            )}
          </div>
        </div>

        {/* Rotary Knob & Slider Parameter Field */}
        <div className="flex-1 flex flex-col justify-between p-6 md:p-8 overflow-y-auto bg-[#26272b]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9fa3ae] mb-5">
              <span>{activeModel.category}</span>
              <span aria-hidden="true">·</span>
              <span>Based on {activeModel.basedOn}</span>
              <span aria-hidden="true">·</span>
              <span>{activeModel.character}</span>
            </div>

            {selectedModule === 'delay' && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-[#1a1b1f] border border-[#353740]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-display font-bold tracking-[0.06em] text-[#cfd2da] uppercase mr-1">
                    Sub / Sync
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {DELAY_SUBDIVISIONS.map((sub) => {
                      const activeSub = isValidSubdivision(modState.subdivision)
                        ? modState.subdivision
                        : 'FREE';
                      const isActive = activeSub === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          disabled={!modState.enabled}
                          title={sub.description}
                          onClick={() => onSetDelaySubdivision(sub.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isActive
                              ? 'bg-[#9bc708] text-[#141517]'
                              : 'bg-[#26282e] text-[#cfd2da] hover:bg-[#353841] hover:text-white'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] font-mono text-[#9ea2ac] tabular-nums">
                    {bpm} BPM · {modState.params.time ?? 380}ms
                  </span>
                  <button
                    type="button"
                    disabled={!modState.enabled}
                    onClick={onTapTempo}
                    title="Click repeatedly on the beat to set tempo"
                    className="px-3 py-1 rounded bg-[#2d2f37] hover:bg-[#3c3f4a] border border-[#454852] text-[11px] font-display font-bold tracking-[0.05em] text-[#e8eaef] uppercase cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Tap
                  </button>
                </div>
              </div>
            )}

            {sliderParams.length > 0 && (
              <div className="flex flex-wrap items-end justify-center gap-6 md:gap-10 py-3">
                {sliderParams.map((param) => (
                  <EqSlider
                    key={param.key}
                    label={param.label}
                    value={modState.params[param.key] ?? param.defaultValue}
                    min={param.min}
                    max={param.max}
                    disabled={!modState.enabled}
                    onChange={(nextVal) => onChangeParam(selectedModule, param.key, nextVal)}
                  />
                ))}
                {knobParams.map((param) => (
                  <div key={param.key} className="ml-2">
                    <RotaryKnob
                      label={param.label}
                      value={modState.params[param.key] ?? param.defaultValue}
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      unit={param.unit}
                      defaultValue={param.defaultValue}
                      disabled={!modState.enabled}
                      onChange={(nextVal) => onChangeParam(selectedModule, param.key, nextVal)}
                    />
                  </div>
                ))}
              </div>
            )}

            {sliderParams.length === 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 justify-items-center py-4 max-w-[820px] mx-auto">
                {knobParams.map((param) => (
                  <RotaryKnob
                    key={param.key}
                    label={param.label}
                    value={modState.params[param.key] ?? param.defaultValue}
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    unit={param.unit}
                    defaultValue={param.defaultValue}
                    disabled={!modState.enabled}
                    onChange={(nextVal) => onChangeParam(selectedModule, param.key, nextVal)}
                  />
                ))}
              </div>
            )}
          </div>

          {aiReason && (
            <div className="mt-8 pt-4 border-t border-[#363840] text-xs text-[#c7cbd5] leading-relaxed">
              <span className="text-[#9bc708] font-semibold mr-2">AI Dial Note:</span>
              {aiReason}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
