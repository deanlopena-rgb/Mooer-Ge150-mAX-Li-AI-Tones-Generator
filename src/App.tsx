import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FileCode2,
  FolderOpen,
  RefreshCw,
  Save,
  Trash2,
  Wand2,
} from 'lucide-react';
import { DEFAULT_ACTIVE_PRESET_ID, FACTORY_PRESETS } from './data/factoryPresets';
import { clampModuleParams, getDefaultParamsForModel } from './data/mooerCatalog';
import type { ModuleKey, PresetPatch, ToneMatchResponse } from './types/ge150';
import {
  type AuditionRiffType,
  playToneAudition,
  stopToneAudition,
  suggestRiffFromModules,
} from './utils/toneEngine';
import {
  type DelaySubdivision,
  calcSubdivisionMs,
  isValidSubdivision,
} from './utils/delaySubdivision';
import { HardwareToggle } from './components/HardwareToggle';
import { SignalChainBar } from './components/SignalChainBar';
import { ModuleInspector } from './components/ModuleInspector';
import { ToneMatchPanel } from './components/ToneMatchPanel';
import { DialSheetModal } from './components/DialSheetModal';
import { SplashScreen } from './components/SplashScreen';
import { MoFileInspectorModal } from './components/MoFileInspectorModal';

const STORAGE_KEY_USER_PATCHES = 'ge150max_computer_patches_v1';

const EXP_TARGETS = ['AMP - MST', 'AMP - GAIN', 'WAH - POS', 'DLY - MIX', 'REV - MIX', 'MOD - DEPTH'];

