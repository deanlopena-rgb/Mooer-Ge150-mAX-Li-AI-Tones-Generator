import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileAudio,
  FileVideo,
  Loader2,
  Play,
  Square,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { MODULE_MAP, getModelByIndex } from '../data/mooerCatalog';
import type {
  ModuleKey,
  PickupPosition,
  PickupType,
  ToneMatchResponse,
} from '../types/ge150';

interface ToneMatchPanelProps {
  onApplyGeneratedPatch: (
    result: ToneMatchResponse,
    source: 'ai-audio' | 'ai-video' | 'ai-prompt',
    sourceName?: string
  ) => void;
  lastResult: ToneMatchResponse | null;
  onOpenEditor: () => void;
  onSelectModuleInEditor: (key: ModuleKey) => void;
  isAuditionPlaying: boolean;
  onToggleAudition: () => void;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024;

const PICKUP_TYPES: PickupType[] = [
  'Humbucker (LP/Superstrat)',
  'Single Coil (Strat/Tele)',
  'P-90',
  'Active High-Output (EMG/Fishman)',
];

const PICKUP_POSITIONS: PickupPosition[] = [
  'Bridge',
  'Bridge + Middle',
  'Middle',
  'Neck + Middle',
  'Neck',
];

const TUNINGS = ['E Standard', 'Eb Half-Step Down', 'D Standard', 'Drop D', 'Drop C', 'Open G'];

const EXAMPLE_PROMPTS = [
  'Creamy soaring 80s rock lead solo with lush hall delay',
  'Glassy Fender clean tone with gentle optical compression and spring reverb',
  'Tight modern palm-muted metal rhythm with gate and mid-focused boost',
  'Dreamy ambient worship clean with shimmering octave wash and dotted-8th echo',
  'Gritty classic blues edge-of-breakup crunch with warm tape slapback',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Could not read file data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export const ToneMatchPanel: React.FC<ToneMatchPanelProps> = ({
  onApplyGeneratedPatch,
  lastResult,
  onOpenEditor,
  onSelectModuleInEditor,
  isAuditionPlaying,
  onToggleAudition,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [pickupType, setPickupType] = useState<PickupType>('Humbucker (LP/Superstrat)');
  const [pickupPosition, setPickupPosition] = useState<PickupPosition>('Bridge');
  const [tuning, setTuning] = useState('E Standard');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaElemRef = useRef<HTMLMediaElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, [mediaUrl]);

  const handleFilePick = (file: File | null) => {
    setError(null);
    if (!file) return;

    const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac|aac|webm)$/i.test(file.name);
    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(file.name);

    if (!isAudio && !isVideo) {
      setError('Unsupported file format. Please upload an audio (MP3, WAV, M4A, OGG, FLAC) or video (MP4, MOV, WebM) clip.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('File exceeds 15 MB. Please trim your reference guitar clip to a 5–30 second segment.');
      return;
    }

    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    analyserRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }

    setSelectedFile(file);
    setMediaUrl(URL.createObjectURL(file));
  };

  const clearMedia = () => {
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setSelectedFile(null);
    setMediaUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const connectVisualizer = () => {
    const el = mediaElemRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }

    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }

    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const draw = () => {
      if (!canvasRef.current) return;
      const c = canvasRef.current;
      const g = c.getContext('2d');
      if (!g) return;
      analyser.getByteFrequencyData(dataArray);

      g.fillStyle = '#141518';
      g.fillRect(0, 0, c.width, c.height);

      const barW = c.width / bufferLength;
      for (let i = 0; i < bufferLength; i++) {
        const val = dataArray[i] / 255;
        const h = val * (c.height - 8);
        g.fillStyle = val > 0.72 ? '#b8e913' : val > 0.35 ? '#9bc708' : '#4a5a18';
        g.fillRect(i * barW + 1, c.height - h - 2, Math.max(2, barW - 2), h);
      }

      if (!el.paused && !el.ended) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };
    draw();
  };

