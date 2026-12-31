export type DelaySubdivision =
  | 'FREE'
  | '1/4'
  | '1/4T'
  | '1/4D'
  | '1/8'
  | '1/8T'
  | '1/8D'
  | '1/16';

export interface SubdivisionOption {
  id: DelaySubdivision;
  label: string;
  multiplier: number | null; // relative to quarter note
  description: string;
}

export const DELAY_SUBDIVISIONS: SubdivisionOption[] = [
  { id: 'FREE', label: 'FREE', multiplier: null, description: 'Manual milliseconds' },
  { id: '1/4', label: '1/4', multiplier: 1, description: 'Quarter note' },
  { id: '1/4T', label: '1/4T', multiplier: 2 / 3, description: 'Quarter triplet' },
  { id: '1/4D', label: '1/4D', multiplier: 1.5, description: 'Dotted quarter' },
  { id: '1/8', label: '1/8', multiplier: 0.5, description: 'Eighth note' },
  { id: '1/8T', label: '1/8T', multiplier: 1 / 3, description: 'Eighth triplet' },
  { id: '1/8D', label: '1/8D', multiplier: 0.75, description: 'Dotted eighth' },
  { id: '1/16', label: '1/16', multiplier: 0.25, description: 'Sixteenth note' },
];

export function isValidSubdivision(val: unknown): val is DelaySubdivision {
  return DELAY_SUBDIVISIONS.some((s) => s.id === val);
}

export function calcSubdivisionMs(
  bpm: number,
  subdivision: DelaySubdivision,
  min = 40,
  max = 1800
): number | null {
  const opt = DELAY_SUBDIVISIONS.find((s) => s.id === subdivision);
  if (!opt || opt.multiplier === null) return null;
  const safeBpm = Math.max(40, Math.min(240, bpm));
  const quarterMs = 60000 / safeBpm;
  const raw = quarterMs * opt.multiplier;
  const clamped = Math.max(min, Math.min(max, raw));
  return Math.round(clamped);
}
