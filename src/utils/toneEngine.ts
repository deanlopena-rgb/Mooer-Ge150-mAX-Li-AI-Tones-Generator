import type { PatchModules } from '../types/ge150';

export type AuditionRiffType = 'clean' | 'blues' | 'rock' | 'metal' | 'ambient';

let sharedAudioCtx: AudioContext | null = null;
let stopCurrentTimer: number | null = null;
let activeMasterGain: GainNode | null = null;

function getAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const k = Math.max(0, amount) * 3.8;
  const samples = 44100;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; ++i) {
    const x = (i * 2) / samples - 1;
    if (k < 1) {
      curve[i] = x;
    } else {
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
  }
  return curve;
}

function makeReverbImpulse(ctx: AudioContext, decayPercent: number, tonePercent: number): AudioBuffer {
  const duration = Math.max(0.4, Math.min(4.2, 0.35 + (decayPercent / 100) * 3.6));
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  const brightness = 0.25 + (tonePercent / 100) * 0.75;

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const n = Math.random() * 2 - 1;
      last = last + brightness * (n - last);
      const env = Math.pow(1 - i / length, 2.2 + (100 - decayPercent) * 0.025);
      data[i] = last * env * 0.65;
    }
  }
  return impulse;
}

function createGuitarPluckBuffer(ctx: AudioContext, freq: number, durationSec: number, palmMute: boolean): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  const period = Math.max(8, Math.round(sampleRate / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) {
    // Rich pick transient harmonic excitation
    const noise = Math.random() * 2 - 1;
    const saw = (i / period) * 2 - 1;
    ring[i] = noise * 0.72 + saw * 0.28;
  }

  const damp = palmMute ? 0.968 : 0.9965;
  const filterCoeff = palmMute ? 0.28 : 0.5;
  let ptr = 0;

  for (let i = 0; i < length; i++) {
    const current = ring[ptr];
    const nextIdx = (ptr + 1) % period;
    const next = ring[nextIdx];
    const filtered = (current * (1 - filterCoeff) + next * filterCoeff) * damp;
    ring[ptr] = filtered;
    // Slight body attack smoothing
    const attackEnv = Math.min(1, i / (sampleRate * 0.0025));
    data[i] = current * attackEnv;
    ptr = nextIdx;
  }

  return buffer;
}

const RIFF_SEQUENCES: Record<AuditionRiffType, Array<{ notes: number[]; time: number; dur: number; mute?: boolean; gain?: number }>> = {
  clean: [
    { notes: [164.81, 246.94, 329.63, 392.0], time: 0, dur: 1.4, gain: 0.75 },
    { notes: [293.66], time: 0.45, dur: 1.1, gain: 0.7 },
    { notes: [392.0], time: 0.75, dur: 1.0, gain: 0.68 },
    { notes: [146.83, 220.0, 293.66, 369.99], time: 1.35, dur: 1.4, gain: 0.78 },
    { notes: [329.63], time: 1.85, dur: 1.0, gain: 0.7 },
    { notes: [130.81, 196.0, 246.94, 329.63], time: 2.55, dur: 1.8, gain: 0.8 },
  ],
  blues: [
    { notes: [164.81], time: 0, dur: 0.45, gain: 0.82 },
    { notes: [196.0], time: 0.35, dur: 0.45, gain: 0.85 },
    { notes: [220.0], time: 0.65, dur: 0.55, gain: 0.9 },
    { notes: [246.94], time: 1.0, dur: 0.7, gain: 0.95 },
    { notes: [293.66], time: 1.45, dur: 0.55, gain: 0.85 },
    { notes: [329.63, 246.94], time: 1.85, dur: 1.5, gain: 0.92 },
    { notes: [293.66], time: 2.65, dur: 0.8, gain: 0.78 },
    { notes: [220.0], time: 3.1, dur: 1.2, gain: 0.85 },
  ],
  rock: [
    { notes: [110.0, 164.81, 220.0], time: 0, dur: 0.9, gain: 0.9 },
    { notes: [110.0, 164.81], time: 0.55, dur: 0.35, mute: true, gain: 0.8 },
    { notes: [130.81, 196.0, 261.63], time: 0.9, dur: 0.8, gain: 0.92 },
    { notes: [146.83, 220.0, 293.66], time: 1.45, dur: 0.9, gain: 0.94 },
    { notes: [110.0, 164.81, 220.0], time: 2.25, dur: 0.45, mute: true, gain: 0.85 },
    { notes: [98.0, 146.83, 196.0], time: 2.6, dur: 1.4, gain: 0.95 },
  ],
  metal: [
    { notes: [82.41, 123.47], time: 0, dur: 0.25, mute: true, gain: 0.95 },
    { notes: [82.41, 123.47], time: 0.18, dur: 0.22, mute: true, gain: 0.9 },
    { notes: [82.41, 123.47], time: 0.36, dur: 0.22, mute: true, gain: 0.92 },
    { notes: [98.0, 146.83], time: 0.58, dur: 0.55, gain: 1.0 },
    { notes: [82.41, 123.47], time: 1.05, dur: 0.22, mute: true, gain: 0.92 },
    { notes: [82.41, 123.47], time: 1.23, dur: 0.22, mute: true, gain: 0.9 },
    { notes: [103.83, 155.56], time: 1.45, dur: 0.5, gain: 0.98 },
    { notes: [82.41, 123.47], time: 1.9, dur: 0.24, mute: true, gain: 0.94 },
    { notes: [87.31, 130.81, 174.61], time: 2.15, dur: 1.3, gain: 1.0 },
  ],
  ambient: [
    { notes: [164.81, 246.94, 329.63], time: 0, dur: 2.4, gain: 0.65 },
    { notes: [392.0], time: 0.55, dur: 2.0, gain: 0.6 },
    { notes: [493.88], time: 1.1, dur: 2.2, gain: 0.58 },
    { notes: [369.99], time: 1.85, dur: 2.2, gain: 0.6 },
    { notes: [196.0, 293.66, 392.0, 493.88], time: 2.6, dur: 2.6, gain: 0.68 },
  ],
};

