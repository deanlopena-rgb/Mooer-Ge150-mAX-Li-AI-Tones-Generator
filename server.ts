import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { MOOER_MODULES, clampModuleParams } from './src/data/mooerCatalog.ts';
import type { ModuleKey, PatchModules, ToneMatchResponse } from './src/types/ge150.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/flac',
  'audio/webm',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
]);

const MAX_BASE64_LENGTH = 22 * 1024 * 1024; // ~16 MB binary max

function normalizeMime(rawMime: string): string {
  const clean = rawMime.toLowerCase().split(';')[0].trim();
  if (clean === 'audio/x-wav' || clean === 'audio/wave') return 'audio/wav';
  if (clean === 'audio/x-m4a') return 'audio/mp4';
  if (clean === 'audio/mp3') return 'audio/mpeg';
  return clean;
}

function buildCatalogPromptSummary(): string {
  return MOOER_MODULES.map((mod) => {
    const lines = mod.models.map((m) => {
      const paramStr = m.params.map((p) => `${p.key}(${p.min}-${p.max}${p.unit || ''})`).join(', ');
      return `  ${m.index}: ${m.name} [based on: ${m.basedOn}] (${m.category}) -> params: ${paramStr}`;
    });
    return `MODULE "${mod.key}" (${mod.title}):\n${lines.join('\n')}`;
  }).join('\n\n');
}

const CATALOG_SUMMARY = buildCatalogPromptSummary();

const SYSTEM_INSTRUCTION = `You are a master guitar tone engineer and audio forensics specialist for the Mooer GE150 Max / GE150 Max Li multi-effects processor.

Your job is to listen carefully to uploaded guitar audio/video recordings AND/OR analyze the user's tone description, then reverse-engineer the exact signal chain and dial parameters onto the Mooer GE150 Max Li pedal.

Guidelines:
1. If audio or video is attached, focus specifically on the GUITAR sound: amp voice (clean/edge-of-breakup/crunch/high-gain/fuzz), preamp gain staging, pickup character, speaker cabinet resonance (open-back 1x12/2x12 vs closed-back 4x12), low-end tightness (tube screamer/boost before amp?), EQ balance (mid-hump, scooped, bright, dark), noise gating, modulation (chorus/phaser/flanger/tremolo/univibe/detune), delay type + approximate ms time + feedback + mix, and reverb room size + decay + mix. Also estimate the track tempo (BPM).
2. If the user specifies their guitar pickup type/position (e.g., Single Coil Neck vs Humbucker Bridge), compensate gain, treble, presence, compression, and EQ so the tone matches on THEIR guitar.
3. Choose ONLY valid 1-based modelIndex numbers from the exact Mooer GE150 Max catalog below.
4. Keep "patchName" concise (max 16 ASCII characters) so it fits the GE150 Max hardware LCD screen.
5. Set realistic, musical, gig-ready parameter values (do not leave everything at 50). Use exact parameter keys specified for the chosen modelIndex.
6. Write concise, practical, guitarist-friendly explanations in "toneSummary", "guitarAdvice", and "moduleBreakdown". Always include rationale for every enabled module.
7. Output strictly valid JSON matching the requested schema.

EXACT MOOER GE150 MAX CATALOG:
${CATALOG_SUMMARY}`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    patchName: { type: 'string', description: 'Short patch name, max 16 characters.' },
    genre: { type: 'string', description: 'Style or genre label, e.g. 90s Grunge, Classic Blues Rock.' },
    bpm: { type: 'integer', description: 'Estimated tempo in BPM (40-240).' },
    cabL: { type: 'boolean', description: 'Left XLR/Line cabinet simulation enabled.' },
    cabR: { type: 'boolean', description: 'Right XLR/Line cabinet simulation enabled.' },
    expTarget: {
      type: 'string',
      description: 'Expression pedal target, e.g. AMP - MST, WAH - POS, DLY - MIX, REV - MIX, AMP - GAIN.',
    },
    modules: {
      type: 'object',
      properties: {
        fxComp: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object', description: 'Parameter key-value map for the chosen model.' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        dsOd: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        amp: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        cab: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        nsGate: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        eq: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        mod: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        delay: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
        reverb: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            modelIndex: { type: 'integer' },
            params: { type: 'object' },
          },
          required: ['enabled', 'modelIndex', 'params'],
        },
      },
      required: ['fxComp', 'dsOd', 'amp', 'cab', 'nsGate', 'eq', 'mod', 'delay', 'reverb'],
    },
    analysis: {
      type: 'object',
      properties: {
        toneSummary: { type: 'string', description: '2-3 sentence summary of the cloned guitar tone and signal chain.' },
        estimatedBpm: { type: 'integer' },
        referenceStyle: { type: 'string', description: 'Closest classic rig/amp archetype heard or requested.' },
        guitarAdvice: { type: 'string', description: 'Practical guitar volume/tone knob & pickup switch tips.' },
        characteristics: {
          type: 'object',
          properties: {
            gainStage: { type: 'string' },
            brightness: { type: 'string' },
            compression: { type: 'string' },
            ambience: { type: 'string' },
            pickAttack: { type: 'string' },
            eqCurve: { type: 'string' },
          },
          required: ['gainStage', 'brightness', 'compression', 'ambience', 'pickAttack', 'eqCurve'],
        },
        moduleBreakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              module: {
                type: 'string',
                enum: ['fxComp', 'dsOd', 'amp', 'cab', 'nsGate', 'eq', 'mod', 'delay', 'reverb'],
              },
              reason: { type: 'string' },
            },
            required: ['module', 'reason'],
          },
        },
      },
      required: ['toneSummary', 'estimatedBpm', 'referenceStyle', 'guitarAdvice', 'characteristics', 'moduleBreakdown'],
    },
  },
  required: ['patchName', 'genre', 'bpm', 'cabL', 'cabR', 'expTarget', 'modules', 'analysis'],
};