  const handleGenerate = async () => {
    setError(null);
    if (!selectedFile && !prompt.trim()) {
      setError('Upload a reference audio/video clip or enter a tone description first.');
      return;
    }

    setLoading(true);
    try {
      let mediaPayload: { mimeType: string; data: string } | undefined;
      let source: 'ai-audio' | 'ai-video' | 'ai-prompt' = 'ai-prompt';

      if (selectedFile) {
        const base64 = await fileToBase64(selectedFile);
        const inferredMime =
          selectedFile.type ||
          (selectedFile.name.toLowerCase().endsWith('.mp4')
            ? 'video/mp4'
            : selectedFile.name.toLowerCase().endsWith('.mov')
            ? 'video/quicktime'
            : selectedFile.name.toLowerCase().endsWith('.wav')
            ? 'audio/wav'
            : selectedFile.name.toLowerCase().endsWith('.m4a')
            ? 'audio/mp4'
            : 'audio/mpeg');
        mediaPayload = { mimeType: inferredMime, data: base64 };
        source = inferredMime.startsWith('video/') ? 'ai-video' : 'ai-audio';
      }

      const response = await fetch('/api/tone-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          pickupType,
          pickupPosition,
          tuning,
          media: mediaPayload,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not generate a patch from that request.');
      }

      onApplyGeneratedPatch(payload as ToneMatchResponse, source, selectedFile?.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tone matching failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isVideoFile = Boolean(selectedFile && (selectedFile.type.startsWith('video/') || /\.(mp4|mov|m4v)$/i.test(selectedFile.name)));

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#26272b] border border-[#3a3c43] rounded-md overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#34363c] bg-[#2a2b30]">
        <div>
          <h2 className="text-[15px] font-display font-bold tracking-[0.04em] text-[#f0f1f4] uppercase">
            AI Tone Match Studio
          </h2>
          <p className="text-xs text-[#9fa3ae] mt-0.5">
            Upload a guitar audio or video clip—or describe a song—to dial an exact Mooer GE150 Max Li patch.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenEditor}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#35373e] hover:bg-[#444750] text-xs font-medium text-[#e8e9ec] whitespace-nowrap cursor-pointer transition-colors"
        >
          Back to Knobs
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 lg:p-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Input Column */}
          <div className="xl:col-span-6 space-y-5">
            {/* Drag & Drop Upload Box */}
            <div>
              <label className="block text-xs font-display font-semibold tracking-[0.05em] text-[#d6d8df] uppercase mb-2">
                1. Reference Audio or Video Clip
              </label>

              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0] ?? null;
                    handleFilePick(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex flex-col items-center justify-center text-center px-6 py-8 rounded-md border border-dashed transition-colors cursor-pointer ${
                    isDragging
                      ? 'border-[#9bc708] bg-[#9bc708]/10'
                      : 'border-[#4a4d57] bg-[#1a1b1f] hover:border-[#787c8a]'
                  }`}
                >
                  <Upload className="w-7 h-7 text-[#9bc708] mb-2.5" />
                  <p className="text-sm font-medium text-[#e7e8ec]">
                    Drop guitar audio or video here, or click to browse
                  </p>
                  <p className="text-xs text-[#8f939e] mt-1">
                    MP3, WAV, M4A, OGG, FLAC, MP4, MOV, WebM · Max 15 MB (10–30s isolated clip works best)
                  </p>
                </div>
              ) : (
                <div className="bg-[#1a1b1f] border border-[#3a3c43] rounded-md p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isVideoFile ? (
                        <FileVideo className="w-4 h-4 text-[#9bc708] shrink-0" />
                      ) : (
                        <FileAudio className="w-4 h-4 text-[#9bc708] shrink-0" />
                      )}
                      <span className="text-xs font-medium text-[#eceef2] truncate">
                        {selectedFile.name}
                      </span>
                      <span className="text-[11px] font-mono text-[#8d919c] shrink-0 tabular-nums">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={clearMedia}
                      aria-label="Remove uploaded clip"
                      className="p-1.5 rounded text-[#9fa3ae] hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {mediaUrl && isVideoFile ? (
                    <video
                      ref={(node) => {
                        mediaElemRef.current = node;
                      }}
                      src={mediaUrl}
                      controls
                      onPlay={connectVisualizer}
                      className="w-full max-h-48 rounded bg-black"
                    />
                  ) : mediaUrl ? (
                    <audio
                      ref={(node) => {
                        mediaElemRef.current = node;
                      }}
                      src={mediaUrl}
                      controls
                      onPlay={connectVisualizer}
                      className="w-full h-9"
                    />
                  ) : null}

                  <div>
                    <canvas
                      ref={canvasRef}
                      width={480}
                      height={54}
                      className="w-full h-12 rounded bg-[#141518] border border-[#2d2f36]"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-[#7c808b] mt-1 px-0.5">
                      <span>SUB / BASS</span>
                      <span>LOW-MID</span>
                      <span>UPPER-MID</span>
                      <span>PRESENCE / AIR</span>
                    </div>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,video/*"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>

            {/* Description Input */}
            <div>
              <label
                htmlFor="tone-prompt-input"
                className="block text-xs font-display font-semibold tracking-[0.05em] text-[#d6d8df] uppercase mb-2"
              >
                2. Tone Notes, Artist, or Target Song {selectedFile ? '(Optional)' : ''}
              </label>
              <textarea
                id="tone-prompt-input"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the tone you want to copy—e.g. 'Tight crunchy 90s alt-rock rhythm with thick mids and subtle room reverb'..."
                className="w-full bg-[#1a1b1f] border border-[#3c3f48] rounded-md px-3.5 py-2.5 text-sm text-[#f0f1f4] placeholder-[#6c707a] focus-visible:outline-2 focus-visible:outline-[#9bc708] resize-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EXAMPLE_PROMPTS.slice(0, 3).map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setPrompt(ex)}
                    className="text-[11px] text-[#aeb2bc] hover:text-white bg-[#1e1f24] border border-[#34363d] hover:border-[#5b5f6c] rounded px-2 py-1 transition-colors cursor-pointer text-left"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Player Guitar Compensation Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="pickup-type" className="block text-[11px] font-medium text-[#a4a8b3] mb-1">
                  Your Pickups
                </label>
                <select
                  id="pickup-type"
                  value={pickupType}
                  onChange={(e) => setPickupType(e.target.value as PickupType)}
                  className="w-full bg-[#1a1b1f] border border-[#3c3f48] rounded px-2.5 py-2 text-xs text-[#e8e9ec] focus-visible:outline-2 focus-visible:outline-[#9bc708]"
                >
                  {PICKUP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pickup-pos" className="block text-[11px] font-medium text-[#a4a8b3] mb-1">
                  Switch Position
                </label>
                <select
                  id="pickup-pos"
                  value={pickupPosition}
                  onChange={(e) => setPickupPosition(e.target.value as PickupPosition)}
                  className="w-full bg-[#1a1b1f] border border-[#3c3f48] rounded px-2.5 py-2 text-xs text-[#e8e9ec] focus-visible:outline-2 focus-visible:outline-[#9bc708]"
                >
                  {PICKUP_POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="guitar-tuning" className="block text-[11px] font-medium text-[#a4a8b3] mb-1">
                  Tuning
                </label>
                <select
                  id="guitar-tuning"
                  value={tuning}
                  onChange={(e) => setTuning(e.target.value)}
                  className="w-full bg-[#1a1b1f] border border-[#3c3f48] rounded px-2.5 py-2 text-xs text-[#e8e9ec] focus-visible:outline-2 focus-visible:outline-[#9bc708]"
                >
                  {TUNINGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-red-950/50 border border-red-700/50 text-xs text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-md bg-[#9bc708] hover:bg-[#addc0e] disabled:opacity-60 text-[#141517] text-sm font-bold tracking-[0.02em] transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing tone & dialing GE150 Max modules...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  Generate Exact Mooer GE150 Max Patch
                </>
              )}
            </button>
          </div>

          {/* Right Result Breakdown Column */}
          <div className="xl:col-span-6">
            {!lastResult ? (
              <div className="h-full min-h-[300px] flex flex-col justify-center bg-[#1e1f24] border border-[#34363e] rounded-md p-6">
                <h3 className="text-sm font-display font-bold tracking-[0.04em] text-[#e5e7ec] uppercase mb-2">
                  How Tone Cloning Works
                </h3>
                <ol className="space-y-3 text-xs text-[#b0b4bf] leading-relaxed list-decimal list-inside">
                  <li>
                    Upload a short isolated guitar riff, song snippet, or YouTube/phone video clip (under 15 MB), or type the tone/artist you want to nail.
                  </li>
                  <li>
                    Our analyzer inspects gain saturation, pickup attack, amp voicing, cabinet warmth, modulation swirl, delay repeats, reverb decay, and tempo.
                  </li>
                  <li>
                    All 9 modules in your Mooer GE150 Max Li signal chain populate automatically—ready to tweak live, audition, save to your Computer bank, or copy onto your physical pedal.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="bg-[#1e1f24] border border-[#3a3c45] rounded-md overflow-hidden">
                <div className="px-5 py-4 border-b border-[#32343d] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#9fa3ae]">
                      {lastResult.genre} · {lastResult.bpm} BPM · {lastResult.analysis.referenceStyle}
                    </div>
                    <h3 className="text-lg font-display font-bold text-[#9bc708] tracking-[0.03em] mt-0.5">
                      {lastResult.patchName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleAudition}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        isAuditionPlaying
                          ? 'bg-[#b2df16] text-[#141517]'
                          : 'bg-[#31333b] text-[#f0f1f4] hover:bg-[#3f424c]'
                      }`}
                    >
                      {isAuditionPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                      {isAuditionPlaying ? 'Stop' : 'Preview Patch'}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenEditor}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#9bc708] hover:bg-[#addc0e] text-[#141517] text-xs font-bold cursor-pointer transition-colors"
                    >
                      Edit Knobs
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-5">
                  <p className="text-xs text-[#d6d9e0] leading-relaxed">
                    {lastResult.analysis.toneSummary}
                  </p>