function loadComputerPatches(): PresetPatch[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_USER_PATCHES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PresetPatch[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [computerPatches, setComputerPatches] = useState<PresetPatch[]>(() => loadComputerPatches());
  const [activePatchId, setActivePatchId] = useState<string>(DEFAULT_ACTIVE_PRESET_ID);
  const [workingPatch, setWorkingPatch] = useState<PresetPatch>(() => {
    const initial =
      FACTORY_PRESETS.find((p) => p.id === DEFAULT_ACTIVE_PRESET_ID) ?? FACTORY_PRESETS[0];
    return structuredClone(initial);
  });
  const [dirty, setDirty] = useState(false);

  const [selectedModule, setSelectedModule] = useState<ModuleKey>('fxComp');
  const [activeView, setActiveView] = useState<'editor' | 'ai-match'>('editor');
  const [presetSearch, setPresetSearch] = useState('');
  const [showDialSheet, setShowDialSheet] = useState(false);
  const [showMoInspector, setShowMoInspector] = useState(false);
  const [showRhythmPopover, setShowRhythmPopover] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [lastAiResult, setLastAiResult] = useState<ToneMatchResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [riffType, setRiffType] = useState<AuditionRiffType>('rock');

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_USER_PATCHES, JSON.stringify(computerPatches));
    } catch {
      // ignore quota errors
    }
  }, [computerPatches]);

  useEffect(() => {
    return () => {
      stopToneAudition();
    };
  }, []);

  const allPresets = useMemo(
    () => [...FACTORY_PRESETS, ...computerPatches],
    [computerPatches]
  );

  const filteredFactoryPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    if (!q) return FACTORY_PRESETS;
    return FACTORY_PRESETS.filter(
      (p) =>
        p.slotCode.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.genre ?? '').toLowerCase().includes(q)
    );
  }, [presetSearch]);

  const loadPatch = (patch: PresetPatch) => {
    stopToneAudition();
    setIsPlaying(false);
    setActivePatchId(patch.id);
    const cloned = structuredClone(patch);
    setWorkingPatch(cloned);
    setDirty(false);
    setRiffType(suggestRiffFromModules(cloned.modules));
  };

  const stepPatch = (delta: number) => {
    const idx = allPresets.findIndex((p) => p.id === activePatchId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + allPresets.length) % allPresets.length;
    loadPatch(allPresets[nextIdx]);
  };

  const updateWorking = (updater: (prev: PresetPatch) => PresetPatch) => {
    setWorkingPatch((prev) => updater(prev));
    setDirty(true);
  };

  const handleToggleModule = (key: ModuleKey, enabled?: boolean) => {
    updateWorking((prev) => {
      const nextEnabled = enabled !== undefined ? enabled : !prev.modules[key].enabled;
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [key]: { ...prev.modules[key], enabled: nextEnabled },
        },
      };
    });
  };

  const handleSelectModel = (key: ModuleKey, modelIndex: number) => {
    updateWorking((prev) => {
      const nextParams = getDefaultParamsForModel(key, modelIndex);
      let nextSub = prev.modules[key].subdivision;
      if (key === 'delay' && isValidSubdivision(nextSub) && nextSub !== 'FREE') {
        const syncedMs = calcSubdivisionMs(prev.bpm, nextSub, 40, modelIndex === 2 ? 1200 : 1800);
        if (syncedMs !== null) {
          nextParams.time = syncedMs;
          if (modelIndex === 9) {
            const quarterMs = calcSubdivisionMs(prev.bpm, '1/4', 40, 1800);
            if (quarterMs !== null) nextParams.timeB = quarterMs;
          }
        }
      } else if (key === 'delay') {
        nextSub = 'FREE';
      }
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [key]: {
            ...prev.modules[key],
            modelIndex,
            params: nextParams,
            ...(key === 'delay' ? { subdivision: nextSub } : {}),
          },
        },
      };
    });
  };

  const handleChangeParam = (key: ModuleKey, paramKey: string, value: number) => {
    updateWorking((prev) => ({
      ...prev,
      modules: {
        ...prev.modules,
        [key]: {
          ...prev.modules[key],
          ...(key === 'delay' && (paramKey === 'time' || paramKey === 'timeB')
            ? { subdivision: 'FREE' }
            : {}),
          params: {
            ...prev.modules[key].params,
            [paramKey]: value,
          },
        },
      },
    }));
  };

  const applyBpmWithDelaySync = (prev: PresetPatch, nextBpm: number): PresetPatch => {
    const safeBpm = Math.max(40, Math.min(240, Math.round(nextBpm)));
    const delayMod = prev.modules.delay;
    const activeSub = delayMod.subdivision;
    if (isValidSubdivision(activeSub) && activeSub !== 'FREE') {
      const maxMs = delayMod.modelIndex === 2 ? 1200 : 1800;
      const synced = calcSubdivisionMs(safeBpm, activeSub, 40, maxMs);
      if (synced !== null) {
        const nextDelayParams: Record<string, number> = { ...delayMod.params, time: synced };
        if (delayMod.modelIndex === 9) {
          const quarterMs = calcSubdivisionMs(safeBpm, '1/4', 40, 1800);
          if (quarterMs !== null) nextDelayParams.timeB = quarterMs;
        }
        return {
          ...prev,
          bpm: safeBpm,
          modules: {
            ...prev.modules,
            delay: { ...delayMod, params: nextDelayParams },
          },
        };
      }
    }
    return { ...prev, bpm: safeBpm };
  };

  const handleSetDelaySubdivision = (subdivision: DelaySubdivision) => {
    updateWorking((prev) => {
      const delayMod = prev.modules.delay;
      const maxMs = delayMod.modelIndex === 2 ? 1200 : 1800;
      const synced = calcSubdivisionMs(prev.bpm, subdivision, 40, maxMs);
      const nextParams = { ...delayMod.params };
      if (synced !== null) {
        nextParams.time = synced;
        if (delayMod.modelIndex === 9) {
          const quarterMs = calcSubdivisionMs(prev.bpm, '1/4', 40, 1800);
          if (quarterMs !== null) nextParams.timeB = quarterMs;
        }
      }
      return {
        ...prev,
        modules: {
          ...prev.modules,
          delay: {
            ...delayMod,
            subdivision,
            params: nextParams,
          },
        },
      };
    });
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    if (recent.length > 5) recent.shift();
    tapTimesRef.current = recent;
    if (recent.length >= 2) {
      let total = 0;
      for (let i = 1; i < recent.length; i++) {
        total += recent[i] - recent[i - 1];
      }
      const avgMs = total / (recent.length - 1);
      const nextBpm = Math.max(40, Math.min(240, Math.round(60000 / avgMs)));
      updateWorking((prev) => applyBpmWithDelaySync(prev, nextBpm));
    }
  };

  const handleSaveToComputer = () => {
    const existsInComputer = computerPatches.some((p) => p.id === workingPatch.id);
    if (existsInComputer) {
      setComputerPatches((prev) =>
        prev.map((p) => (p.id === workingPatch.id ? structuredClone(workingPatch) : p))
      );
      setDirty(false);
      showToast(`Updated "${workingPatch.name}" in Computer bank`);
      return;
    }

    const nextSlotNum = computerPatches.length + 1;
    const slotCode = `U${String(nextSlotNum).padStart(2, '0')}`;
    const newPatch: PresetPatch = {
      ...structuredClone(workingPatch),
      id: `user-${Date.now()}`,
      slotCode,
      bank: 'COMPUTER',
      source: workingPatch.source === 'factory' ? 'user' : workingPatch.source ?? 'user',
      createdAt: new Date().toISOString(),
    };
    setComputerPatches((prev) => [newPatch, ...prev]);
    setActivePatchId(newPatch.id);
    setWorkingPatch(structuredClone(newPatch));
    setDirty(false);
    showToast(`Saved "${newPatch.name}" to ${slotCode} in Computer bank`);
  };

  const handleDeleteComputerPatch = (id: string, name: string) => {
    setComputerPatches((prev) => prev.filter((p) => p.id !== id));
    if (activePatchId === id) {
      loadPatch(FACTORY_PRESETS[0]);
    }
    showToast(`Removed "${name}" from Computer bank`);
  };

  const handleExportPatch = () => {
    const blob = new Blob([JSON.stringify(workingPatch, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workingPatch.name.replace(/[^a-z0-9_-]+/gi, '_')}_ge150max.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${workingPatch.name}.json`);
  };

  const handleImportJson = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<PresetPatch>;
      if (!parsed.modules || typeof parsed.modules !== 'object') {
        throw new Error('Missing signal-chain modules in patch file.');
      }
      const keys: ModuleKey[] = ['fxComp', 'dsOd', 'amp', 'cab', 'nsGate', 'eq', 'mod', 'delay', 'reverb'];
      const cleanModules = {} as PresetPatch['modules'];
      for (const k of keys) {
        const raw = parsed.modules[k];
        const sanitized = clampModuleParams(
          k,
          Number(raw?.modelIndex) || 1,
          raw?.params && typeof raw.params === 'object' ? (raw.params as Record<string, unknown>) : {}
        );
        cleanModules[k] = {
          enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : k === 'amp' || k === 'cab',
          modelIndex: sanitized.modelIndex,
          params: sanitized.params,
        };
      }
      const imported: PresetPatch = {
        id: `user-${Date.now()}`,
        slotCode: `U${String(computerPatches.length + 1).padStart(2, '0')}`,
        name: String(parsed.name || file.name.replace(/\.json$/i, '')).slice(0, 16),
        bank: 'COMPUTER',
        genre: parsed.genre || 'Imported',
        source: 'user',
        createdAt: new Date().toISOString(),
        bpm: Number.isFinite(Number(parsed.bpm)) ? Math.max(40, Math.min(240, Math.round(Number(parsed.bpm)))) : 120,
        rhythmVol: Number.isFinite(Number(parsed.rhythmVol)) ? Math.max(0, Math.min(10, Math.round(Number(parsed.rhythmVol)))) : 5,
        cabL: typeof parsed.cabL === 'boolean' ? parsed.cabL : true,
        cabR: typeof parsed.cabR === 'boolean' ? parsed.cabR : true,
        expTarget: typeof parsed.expTarget === 'string' ? parsed.expTarget.slice(0, 20) : 'AMP - MST',
        modules: cleanModules,
        aiNotes: parsed.aiNotes,
      };
      setComputerPatches((prev) => [imported, ...prev]);
      loadPatch(imported);
      showToast(`Imported "${imported.name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid patch JSON file');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleApplyGeneratedPatch = (
    result: ToneMatchResponse,
    source: 'ai-audio' | 'ai-video' | 'ai-prompt',
    sourceName?: string
  ) => {
    const slotCode = `AI${String(computerPatches.length + 1).padStart(2, '0')}`;
    const aiPatch: PresetPatch = {
      id: `ai-${Date.now()}`,
      slotCode,
      name: result.patchName,
      bank: 'COMPUTER',
      genre: result.genre,
      source,
      sourceName,
      createdAt: new Date().toISOString(),
      bpm: result.bpm,
      rhythmVol: 5,
      cabL: result.cabL,
      cabR: result.cabR,
      expTarget: result.expTarget,
      modules: result.modules,
      aiNotes: result.analysis,
    };

    setLastAiResult(result);
    setComputerPatches((prev) => [aiPatch, ...prev]);
    setActivePatchId(aiPatch.id);
    setWorkingPatch(structuredClone(aiPatch));
    setDirty(false);
    setRiffType(suggestRiffFromModules(aiPatch.modules));
    setSelectedModule('amp');
    showToast(`Generated & saved "${aiPatch.name}" (${slotCode})`);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopToneAudition();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playToneAudition(
        workingPatch.modules,
        riffType,
        workingPatch.cabL || workingPatch.cabR,
        () => setIsPlaying(false)
      );
    }
  };

  const cycleExpTarget = () => {
    const idx = EXP_TARGETS.indexOf(workingPatch.expTarget);
    const next = EXP_TARGETS[(idx + 1) % EXP_TARGETS.length];
    updateWorking((prev) => ({ ...prev, expTarget: next }));
  };

  const activeAiReason = workingPatch.aiNotes?.moduleBreakdown.find(
    (b) => b.module === selectedModule
  )?.reason;

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#1b1c20] text-[#e8eaef] overflow-hidden">
      {/* Slim Top Hardware Title Strip */}
      <div className="h-7 px-3.5 flex items-center justify-between bg-[#141518] border-b border-[#2a2c33] text-[11px] font-display tracking-[0.08em] text-[#a7abb5] shrink-0">
        <span className="font-semibold text-[#d2d5dc] whitespace-nowrap">GE150 MAX</span>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-[#7d818c] whitespace-nowrap">
            Mooer GE150 Max Li Studio & AI Tone Matcher
          </span>
          <button
            type="button"
            onClick={() => setShowSplash(true)}
            className="text-[11px] text-[#9fa3ae] hover:text-[#9bc708] transition-colors cursor-pointer whitespace-nowrap"
          >
            Replay Intro
          </button>
        </div>
      </div>

      {/* Main Hardware Control Toolbar (matching screenshot) */}
      <header className="hardware-bezel flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#34363d] shrink-0 z-20">
        {/* Left: Preset Stepper + Save */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="hardware-lcd flex items-center rounded border border-[#3d3f47] h-10 px-1.5 min-w-[235px] sm:min-w-[280px]">
            <button
              type="button"
              onClick={() => stepPatch(-1)}
              aria-label="Previous patch"
              className="w-7 h-7 flex items-center justify-center rounded text-[#cfd2da] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4 fill-current" />
            </button>

            <input
              type="text"
              maxLength={16}
              aria-label="Active preset name"
              value={workingPatch.name}
              onChange={(e) =>
                updateWorking((prev) => ({ ...prev, name: e.target.value }))
              }
              className="flex-1 min-w-0 bg-transparent text-center font-display text-[17px] font-bold tracking-[0.03em] text-[#f3f4f6] focus-visible:outline-none"
            />

            <button
              type="button"
              onClick={() => stepPatch(1)}
              aria-label="Next patch"
              className="w-7 h-7 flex items-center justify-center rounded text-[#cfd2da] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4 fill-current" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveToComputer}
            title="Save patch to Computer bank"
            aria-label="Save patch"
            className={`w-10 h-10 flex items-center justify-center rounded border transition-colors cursor-pointer shrink-0 ${
              dirty
                ? 'bg-[#9bc708] border-[#b2df16] text-[#141517]'
                : 'bg-[#25262b] border-[#3d3f47] text-[#dcdfe6] hover:bg-[#32343b]'
            }`}
          >
            <Save className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Rhythm / CAB Toggles / EXP / Mode Switch / Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* RHYTHM LCD readout */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRhythmPopover((v) => !v)}
              className="hardware-lcd h-10 px-3.5 rounded border border-[#3d3f47] flex items-center gap-4 text-left hover:border-[#5b5f6a] cursor-pointer"
            >
              <span className="text-[11px] font-display font-semibold tracking-[0.06em] text-[#e1e3e9]">
                RHYTHM
              </span>
              <div className="flex flex-col text-[10px] leading-tight font-mono tabular-nums text-[#cfd2da]">
                <span>BPM <strong className="text-white ml-1">{workingPatch.bpm}</strong></span>
                <span>VOL <strong className="text-white ml-1">{workingPatch.rhythmVol}</strong></span>
              </div>
            </button>

            {showRhythmPopover && (
              <div className="absolute right-0 mt-2 w-52 bg-[#232429] border border-[#444751] rounded-md shadow-xl p-3.5 z-40 space-y-3">
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-[#a7abb5]">BPM</span>
                    <span className="text-[#9bc708] tabular-nums">{workingPatch.bpm}</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={240}
                    value={workingPatch.bpm}
                    onChange={(e) =>
                      updateWorking((prev) => applyBpmWithDelaySync(prev, Number(e.target.value)))
                    }
                    className="w-full accent-[#9bc708]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-[#a7abb5]">Rhythm Vol</span>
                    <span className="text-[#9bc708] tabular-nums">{workingPatch.rhythmVol}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={workingPatch.rhythmVol}
                    onChange={(e) =>
                      updateWorking((prev) => ({ ...prev, rhythmVol: Number(e.target.value) }))
                    }
                    className="w-full accent-[#9bc708]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowRhythmPopover(false)}
                  className="w-full py-1 text-xs rounded bg-[#35373f] text-[#e5e7ec] hover:bg-[#444751] cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          {/* CAB-L / CAB-R hardware switches */}
          <div className="hidden lg:flex flex-col gap-1 px-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-display font-semibold tracking-[0.04em] text-[#cfd2da]">
              <span>CAB-L</span>
              <HardwareToggle
                size="sm"
                checked={workingPatch.cabL}
                label="Toggle Left Cab Sim"
                onChange={(val) => updateWorking((prev) => ({ ...prev, cabL: val }))}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] font-display font-semibold tracking-[0.04em] text-[#cfd2da]">
              <span>CAB-R</span>
              <HardwareToggle
                size="sm"
                checked={workingPatch.cabR}
                label="Toggle Right Cab Sim"
                onChange={(val) => updateWorking((prev) => ({ ...prev, cabR: val }))}
              />
            </div>
          </div>

          {/* EXP Pedal Target Selector */}
          <div className="hidden md:flex items-center hardware-lcd h-10 rounded border border-[#3d3f47] overflow-hidden">
            <span className="px-3 text-[11px] font-mono text-[#e1e3ea] whitespace-nowrap">
              EXP: {workingPatch.expTarget}
            </span>
            <button
              type="button"
              onClick={cycleExpTarget}
              title="Cycle Expression Pedal Target"
              className="h-full px-2.5 bg-[#363840] hover:bg-[#464953] text-[11px] font-display font-bold text-[#e8eaef] border-l border-[#454852] cursor-pointer"
            >
              EXP
            </button>
          </div>

          {/* Workspace View Mode Switch (Editor / AI Tone Match) */}
          <div className="flex items-center p-1 bg-[#16171a] border border-[#3a3c44] rounded-md">
            <button
              type="button"
              onClick={() => setActiveView('editor')}
              className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'editor'
                  ? 'bg-[#35373f] text-white'
                  : 'text-[#9a9ea8] hover:text-white'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ai-match')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'ai-match'
                  ? 'bg-[#9bc708] text-[#141517]'
                  : 'text-[#b5e01b] hover:text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              AI Match
            </button>
          </div>

          {/* Dial Sheet & Export */}
          <button
            type="button"
            onClick={() => setShowDialSheet(true)}
            title="View Printable Pedal Dial Sheet"
            aria-label="Open pedal dial sheet"
            className="w-10 h-10 flex items-center justify-center rounded bg-[#25262b] border border-[#3d3f47] text-[#dcdfe6] hover:bg-[#32343b] cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleExportPatch}
            title="Export active patch JSON"
            aria-label="Export patch JSON"
            className="w-10 h-10 flex items-center justify-center rounded bg-[#25262b] border border-[#3d3f47] text-[#dcdfe6] hover:bg-[#32343b] cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Two-Column Hardware Studio Body */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar: PRESET & COMPUTER Banks */}
        <aside className="w-full md:w-[258px] shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-[#31333a] bg-[#202125] p-2.5 gap-2.5 max-h-[220px] md:max-h-none overflow-hidden">
          {/* PRESET Bank */}
          <section className="flex flex-col flex-1 min-h-0 bg-[#17181c] border border-[#34363d] rounded overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#2b2c32] border-b border-[#3a3c44]">
              <h2 className="text-[11px] font-display font-bold tracking-[0.06em] text-[#e6e7ec] uppercase">
                PRESET
              </h2>
              <input
                type="text"
                value={presetSearch}
                onChange={(e) => setPresetSearch(e.target.value)}
                placeholder="Search"
                className="w-24 bg-[#18191d] border border-[#3f4149] rounded px-1.5 py-0.5 text-[11px] text-[#e5e7ec] placeholder-[#6c707a] focus-visible:outline-1 focus-visible:outline-[#9bc708]"
              />
            </div>

            <div className="flex-1 overflow-y-auto py-1">
              {filteredFactoryPresets.map((preset) => {
                const isActive = activePatchId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPatch(preset)}
                    className={`w-full text-left px-3 py-1.5 text-[12px] flex items-center gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#9bc708] text-[#141517] font-semibold'
                        : 'text-[#d6d9e0] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={`font-mono text-[11px] tabular-nums ${isActive ? 'text-[#1c2105]' : 'text-[#8c909b]'}`}>
                      {preset.slotCode}
                    </span>
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* COMPUTER Bank (User Saved & AI Cloned Patches) */}
          <section className="flex flex-col h-[170px] md:h-[235px] shrink-0 bg-[#17181c] border border-[#34363d] rounded overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#2b2c32] border-b border-[#3a3c44]">
              <h2 className="text-[11px] font-display font-bold tracking-[0.06em] text-[#e6e7ec] uppercase">
                COMPUTER
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowMoInspector(true)}
                  title="Inspect .mo or backup file structure"
                  aria-label="Inspect Mooer preset file"
                  className="p-1 rounded text-[#cfd2da] hover:text-[#9bc708] hover:bg-white/10 cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  title="Import patch JSON file"
                  aria-label="Import patch JSON"
                  className="p-1 rounded text-[#cfd2da] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setComputerPatches(loadComputerPatches())}
                  title="Refresh Computer bank"
                  aria-label="Refresh saved patches"
                  className="p-1 rounded text-[#cfd2da] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportJson(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>

            <div className="flex-1 overflow-y-auto py-1">
              {computerPatches.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <p className="text-[11px] text-[#7f838e]">
                    Saved edits and AI-cloned tones appear here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView('ai-match')}
                    className="mt-2.5 text-[11px] font-semibold text-[#9bc708] hover:underline cursor-pointer"
                  >
                    Clone a tone with AI
                  </button>
                </div>
              ) : (
                computerPatches.map((patch) => {
                  const isActive = activePatchId === patch.id;
                  return (
                    <div
                      key={patch.id}
                      className={`group flex items-center justify-between px-2.5 py-1.5 text-[12px] transition-colors ${
                        isActive
                          ? 'bg-[#9bc708] text-[#141517] font-semibold'
                          : 'text-[#d6d9e0] hover:bg-white/[0.06]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadPatch(patch)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className={`font-mono text-[10px] tabular-nums shrink-0 ${isActive ? 'text-[#1c2105]' : 'text-[#9bc708]'}`}>
                          {patch.slotCode}
                        </span>
                        <span className="truncate">{patch.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteComputerPatch(patch.id, patch.name)}
                        aria-label={`Delete ${patch.name}`}
                        className={`p-1 rounded opacity-0 group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer ${
                          isActive ? 'text-[#141517] hover:bg-black/15' : 'text-[#8e929d] hover:text-white'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </aside>

        {/* Right Main Hardware Viewport */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 px-4 pb-4 pt-2 bg-[#212226] overflow-hidden">
          <SignalChainBar
            modules={workingPatch.modules}
            selectedModule={selectedModule}
            onSelectModule={(key) => {
              setSelectedModule(key);
              if (activeView === 'ai-match') {
                setActiveView('editor');
              }
            }}
            onToggleModule={(key) => handleToggleModule(key)}
          />

          {activeView === 'editor' ? (
            <ModuleInspector
              modules={workingPatch.modules}
              selectedModule={selectedModule}
              bpm={workingPatch.bpm}
              aiReason={activeAiReason}
              isPlaying={isPlaying}
              riffType={riffType}
              onRiffTypeChange={setRiffType}
              onTogglePlay={handleTogglePlay}
              onToggleModuleEnabled={(key, enabled) => handleToggleModule(key, enabled)}
              onSelectModel={handleSelectModel}
              onChangeParam={handleChangeParam}
              onSetDelaySubdivision={handleSetDelaySubdivision}
              onTapTempo={handleTapTempo}
            />
          ) : (
            <ToneMatchPanel
              onApplyGeneratedPatch={handleApplyGeneratedPatch}
              lastResult={lastAiResult}
              onOpenEditor={() => setActiveView('editor')}
              onSelectModuleInEditor={(key) => {
                setSelectedModule(key);
                setActiveView('editor');
              }}
              isAuditionPlaying={isPlaying}
              onToggleAudition={handleTogglePlay}
            />
          )}
        </main>
      </div>

      {/* Physical Pedal Dial Sheet Modal */}
      {showDialSheet && (
        <DialSheetModal
          patch={workingPatch}
          onClose={() => setShowDialSheet(false)}
          onExportJson={handleExportPatch}
        />
      )}

      {/* Mooer .mo / Backup File Inspector Modal */}
      {showMoInspector && (
        <MoFileInspectorModal onClose={() => setShowMoInspector(false)} />
      )}

      {/* Startup Splash Screen */}
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded bg-[#141518] border border-[#9bc708]/70 text-xs font-medium text-[#f0f1f4] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