function sanitizeModules(rawModules: Record<string, unknown>): PatchModules {
  const keys: ModuleKey[] = ['fxComp', 'dsOd', 'amp', 'cab', 'nsGate', 'eq', 'mod', 'delay', 'reverb'];
  const out = {} as PatchModules;
  for (const key of keys) {
    const rawMod = (rawModules?.[key] ?? {}) as {
      enabled?: unknown;
      modelIndex?: unknown;
      params?: Record<string, unknown>;
    };
    const { modelIndex, params } = clampModuleParams(
      key,
      Number(rawMod.modelIndex) || 1,
      rawMod.params && typeof rawMod.params === 'object' ? rawMod.params : {}
    );
    out[key] = {
      enabled: typeof rawMod.enabled === 'boolean' ? rawMod.enabled : key === 'amp' || key === 'cab',
      modelIndex,
      params,
    };
  }
  return out;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured in the server environment.');
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '28mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tone-match', async (req, res) => {
    try {
      const {
        prompt,
        pickupType,
        pickupPosition,
        tuning,
        media,
      } = req.body ?? {};

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1500) : '';
      const cleanPickup = typeof pickupType === 'string' ? pickupType.trim().slice(0, 80) : 'Humbucker (LP/Superstrat)';
      const cleanPosition = typeof pickupPosition === 'string' ? pickupPosition.trim().slice(0, 60) : 'Bridge';
      const cleanTuning = typeof tuning === 'string' ? tuning.trim().slice(0, 40) : 'E Standard';

      const hasMedia =
        media &&
        typeof media === 'object' &&
        typeof media.data === 'string' &&
        media.data.length > 0 &&
        typeof media.mimeType === 'string';

      if (!cleanPrompt && !hasMedia) {
        res.status(400).json({ error: 'Please upload an audio/video clip or describe the guitar tone you want to match.' });
        return;
      }

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'audio'; mime_type: string; data: string }
        | { type: 'video'; mime_type: string; data: string }
      > = [];

      if (hasMedia) {
        if (media.data.length > MAX_BASE64_LENGTH) {
          res.status(413).json({ error: 'Uploaded file is too large. Please keep audio or video clips under 15 MB.' });
          return;
        }
        const normalizedMime = normalizeMime(media.mimeType);
        const isAudio = ALLOWED_AUDIO_MIMES.has(normalizedMime);
        const isVideo = ALLOWED_VIDEO_MIMES.has(normalizedMime);

        if (!isAudio && !isVideo) {
          res.status(400).json({
            error: `Unsupported media format (${normalizedMime}). Please upload MP3, WAV, M4A, OGG, FLAC, MP4, MOV, or WebM.`,
          });
          return;
        }

        const strippedBase64 = media.data.replace(/^data:[^;]+;base64,/, '');
        inputBlocks.push({
          type: isVideo ? 'video' : 'audio',
          mime_type: normalizedMime,
          data: strippedBase64,
        });
      }

      const userPromptParts = [
        hasMedia
          ? 'Analyze the guitar tone in the attached media clip carefully and replicate it as closely as possible on the Mooer GE150 Max Li.'
          : 'Generate an accurate, studio-ready Mooer GE150 Max Li patch for the tone description below.',
        cleanPrompt ? `User notes / target tone: ${cleanPrompt}` : 'No extra text notes provided; infer everything directly from the attached recording.',
        `Player guitar setup: Pickup type = ${cleanPickup}, Pickup switch = ${cleanPosition}, Tuning = ${cleanTuning}.`,
        'Return a complete 9-module patch JSON with exact Mooer GE150 Max parameter numbers.',
      ];

      inputBlocks.push({
        type: 'text',
        text: userPromptParts.join('\n\n'),
      });

      const ai = getAiClient();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: inputBlocks,
        generation_config: {
          thinking_level: 'medium',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The tone analyzer returned an empty response. Please try again.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
        parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse the generated patch settings. Please try again.' });
        return;
      }

      const patchNameRaw = typeof parsed.patchName === 'string' ? parsed.patchName.trim() : 'AI Tone Clone';
      const bpmRaw = Number(parsed.bpm);
      const bpm = Number.isFinite(bpmRaw) ? Math.max(40, Math.min(240, Math.round(bpmRaw))) : 120;

      const modules = sanitizeModules((parsed.modules ?? {}) as Record<string, unknown>);
      const rawAnalysis = (parsed.analysis ?? {}) as Record<string, unknown>;
      const rawChars = (rawAnalysis.characteristics ?? {}) as Record<string, unknown>;
      const rawBreakdown = Array.isArray(rawAnalysis.moduleBreakdown) ? rawAnalysis.moduleBreakdown : [];

      const validModuleKeys = new Set<ModuleKey>([
        'fxComp', 'dsOd', 'amp', 'cab', 'nsGate', 'eq', 'mod', 'delay', 'reverb',
      ]);

      const responsePayload: ToneMatchResponse = {
        patchName: patchNameRaw.slice(0, 16) || 'AI Clone',
        genre: typeof parsed.genre === 'string' && parsed.genre.trim() ? parsed.genre.trim().slice(0, 40) : 'Custom AI',
        bpm,
        cabL: typeof parsed.cabL === 'boolean' ? parsed.cabL : true,
        cabR: typeof parsed.cabR === 'boolean' ? parsed.cabR : true,
        expTarget: typeof parsed.expTarget === 'string' && parsed.expTarget.trim() ? parsed.expTarget.trim().slice(0, 20) : 'AMP - MST',
        modules,
        analysis: {
          toneSummary:
            typeof rawAnalysis.toneSummary === 'string' && rawAnalysis.toneSummary.trim()
              ? rawAnalysis.toneSummary.trim()
              : 'Custom signal chain generated for your Mooer GE150 Max Li.',
          estimatedBpm: bpm,
          referenceStyle:
            typeof rawAnalysis.referenceStyle === 'string' && rawAnalysis.referenceStyle.trim()
              ? rawAnalysis.referenceStyle.trim()
              : 'Custom Amp Rig',
          guitarAdvice:
            typeof rawAnalysis.guitarAdvice === 'string' && rawAnalysis.guitarAdvice.trim()
              ? rawAnalysis.guitarAdvice.trim()
              : 'Set guitar volume to 10 and adjust tone knob slightly down if single coils sound sharp.',
          characteristics: {
            gainStage: typeof rawChars.gainStage === 'string' ? rawChars.gainStage : 'Balanced',
            brightness: typeof rawChars.brightness === 'string' ? rawChars.brightness : 'Neutral',
            compression: typeof rawChars.compression === 'string' ? rawChars.compression : 'Moderate',
            ambience: typeof rawChars.ambience === 'string' ? rawChars.ambience : 'Room / Hall',
            pickAttack: typeof rawChars.pickAttack === 'string' ? rawChars.pickAttack : 'Defined',
            eqCurve: typeof rawChars.eqCurve === 'string' ? rawChars.eqCurve : 'Balanced Midrange',
          },
          moduleBreakdown: rawBreakdown
            .filter(
              (item): item is { module: ModuleKey; reason: string } =>
                Boolean(item) &&
                typeof item === 'object' &&
                validModuleKeys.has((item as { module?: ModuleKey }).module as ModuleKey) &&
                typeof (item as { reason?: unknown }).reason === 'string'
            )
            .map((item) => ({ module: item.module, reason: item.reason })),
        },
      };

      res.json(responsePayload);
    } catch (err: unknown) {
      const errorObj = err as Error & { status?: number; statusCode?: number };
      const status = errorObj.status || errorObj.statusCode || 500;
      const message = errorObj.message || 'Failed to analyze tone.';

      console.error('Tone match error:', status, message);

      if (status === 400 || status === 403) {
        if (/api[_ ]?key|permission/i.test(message)) {
          res.status(status).json({
            error: 'Please check your Gemini API key in Settings > Secrets and try again.',
          });
          return;
        }
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Rate limit reached. Please wait a moment and try again.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Tone analysis failed: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GE150 MAX Tone Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