                  {/* Tone Characteristics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 py-3 border-y border-[#30323a] text-xs">
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">Gain Stage</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.gainStage}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">Brightness</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.brightness}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">Compression</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.compression}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">Ambience</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.ambience}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">Pick Attack</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.pickAttack}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8d919d]">EQ Curve</span>
                      <span className="text-[#e8eaef] font-medium">{lastResult.analysis.characteristics.eqCurve}</span>
                    </div>
                  </div>

                  {/* Active Module Breakdown Table */}
                  <div>
                    <h4 className="text-[11px] font-display font-bold tracking-[0.06em] text-[#b4b8c2] uppercase mb-2">
                      Dialed Signal Chain (click any block to tweak)
                    </h4>
                    <div className="divide-y divide-[#2d2f37] border border-[#32343d] rounded overflow-hidden">
                      {lastResult.analysis.moduleBreakdown.map((item) => {
                        const modDef = MODULE_MAP[item.module];
                        const state = lastResult.modules[item.module];
                        const model = getModelByIndex(item.module, state.modelIndex);
                        return (
                          <button
                            key={item.module}
                            type="button"
                            onClick={() => onSelectModuleInEditor(item.module)}
                            className="w-full text-left px-3 py-2.5 bg-[#191a1e] hover:bg-[#23252b] transition-colors cursor-pointer flex items-start gap-3"
                          >
                            <span
                              className={`text-[10px] font-display font-bold tracking-[0.04em] w-16 shrink-0 pt-0.5 ${
                                state.enabled ? 'text-[#9bc708]' : 'text-[#737782]'
                              }`}
                            >
                              {modDef.shortLabel}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-mono font-medium text-[#eef0f3] truncate">
                                  {state.enabled ? model.code : 'Bypassed'}
                                </span>
                                <span className="text-[10px] font-mono text-[#7c808b] shrink-0">
                                  {state.enabled ? 'ON' : 'OFF'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#9da1ac] mt-0.5 leading-snug">
                                {item.reason}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-xs text-[#cfd2da] leading-relaxed">
                    <span className="text-[#9bc708] font-semibold mr-1.5">Guitar Setup Tip:</span>
                    {lastResult.analysis.guitarAdvice}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