export function stopToneAudition(): void {
  if (stopCurrentTimer !== null) {
    window.clearTimeout(stopCurrentTimer);
    stopCurrentTimer = null;
  }
  if (activeMasterGain && sharedAudioCtx) {
    try {
      const now = sharedAudioCtx.currentTime;
      activeMasterGain.gain.cancelScheduledValues(now);
      activeMasterGain.gain.setTargetAtTime(0.0001, now, 0.04);
    } catch {
      // ignore if already stopped
    }
    activeMasterGain = null;
  }
}

export function playToneAudition(
  modules: PatchModules,
  riff: AuditionRiffType,
  cabEnabled: boolean,
  onEnded?: () => void
): void {
  stopToneAudition();
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime + 0.04;

  // Input sum node
  const inputBus = ctx.createGain();
  inputBus.gain.value = 0.7;

  let currentNode: AudioNode = inputBus;

  // FX / COMP
  if (modules.fxComp.enabled) {
    const comp = ctx.createDynamicsCompressor();
    const thres = modules.fxComp.params.thres ?? modules.fxComp.params.sens ?? 45;
    const ratio = modules.fxComp.params.ratio ?? 55;
    const attack = modules.fxComp.params.attack ?? 45;
    const level = modules.fxComp.params.level ?? 75;
    comp.threshold.value = -42 + (thres / 100) * 32;
    comp.ratio.value = 1 + (ratio / 100) * 10;
    comp.attack.value = 0.002 + (attack / 100) * 0.05;
    comp.release.value = 0.18;

    const compGain = ctx.createGain();
    compGain.gain.value = 0.65 + (level / 100) * 0.75;

    currentNode.connect(comp);
    comp.connect(compGain);
    currentNode = compGain;
  }

  // DS / OD
  if (modules.dsOd.enabled) {
    const dsShaper = ctx.createWaveShaper();
    const dsGain = modules.dsOd.params.gain ?? 35;
    const dsVol = modules.dsOd.params.vol ?? 70;
    const dsTone = modules.dsOd.params.tone ?? modules.dsOd.params.filter ?? 55;

    dsShaper.curve = makeDistortionCurve(dsGain * 0.9);
    dsShaper.oversample = '4x';

    const dsFilter = ctx.createBiquadFilter();
    dsFilter.type = 'lowpass';
    dsFilter.frequency.value = 1600 + (dsTone / 100) * 5200;

    const dsOut = ctx.createGain();
    dsOut.gain.value = 0.4 + (dsVol / 100) * 0.9;

    currentNode.connect(dsShaper);
    dsShaper.connect(dsFilter);
    dsFilter.connect(dsOut);
    currentNode = dsOut;
  }

  // AMP
  if (modules.amp.enabled) {
    const ampDrive = modules.amp.params.gain ?? 50;
    const bass = modules.amp.params.bass ?? 50;
    const mid = modules.amp.params.mid ?? 50;
    const treble = modules.amp.params.treble ?? 50;
    const pres = modules.amp.params.pres ?? 50;
    const mst = modules.amp.params.mst ?? 60;

    const ampPre = ctx.createGain();
    ampPre.gain.value = 0.7 + (ampDrive / 100) * 2.4;

    const ampShaper = ctx.createWaveShaper();
    ampShaper.curve = makeDistortionCurve(ampDrive * 0.75);
    ampShaper.oversample = '4x';

    const fBass = ctx.createBiquadFilter();
    fBass.type = 'lowshelf';
    fBass.frequency.value = 140;
    fBass.gain.value = ((bass - 50) / 50) * 10;

    const fMid = ctx.createBiquadFilter();
    fMid.type = 'peaking';
    fMid.frequency.value = 720;
    fMid.Q.value = 1.1;
    fMid.gain.value = ((mid - 50) / 50) * 10;

    const fTreble = ctx.createBiquadFilter();
    fTreble.type = 'highshelf';
    fTreble.frequency.value = 2600;
    fTreble.gain.value = ((treble - 50) / 50) * 9;

    const fPres = ctx.createBiquadFilter();
    fPres.type = 'peaking';
    fPres.frequency.value = 4400;
    fPres.Q.value = 0.9;
    fPres.gain.value = ((pres - 50) / 50) * 7;

    const ampMst = ctx.createGain();
    ampMst.gain.value = 0.25 + (mst / 100) * 0.85;

    currentNode.connect(ampPre);
    ampPre.connect(ampShaper);
    ampShaper.connect(fBass);
    fBass.connect(fMid);
    fMid.connect(fTreble);
    fTreble.connect(fPres);
    fPres.connect(ampMst);
    currentNode = ampMst;
  }

  // CAB
  if (modules.cab.enabled && cabEnabled) {
    const lowCut = modules.cab.params.lowCut ?? 80;
    const highCut = modules.cab.params.highCut ?? 8200;
    const cabHP = ctx.createBiquadFilter();
    cabHP.type = 'highpass';
    cabHP.frequency.value = Math.max(40, Math.min(250, lowCut));

    const cabLP = ctx.createBiquadFilter();
    cabLP.type = 'lowpass';
    cabLP.frequency.value = Math.max(2800, Math.min(11000, highCut * 0.72));
    cabLP.Q.value = 0.85;

    const cabRes = ctx.createBiquadFilter();
    cabRes.type = 'peaking';
    cabRes.frequency.value = 180;
    cabRes.Q.value = 1.4;
    cabRes.gain.value = 3;

    currentNode.connect(cabHP);
    cabHP.connect(cabLP);
    cabLP.connect(cabRes);
    currentNode = cabRes;
  }

  // 5-Band EQ
  if (modules.eq.enabled) {
    const freqs = [100, 350, 800, 2500, 5000];
    const keys = ['b1', 'b2', 'b3', 'b4', 'b5'];
    for (let i = 0; i < freqs.length; i++) {
      const band = ctx.createBiquadFilter();
      band.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking';
      band.frequency.value = freqs[i];
      band.gain.value = modules.eq.params[keys[i]] ?? 0;
      currentNode.connect(band);
      currentNode = band;
    }
    const eqLvl = ctx.createGain();
    eqLvl.gain.value = 0.5 + ((modules.eq.params.level ?? 50) / 100) * 1.0;
    currentNode.connect(eqLvl);
    currentNode = eqLvl;
  }

  // MOD (Chorus / Phaser / Tremolo approximation)
  if (modules.mod.enabled) {
    const rate = modules.mod.params.rate ?? 32;
    const depth = modules.mod.params.depth ?? 50;
    const mix = (modules.mod.params.mix ?? 40) / 100;
    const modSum = ctx.createGain();
    const dry = ctx.createGain();
    dry.gain.value = 1 - mix * 0.35;

    const modDelay = ctx.createDelay(0.08);
    modDelay.delayTime.value = 0.018;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.25 + (rate / 100) * 5.2;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = (depth / 100) * 0.008;

    const wet = ctx.createGain();
    wet.gain.value = mix * 0.8;

    currentNode.connect(dry);
    dry.connect(modSum);
    currentNode.connect(modDelay);
    lfo.connect(lfoGain);
    lfoGain.connect(modDelay.delayTime);
    modDelay.connect(wet);
    wet.connect(modSum);
    lfo.start(now);
    lfo.stop(now + 6.5);
    currentNode = modSum;
  }

  // DELAY
  if (modules.delay.enabled) {
    const dTime = Math.max(0.06, Math.min(1.2, (modules.delay.params.time ?? 380) / 1000));
    const fdbk = Math.min(0.75, ((modules.delay.params.fdbk ?? 36) / 100) * 0.88);
    const dMix = (modules.delay.params.mix ?? 28) / 100;

    const dSum = ctx.createGain();
    const delayNode = ctx.createDelay(1.5);
    delayNode.delayTime.value = dTime;
    const fbGain = ctx.createGain();
    fbGain.gain.value = fdbk;
    const dFilter = ctx.createBiquadFilter();
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 3200;
    const dWet = ctx.createGain();
    dWet.gain.value = dMix;

    currentNode.connect(dSum);
    currentNode.connect(delayNode);
    delayNode.connect(dFilter);
    dFilter.connect(fbGain);
    fbGain.connect(delayNode);
    dFilter.connect(dWet);
    dWet.connect(dSum);
    currentNode = dSum;
  }

  // REVERB
  if (modules.reverb.enabled) {
    const decay = modules.reverb.params.decay ?? 46;
    const tone = modules.reverb.params.tone ?? 54;
    const rMix = (modules.reverb.params.mix ?? 24) / 100;
    const rSum = ctx.createGain();
    const convolver = ctx.createConvolver();
    convolver.buffer = makeReverbImpulse(ctx, decay, tone);
    const rWet = ctx.createGain();
    rWet.gain.value = rMix * 0.9;

    currentNode.connect(rSum);
    currentNode.connect(convolver);
    convolver.connect(rWet);
    rWet.connect(rSum);
    currentNode = rSum;
  }

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.ratio.value = 12;

  const master = ctx.createGain();
  master.gain.value = 0.52;
  activeMasterGain = master;

  currentNode.connect(limiter);
  limiter.connect(master);
  master.connect(ctx.destination);

  const sequence = RIFF_SEQUENCES[riff];
  let maxEnd = 0;

  for (const step of sequence) {
    for (const freq of step.notes) {
      const buf = createGuitarPluckBuffer(ctx, freq, step.dur, Boolean(step.mute));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = (step.gain ?? 0.85) / Math.sqrt(step.notes.length);
      src.connect(g);
      g.connect(inputBus);
      src.start(now + step.time);
      maxEnd = Math.max(maxEnd, step.time + step.dur);
    }
  }

  const tailSec = modules.reverb.enabled ? 1.8 : modules.delay.enabled ? 1.2 : 0.4;
  stopCurrentTimer = window.setTimeout(() => {
    stopCurrentTimer = null;
    if (onEnded) onEnded();
  }, Math.round((maxEnd + tailSec) * 1000));
}

export function suggestRiffFromModules(modules: PatchModules): AuditionRiffType {
  const ampGain = modules.amp.params.gain ?? 50;
  const dsOn = modules.dsOd.enabled;
  const revMix = modules.reverb.enabled ? modules.reverb.params.mix ?? 0 : 0;
  const revDecay = modules.reverb.enabled ? modules.reverb.params.decay ?? 0 : 0;

  if (ampGain < 35 && !dsOn) {
    return revMix >= 34 && revDecay >= 65 ? 'ambient' : 'clean';
  }
  if (ampGain >= 70 && dsOn) return 'metal';
  if (ampGain >= 54) return 'rock';
  if (revMix >= 34 && revDecay >= 65) return 'ambient';
  return 'blues';
}
