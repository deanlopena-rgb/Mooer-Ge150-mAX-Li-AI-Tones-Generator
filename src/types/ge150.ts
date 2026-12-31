export type ModuleKey =
  | 'fxComp'
  | 'dsOd'
  | 'amp'
  | 'cab'
  | 'nsGate'
  | 'eq'
  | 'mod'
  | 'delay'
  | 'reverb';

export interface ParamDefinition {
  key: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  unit?: string;
  step?: number;
  control?: 'knob' | 'slider' | 'toggle';
  formatValue?: (val: number) => string;
}

export interface EffectModelDefinition {
  index: number; // 1-based hardware slot index
  code: string; // e.g. "07: YELLOW COMP"
  name: string;
  basedOn: string;
  category: string;
  character: string;
  params: ParamDefinition[];
}

export interface ModuleDefinition {
  key: ModuleKey;
  shortLabel: string;
  title: string;
  models: EffectModelDefinition[];
}

export interface ModuleState {
  enabled: boolean;
  modelIndex: number; // 1-based index into ModuleDefinition.models
  params: Record<string, number>;
  subdivision?: string; // e.g. 'FREE', '1/4', '1/4T', '1/4D', '1/8', '1/8T', '1/8D', '1/16'
}

export type PatchModules = Record<ModuleKey, ModuleState>;

export interface PresetPatch {
  id: string;
  slotCode: string; // e.g. "08A"
  name: string; // max 16 chars for hardware display
  bank: 'PRESET' | 'COMPUTER';
  genre?: string;
  source?: 'factory' | 'user' | 'ai-audio' | 'ai-video' | 'ai-prompt';
  sourceName?: string;
  createdAt?: string;
  bpm: number;
  rhythmVol: number;
  cabL: boolean;
  cabR: boolean;
  expTarget: string; // e.g. "AMP - MST"
  modules: PatchModules;
  aiNotes?: ToneMatchAnalysis;
}

export interface ToneMatchCharacteristics {
  gainStage: string;
  brightness: string;
  compression: string;
  ambience: string;
  pickAttack: string;
  eqCurve: string;
}

export interface ModuleRationale {
  module: ModuleKey;
  reason: string;
}

export interface ToneMatchAnalysis {
  toneSummary: string;
  estimatedBpm: number;
  referenceStyle: string;
  guitarAdvice: string;
  characteristics: ToneMatchCharacteristics;
  moduleBreakdown: ModuleRationale[];
}

export interface ToneMatchResponse {
  patchName: string;
  genre: string;
  bpm: number;
  cabL: boolean;
  cabR: boolean;
  expTarget: string;
  modules: PatchModules;
  analysis: ToneMatchAnalysis;
}

export type PickupType = 'Single Coil (Strat/Tele)' | 'Humbucker (LP/Superstrat)' | 'P-90' | 'Active High-Output (EMG/Fishman)';
export type PickupPosition = 'Bridge' | 'Bridge + Middle' | 'Middle' | 'Neck + Middle' | 'Neck';
