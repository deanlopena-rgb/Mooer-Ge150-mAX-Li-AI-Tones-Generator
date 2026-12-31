import type { EffectModelDefinition, ModuleDefinition, ModuleKey, ParamDefinition } from '../types/ge150';

const p = (
  key: string,
  label: string,
  defaultValue: number,
  min = 0,
  max = 100,
  unit = '',
  control: 'knob' | 'slider' | 'toggle' = 'knob',
  step = 1
): ParamDefinition => ({ key, label, min, max, defaultValue, unit, control, step });

const eqBand = (key: string, label: string, defaultValue = 0): ParamDefinition => ({
  key,
  label,
  min: -12,
  max: 12,
  defaultValue,
  unit: 'dB',
  control: 'slider',
  step: 1,
});

const ampParams = (
  gain = 50,
  bass = 50,
  mid = 50,
  treble = 50,
  pres = 50,
  mst = 60
): ParamDefinition[] => [
  p('gain', 'GAIN', gain),
  p('bass', 'BASS', bass),
  p('mid', 'MID', mid),
  p('treble', 'TREBLE', treble),
  p('pres', 'PRES', pres),
  p('mst', 'MST', mst),
];

const cabParams = (tube = 0, mic = 1, center = 45, dist = 35): ParamDefinition[] => [
  p('lowCut', 'LOW CUT', 80, 20, 400, 'Hz'),
  p('highCut', 'HI CUT', 8500, 3000, 16000, 'Hz', 'knob', 100),
  p('center', 'MIC POS', center),
  p('dist', 'DIST', dist),
  p('mix', 'CAB MIX', 100),
  p('tube', 'MIC TYPE', tube, 0, 5),
  p('mic', 'LEVEL', 70 + mic * 0),
];

const fxModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: CRY WAH', name: 'CRY WAH', basedOn: 'Dunlop Cry Baby GCB95', category: 'Wah', character: 'Vocal mid-range sweep',
    params: [p('pos', 'POSITION', 50), p('q', 'Q VALUE', 55), p('level', 'LEVEL', 70)],
  },
  {
    index: 2, code: '02: 535 WAH', name: '535 WAH', basedOn: 'Dunlop 535Q Multi-Wah', category: 'Wah', character: 'Extended sweep range & boost',
    params: [p('pos', 'POSITION', 48), p('range', 'RANGE', 65), p('q', 'Q VALUE', 60), p('level', 'LEVEL', 72)],
  },
  {
    index: 3, code: '03: AUTO WAH', name: 'AUTO WAH', basedOn: 'Mooer Envelope Wah', category: 'Filter', character: 'Periodic LFO wah sweep',
    params: [p('rate', 'RATE', 38), p('depth', 'DEPTH', 65), p('mix', 'MIX', 60), p('level', 'LEVEL', 72)],
  },
  {
    index: 4, code: '04: TALK WAH AH', name: 'TALK WAH AH', basedOn: 'Vocal Formant Filter (AH)', category: 'Filter', character: 'Open throat vowel formant',
    params: [p('sens', 'SENS', 55), p('attack', 'ATTACK', 40), p('depth', 'DEPTH', 70), p('level', 'LEVEL', 74)],
  },
  {
    index: 5, code: '05: TALK WAH OH', name: 'TALK WAH OH', basedOn: 'Vocal Formant Filter (OH)', category: 'Filter', character: 'Rounded vowel formant filter',
    params: [p('sens', 'SENS', 55), p('attack', 'ATTACK', 42), p('depth', 'DEPTH', 68), p('level', 'LEVEL', 74)],
  },
  {
    index: 6, code: '06: TOUCH WAH', name: 'TOUCH WAH', basedOn: 'Dynamic Envelope Auto-Wah', category: 'Filter', character: 'Pick-velocity resonant sweep',
    params: [p('sens', 'SENS', 58), p('bias', 'BIAS', 45), p('peak', 'PEAK', 62), p('level', 'LEVEL', 75)],
  },
  {
    index: 7, code: '07: YELLOW COMP', name: 'YELLOW COMP', basedOn: 'Mooer Yellow Comp (Diamond)', category: 'Compressor', character: 'Smooth warm optical compression',
    params: [p('attack', 'ATTACK', 45), p('thres', 'THRES', 45), p('ratio', 'RATIO', 55), p('level', 'LEVEL', 75)],
  },
  {
    index: 8, code: '08: BLUE COMP', name: 'BLUE COMP', basedOn: 'Mooer Blue Comp (Boss CS-3)', category: 'Compressor', character: 'Punchy studio sustain',
    params: [p('attack', 'ATTACK', 35), p('thres', 'THRES', 52), p('ratio', 'RATIO', 60), p('level', 'LEVEL', 72)],
  },
  {
    index: 9, code: '09: S-COMP', name: 'S-COMP', basedOn: 'Studio VCA Compressor', category: 'Compressor', character: 'Transparent pick leveling',
    params: [p('attack', 'ATTACK', 40), p('thres', 'THRES', 48), p('ratio', 'RATIO', 45), p('level', 'LEVEL', 74)],
  },
  {
    index: 10, code: '10: RED COMP', name: 'RED COMP', basedOn: 'MXR Dyna Comp', category: 'Compressor', character: 'Squashy country & funk snap',
    params: [p('sens', 'SENS', 62), p('attack', 'ATTACK', 30), p('tone', 'TONE', 55), p('level', 'LEVEL', 76)],
  },
  {
    index: 11, code: '11: LIMIT', name: 'LIMIT', basedOn: 'Peak Limiter', category: 'Compressor', character: 'Controls sudden transient peaks',
    params: [p('thres', 'THRES', 60), p('release', 'RELEASE', 45), p('ratio', 'RATIO', 80), p('level', 'LEVEL', 75)],
  },
  {
    index: 12, code: '12: INTEL REDUCER', name: 'INTEL REDUCER', basedOn: 'Intelligent Noise Gate/Comp', category: 'Dynamics', character: 'Fast dynamic hum attenuation',
    params: [p('thres', 'THRES', 40), p('attack', 'ATTACK', 20), p('release', 'RELEASE', 35), p('level', 'LEVEL', 75)],
  },
];

const dsOdModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: TUBE DR', name: 'TUBE DR', basedOn: 'B.K. Butler Tube Driver', category: 'Overdrive', character: 'Liquid creamy tube saturation',
    params: [p('vol', 'VOL', 65), p('tone', 'TONE', 55), p('gain', 'GAIN', 45)],
  },
  {
    index: 2, code: '02: 808', name: '808', basedOn: 'Ibanez TS808 Tube Screamer', category: 'Overdrive', character: 'Mid-humped tight green boost',
    params: [p('vol', 'VOL', 78), p('tone', 'TONE', 58), p('gain', 'GAIN', 22)],
  },
  {
    index: 3, code: '03: PURE BOOST', name: 'PURE BOOST', basedOn: 'Mooer Pure Boost / Xotic RC', category: 'Boost', character: 'Transparent clean level boost',
    params: [p('vol', 'VOL', 75), p('bass', 'BASS', 50), p('treble', 'TREBLE', 52), p('gain', 'GAIN', 18)],
  },
  {
    index: 4, code: '04: FLEX BOOST', name: 'FLEX BOOST', basedOn: 'Xotic AC Booster', category: 'Boost', character: 'Warm expressive solo push',
    params: [p('vol', 'VOL', 72), p('tone', 'TONE', 55), p('gain', 'GAIN', 34)],
  },
  {
    index: 5, code: '05: D-DRIVE', name: 'D-DRIVE', basedOn: 'Barber Direct Drive', category: 'Overdrive', character: 'Marshall-style dynamic crunch',
    params: [p('vol', 'VOL', 68), p('tone', 'TONE', 56), p('gain', 'GAIN', 48)],
  },
  {
    index: 6, code: '06: BLACK RAT', name: 'BLACK RAT', basedOn: 'ProCo Rat 2', category: 'Distortion', character: 'Gritty cutting rock fuzz-dist',
    params: [p('vol', 'VOL', 64), p('filter', 'FILTER', 48), p('gain', 'GAIN', 62)],
  },
  {
    index: 7, code: '07: GREY FAZE', name: 'GREY FAZE', basedOn: 'Arbiter Fuzz Face', category: 'Fuzz', character: 'Thick vintage germanium fuzz',
    params: [p('vol', 'VOL', 70), p('tone', 'TONE', 46), p('gain', 'GAIN', 72)],
  },
  {
    index: 8, code: '08: MUFFY', name: 'MUFFY', basedOn: 'EHX Big Muff Pi', category: 'Fuzz', character: 'Sustaining wall-of-sound fuzz',
    params: [p('vol', 'VOL', 68), p('tone', 'TONE', 52), p('sustain', 'SUSTAIN', 76)],
  },
  {
    index: 9, code: '09: MTL MASTER', name: 'MTL MASTER', basedOn: 'Boss HM-2 / Metal Zone', category: 'Metal', character: 'Aggressive scooped chainsaw gain',
    params: [p('vol', 'VOL', 64), p('tone', 'TONE', 60), p('gain', 'GAIN', 74)],
  },
  {
    index: 10, code: '10: MTL CLUB', name: 'MTL CLUB', basedOn: 'Revv / Modern Metal Dist', category: 'Metal', character: 'Tight modern djent/metal clip',
    params: [p('vol', 'VOL', 66), p('tone', 'TONE', 62), p('gain', 'GAIN', 70)],
  },
  {
    index: 11, code: '11: CRUNCHER', name: 'CRUNCHER', basedOn: 'MI Audio Crunch Box', category: 'Distortion', character: 'Hot-rodded British stack drive',
    params: [p('vol', 'VOL', 66), p('tone', 'TONE', 58), p('gain', 'GAIN', 60)],
  },
  {
    index: 12, code: '12: BLUES MOOD', name: 'BLUES MOOD', basedOn: 'Boss BD-2 Blues Driver', category: 'Overdrive', character: 'Touch-sensitive sparkling grit',
    params: [p('vol', 'VOL', 70), p('tone', 'TONE', 56), p('gain', 'GAIN', 38)],
  },
  {
    index: 13, code: '13: BLUES CRAB', name: 'BLUES CRAB', basedOn: 'Marshall Bluesbreaker', category: 'Overdrive', character: 'Low-gain transparent edge-of-breakup',
    params: [p('vol', 'VOL', 74), p('tone', 'TONE', 54), p('gain', 'GAIN', 32)],
  },
  {
    index: 14, code: '14: HUSTLE DRIVE', name: 'HUSTLE DRIVE', basedOn: 'Fulltone OCD', category: 'Overdrive', character: 'Open harmonic amp-like OD',
    params: [p('vol', 'VOL', 68), p('tone', 'TONE', 58), p('gain', 'GAIN', 52)],
  },
  {
    index: 15, code: '15: GOLDEN CLON', name: 'GOLDEN CLON', basedOn: 'Klon Centaur', category: 'Overdrive', character: 'Rich midrange sweet-spot boost',
    params: [p('vol', 'VOL', 78), p('tone', 'TONE', 55), p('gain', 'GAIN', 26)],
  },
  {
    index: 16, code: '16: RIOT DIST', name: 'RIOT DIST', basedOn: 'Suhr Riot Distortion', category: 'Distortion', character: 'Silky high-gain solo lead box',
    params: [p('vol', 'VOL', 66), p('tone', 'TONE', 58), p('gain', 'GAIN', 68)],
  },
  {
    index: 17, code: '17: PLUSSD', name: 'PLUSSD', basedOn: 'MXR Distortion+', category: 'Distortion', character: 'Classic 70s hard rock bite',
    params: [p('vol', 'VOL', 68), p('tone', 'TONE', 54), p('gain', 'GAIN', 62)],
  },
  {
    index: 18, code: '18: FULL DRV', name: 'FULL DRV', basedOn: 'Fulltone Full-Drive 2', category: 'Overdrive', character: 'Smooth blues-rock dual overdrive',
    params: [p('vol', 'VOL', 72), p('tone', 'TONE', 54), p('gain', 'GAIN', 40)],
  },
  {
    index: 19, code: '19: SHRED', name: 'SHRED', basedOn: 'Marshall ShredMaster', category: 'Distortion', character: '90s alt-rock & thick lead clip',
    params: [p('vol', 'VOL', 65), p('tone', 'TONE', 50), p('gain', 'GAIN', 66)],
  },
  {
    index: 20, code: '20: BEAST OD', name: 'BEAST OD', basedOn: 'Horizon Precision Drive', category: 'Metal', character: 'Razor-tight modern low-cut boost',
    params: [p('vol', 'VOL', 82), p('tone', 'TONE', 66), p('gain', 'GAIN', 16)],
  },
];

const ampSpecs: Array<[string, string, string, string, number[]]> = [
  ['65 US DX', 'Fender ’65 Deluxe Reverb', 'Clean', 'Warm glassy American combo clean', [26, 52, 48, 62, 54, 68]],
  ['65 US TW', 'Fender ’65 Twin Reverb', 'Clean', 'Crystal headroom sparkle clean', [22, 54, 44, 66, 58, 70]],
  ['59 US BASS', 'Fender ’59 Bassman', 'Clean/Crunch', 'Fat woody tweed breakup', [36, 56, 52, 58, 52, 66]],
  ['US BLUES CL', 'Fender Blues Deluxe Clean', 'Clean', 'Round mid-rich blues clean', [28, 55, 56, 54, 48, 68]],
  ['US BLUES OD', 'Fender Blues Deluxe Drive', 'Crunch', 'Smooth singing blues breakup', [52, 52, 60, 56, 50, 62]],
  ['E-SUPERSO', 'Fender Super-Sonic', 'Crunch', 'Dual-stage modern American grit', [56, 54, 58, 58, 54, 60]],
  ['JAZZ 120', 'Roland JC-120 Jazz Chorus', 'Clean', 'Ultra-clean solid-state chime', [18, 48, 52, 64, 60, 72]],
  ['UK 30 CL', 'Vox AC30 Normal', 'Clean', 'Jangly British chime clean', [30, 44, 56, 62, 58, 66]],
  ['UK 30 OD', 'Vox AC30 Top Boost', 'Crunch', 'Sparkling compressed Vox crunch', [58, 44, 58, 66, 62, 60]],
  ['UK GOLD 100', 'Marshall JCM800 2203', 'Crunch', 'Classic barky hard rock roar', [62, 52, 64, 60, 58, 58]],
  ['J900', 'Marshall JCM900', 'High Gain', 'Bright 90s cutting distortion', [68, 50, 60, 62, 58, 56]],
  ['PLEX 100', 'Marshall 1959 Super Lead', 'Crunch', 'Legendary cranked plexi punch', [56, 52, 62, 60, 60, 60]],
  ['J45', 'Marshall JTM45', 'Clean/Crunch', 'Warm vintage open rock tone', [42, 54, 58, 56, 52, 64]],
  ['BLACK 100', 'Blackstar HT Stage 100', 'High Gain', 'Modern tight British metal', [70, 56, 52, 60, 58, 56]],
  ['MARK III CL', 'Mesa Boogie Mark III Clean', 'Clean', 'Thick articulate studio clean', [26, 50, 52, 58, 54, 68]],
  ['MARK III OD', 'Mesa Boogie Mark III Lead', 'High Gain', 'Creamy liquid progressive lead', [72, 48, 56, 62, 58, 56]],
  ['MARK V CL', 'Mesa Boogie Mark V Clean', 'Clean', 'Wide-range hi-fi boutique clean', [24, 52, 50, 60, 56, 68]],
  ['MARK V OD', 'Mesa Boogie Mark V Extreme', 'High Gain', 'Laser-focused tight lead/rhythm', [76, 46, 54, 64, 62, 54]],
  ['TRI RECT CL', 'Mesa Triple Rectifier Clean', 'Clean', 'Dark thick modern clean channel', [26, 54, 48, 56, 52, 66]],
  ['TRI RECT OD', 'Mesa Triple Rectifier Red', 'High Gain', 'Massive aggressive wall of gain', [74, 58, 44, 62, 64, 54]],
  ['ROCKVERB CL', 'Orange Rockerverb Clean', 'Clean', 'Punchy warm British indie clean', [30, 54, 56, 54, 50, 66]],
  ['ROCKVERB OD', 'Orange Rockerverb Dirty', 'High Gain', 'Thick woolly stoner/rock grit', [68, 58, 62, 52, 48, 58]],
  ['CITRUS 30', 'Orange AD30', 'Crunch', 'Raw woody Class-A crunch', [54, 54, 60, 56, 52, 60]],
  ['CITRUS 50', 'Orange OR50', 'Crunch', 'Fat saturated classic rock tone', [62, 56, 62, 54, 50, 58]],
  ['SLO 100', 'Soldano SLO-100 Overdrive', 'High Gain', 'Iconic liquid soaring lead tone', [72, 54, 58, 62, 60, 58]],
  ['DR ZEE 18', 'Dr. Z Maz 18 Jr', 'Clean/Crunch', 'Responsive boutique chime', [44, 52, 56, 58, 54, 64]],
  ['DR ZEE RECK', 'Dr. Z Z-Wreck', 'Crunch', 'Expressive Paisley/rock touch', [52, 52, 58, 60, 56, 62]],
  ['JET 100H CL', 'Jet City JCA100H Clean', 'Clean', 'Balanced punchy pedal platform', [26, 50, 52, 58, 54, 66]],
  ['JET 100H OD', 'Jet City JCA100H Overdrive', 'High Gain', 'Focused Soldano-derived crunch', [66, 52, 56, 60, 58, 58]],
  ['JAZZ TWIN', 'Fender/JC Hybrid Clean', 'Clean', 'Lush stereo chorus foundation', [20, 50, 48, 64, 58, 70]],
  ['EV 5150', 'EVH 5150 III Blue/Red', 'High Gain', 'Blistering articulate modern metal', [74, 54, 48, 64, 66, 54]],
  ['PV 5150', 'Peavey 5150 Block Letter', 'High Gain', 'Raw aggressive 90s/00s metal', [76, 56, 46, 62, 64, 54]],
  ['ENGL 650', 'ENGL Ritchie Blackmore E650', 'High Gain', 'Crisp fast neo-classical lead', [72, 52, 56, 64, 62, 56]],
  ['POWERBALL', 'ENGL Powerball E645', 'High Gain', 'Scooped tight German metal roar', [78, 58, 42, 62, 64, 52]],
  ['HAGEN', 'Diezel Hagen', 'High Gain', 'Dense dark hi-fi modern gain', [74, 60, 50, 58, 58, 54]],
  ['VH4 CH3', 'Diezel VH4 Channel 3', 'High Gain', 'Tight percussive prog rhythm', [72, 56, 56, 60, 62, 56]],
  ['TWO ROCK', 'Two-Rock Coral', 'Clean', 'Silky studio D-style clean', [24, 54, 54, 58, 54, 68]],
  ['CARDIFF', 'Two-Rock Cardiff', 'Clean/Crunch', 'Warm rich blues edge', [38, 54, 56, 58, 52, 64]],
  ['FALCON', 'Tone King Falcon', 'Clean', 'Retro tweed surf & indie clean', [28, 50, 52, 62, 56, 66]],
  ['HW 103', 'Hiwatt DR-103', 'Clean', 'Huge punchy Gilmour headroom', [30, 52, 50, 60, 58, 70]],
  ['CORNFORD', 'Cornford MK50H', 'High Gain', 'Rich vocal British solo lead', [68, 54, 60, 60, 56, 58]],
  ['BOGN XTC', 'Bogner Ecstasy Blue/Red', 'High Gain', 'Thick spongy boutique rock lead', [70, 56, 58, 58, 54, 56]],
  ['BOGN UBER', 'Bogner Uberschall', 'High Gain', 'Brutal low-end downtuned roar', [78, 62, 46, 60, 62, 52]],
  ['FRIED BE', 'Friedman BE-100', 'High Gain', 'Refined hot-rodded Plexi magic', [68, 54, 60, 62, 60, 58]],
  ['DUMBLE OD', 'Dumble Overdrive Special', 'Crunch', 'Singing fat harmonic sustain', [56, 54, 62, 56, 52, 62]],
  ['MATCHLESS', 'Matchless DC-30', 'Crunch', 'Harmonic chime & crisp sag', [46, 50, 56, 62, 58, 64]],
  ['CA 30', 'Bad Cat Hot Cat 30', 'Crunch', 'Gnarly textured Class-A grit', [58, 52, 58, 60, 56, 60]],
  ['CAROL ANN', 'Carol-Ann Triptik', 'High Gain', 'Smooth balanced modern rock', [66, 54, 58, 60, 56, 58]],
  ['KOCH PWR', 'Koch Powertone', 'High Gain', 'Focused European rock distortion', [70, 54, 54, 60, 58, 56]],
  ['SUPRO', 'Supro Dual-Tone', 'Crunch', 'Raw vintage garage-rock bark', [50, 52, 60, 56, 52, 62]],
  ['BASS PRO', 'Ampeg SVT Classic', 'Clean', 'Deep authoritative bass tone', [34, 64, 52, 48, 44, 68]],
  ['ACOUSTIC 1', 'Piezo Acoustic Bright', 'Acoustic', 'Shimmering strummed acoustic sim', [22, 48, 46, 68, 62, 70]],
  ['ACOUSTIC 2', 'Dreadnought Body Sim', 'Acoustic', 'Full warm acoustic body resonance', [24, 56, 48, 62, 58, 68]],
  ['MARK4 LEAD', 'Mesa Boogie Mark IV Lead', 'High Gain', 'Singing Petrucci-style lead', [74, 46, 56, 62, 60, 56]],
  ['REV G120', 'Revv Generator 120 Purple', 'High Gain', 'Ultra-tight aggressive modern chug', [76, 54, 52, 62, 64, 54]],
];

const ampModels: EffectModelDefinition[] = ampSpecs.map(([name, basedOn, category, character, vals], i) => ({
  index: i + 1,
  code: `${String(i + 1).padStart(2, '0')}: ${name}`,
  name,
  basedOn,
  category,
  character,
  params: ampParams(vals[0], vals[1], vals[2], vals[3], vals[4], vals[5]),
}));

const cabSpecs: Array<[string, string, string]> = [
  ['US DLX 112', 'Fender ’65 Deluxe 1x12', 'Open warm Jensen snap'],
  ['US TWN 212', 'Fender Twin Reverb 2x12', 'Bright crisp wide clean cab'],
  ['US BASS 410', 'Fender Bassman 4x10', 'Tight woody vintage low end'],
  ['SONIC 112', 'Fender Super-Sonic 1x12', 'Focused punchy combo'],
  ['JAZZ 212', 'Roland JC-120 2x12', 'Flat hi-fi stereo clarity'],
  ['UK 112', 'Vox AC15 / G12M 1x12', 'Mid-focused chime'],
  ['UK 212', 'Vox AC30 Alnico Blue 2x12', 'Sweet sparkling top end'],
  ['1960 412', 'Marshall 1960A G12T-75 4x12', 'Classic rock scoop & sizzle'],
  ['GREEN 412', 'Marshall Greenback 4x12', 'Warm organic midrange bark'],
  ['V30 412', 'Marshall/Mesa Vintage 30 4x12', 'Aggressive upper-mid cut'],
  ['RECT 412', 'Mesa Oversized Rectifier 4x12', 'Huge tight modern low end'],
  ['MARK 112', 'Mesa Mark C90 1x12', 'Smooth focused lead cab'],
  ['ORNG 212', 'Orange PPC212 Closed', 'Thick dark midrange growl'],
  ['ORNG 412', 'Orange PPC412 V30', 'Massive woody doom/rock wall'],
  ['SLO 412', 'Soldano 4x12 Legend V12', 'Smooth vocal singing highs'],
  ['ZEE 212', 'Dr. Z Z-Best 2x12', 'Open articulate boutique punch'],
  ['EV 412', 'EVH 5150 III 4x12', 'Fast tight modern attack'],
  ['ENGL 412', 'ENGL Pro V30 4x12', 'Razor-sharp metal low end'],
  ['DZEL 412', 'Diezel Front-Loaded 4x12', 'Punchy hi-fi heavy articulation'],
  ['HW 412', 'Hiwatt Fane 4x12', 'Clear authoritative classic rock'],
  ['TWO 212', 'Two-Rock Oval 2x12', 'Silky studio clean dispersion'],
  ['FRD 412', 'Friedman BE 4x12', 'Balanced Greenback/V30 blend'],
  ['MTCH 212', 'Matchless ES212', 'Crisp airy chime response'],
  ['SUPRO 110', 'Supro Vintage 1x10', 'Compact garage midrange grit'],
  ['SVT 810', 'Ampeg 8x10 Bass Cab', 'Deep booming fridge cab'],
  ['ACOUSTIC IR', 'Acoustic Body Impulse', 'Natural wooden resonance'],
];

const cabModels: EffectModelDefinition[] = cabSpecs.map(([name, basedOn, character], i) => ({
  index: i + 1,
  code: `${String(i + 1).padStart(2, '0')}: ${name}`,
  name,
  basedOn,
  category: 'Cabinet',
  character,
  params: cabParams(i % 5, 1, 45, 32),
}));

const nsGateModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: NOISE KILLER', name: 'NOISE KILLER', basedOn: 'Mooer Noise Killer (Hard)', category: 'Gate', character: 'Ultra-fast hard choke for djent/metal',
    params: [p('thres', 'THRES', 45), p('attack', 'ATTACK', 15), p('release', 'RELEASE', 25)],
  },
  {
    index: 2, code: '02: INTEL GATE', name: 'INTEL GATE', basedOn: 'ISP Decimator-style', category: 'Gate', character: 'Smooth musical decay without clipping notes',
    params: [p('thres', 'THRES', 38), p('attack', 'ATTACK', 20), p('release', 'RELEASE', 40)],
  },
  {
    index: 3, code: '03: NOISE GATE', name: 'NOISE GATE', basedOn: 'Boss NS-2 Suppressor', category: 'Gate', character: 'Balanced studio hum reduction',
    params: [p('thres', 'THRES', 36), p('decay', 'DECAY', 35), p('depth', 'DEPTH', 75)],
  },
];

const eqModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: GUITAR EQ', name: 'GUITAR EQ', basedOn: '5-Band Graphic EQ', category: 'EQ', character: 'Surgical guitar frequency shaping',
    params: [
      eqBand('b1', '100Hz', 0),
      eqBand('b2', '350Hz', 0),
      eqBand('b3', '800Hz', 0),
      eqBand('b4', '2.5kHz', 0),
      eqBand('b5', '5kHz', 0),
      p('level', 'LEVEL', 50, 0, 100, '', 'knob'),
    ],
  },
  {
    index: 2, code: '02: STUDIO EQ', name: 'STUDIO EQ', basedOn: '5-Band Mastering EQ', category: 'EQ', character: 'Smooth musical shelving & mids',
    params: [
      eqBand('b1', '80Hz', 0),
      eqBand('b2', '250Hz', 0),
      eqBand('b3', '1kHz', 0),
      eqBand('b4', '3.2kHz', 0),
      eqBand('b5', '6.4kHz', 0),
      p('level', 'LEVEL', 50, 0, 100, '', 'knob'),
    ],
  },
  {
    index: 3, code: '03: ACOUSTIC EQ', name: 'ACOUSTIC EQ', basedOn: 'Acoustic Tone Sculptor', category: 'EQ', character: 'Removes piezo quack & adds air',
    params: [
      eqBand('b1', '100Hz', 1),
      eqBand('b2', '400Hz', -2),
      eqBand('b3', '1.2kHz', -1),
      eqBand('b4', '3kHz', 1),
      eqBand('b5', '8kHz', 3),
      p('level', 'LEVEL', 52, 0, 100, '', 'knob'),
    ],
  },
];

const modModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: ANA CHORUS', name: 'ANA CHORUS', basedOn: 'Boss CE-2 / Mooer Ensemble King', category: 'Chorus', character: 'Warm lush BBD analog chorus',
    params: [p('rate', 'RATE', 32), p('depth', 'DEPTH', 55), p('mix', 'MIX', 45)],
  },
  {
    index: 2, code: '02: TRI CHORUS', name: 'TRI CHORUS', basedOn: 'Tri-Stereo Studio Chorus', category: 'Chorus', character: 'Huge 80s shimmering stereo width',
    params: [p('rate', 'RATE', 28), p('depth', 'DEPTH', 64), p('mix', 'MIX', 48)],
  },
  {
    index: 3, code: '03: PHASER', name: 'PHASER', basedOn: 'MXR Phase 90', category: 'Phaser', character: 'Classic warm 4-stage swoosh',
    params: [p('rate', 'RATE', 35), p('depth', 'DEPTH', 58), p('mix', 'MIX', 50)],
  },
  {
    index: 4, code: '04: DUAL PHASER', name: 'DUAL PHASER', basedOn: 'Mu-Tron Bi-Phase', category: 'Phaser', character: 'Deep liquid dual-sweep phasing',
    params: [p('rate', 'RATE', 26), p('depth', 'DEPTH', 68), p('mix', 'MIX', 52)],
  },
  {
    index: 5, code: '05: FLANGER', name: 'FLANGER', basedOn: 'EHX Electric Mistress (E-Lady)', category: 'Flanger', character: 'Glassy lush Gilmour/Summers sweep',
    params: [p('rate', 'RATE', 24), p('depth', 'DEPTH', 56), p('fdbk', 'FDBK', 45), p('mix', 'MIX', 42)],
  },
  {
    index: 6, code: '06: JET FLANGER', name: 'JET FLANGER', basedOn: 'MXR Flanger', category: 'Flanger', character: 'Metallic jet-engine sweep',
    params: [p('rate', 'RATE', 30), p('depth', 'DEPTH', 70), p('fdbk', 'FDBK', 65), p('mix', 'MIX', 50)],
  },
  {
    index: 7, code: '07: TREMOLO', name: 'TREMOLO', basedOn: 'Mooer Trelicopter (Optical)', category: 'Tremolo', character: 'Smooth pulsing vintage amp trem',
    params: [p('rate', 'RATE', 48), p('depth', 'DEPTH', 62), p('bias', 'WAVE', 40)],
  },
  {
    index: 8, code: '08: OPT TREM', name: 'OPT TREM', basedOn: 'Fender Bias/Opto Tremolo', category: 'Tremolo', character: 'Silky deep surf/indie pulse',
    params: [p('rate', 'RATE', 42), p('depth', 'DEPTH', 58), p('mix', 'MIX', 65)],
  },
  {
    index: 9, code: '09: VIBRATO', name: 'VIBRATO', basedOn: 'Boss VB-2 Vibrato', category: 'Vibrato', character: 'Tape-warble pitch modulation',
    params: [p('rate', 'RATE', 36), p('depth', 'DEPTH', 42), p('mix', 'MIX', 55)],
  },
  {
    index: 10, code: '10: ROTARY', name: 'ROTARY', basedOn: 'Leslie 147 Rotating Speaker', category: 'Rotary', character: 'Swirling warm organ-style spin',
    params: [p('rate', 'RATE', 52), p('depth', 'DEPTH', 60), p('mix', 'MIX', 55)],
  },
  {
    index: 11, code: '11: UNIVIBE', name: 'UNIVIBE', basedOn: 'Shin-Ei Uni-Vibe', category: 'Phaser', character: 'Throbbing psychedelic Hendrix swirl',
    params: [p('rate', 'RATE', 34), p('depth', 'DEPTH', 68), p('mix', 'MIX', 60)],
  },
  {
    index: 12, code: '12: DETUNE', name: 'DETUNE', basedOn: 'Eventide MicroPitch Detune', category: 'Pitch', character: 'Lush thickener without wobble',
    params: [p('pitch', 'DETUNE', 56), p('delay', 'PRE DLY', 18), p('mix', 'MIX', 42)],
  },
  {
    index: 13, code: '13: OCTAVE', name: 'OCTAVE', basedOn: 'Boss OC-2 Sub Octave', category: 'Pitch', character: 'Thick sub-octave tracking blend',
    params: [p('sub', 'SUB OCT', 55), p('up', 'UP OCT', 0), p('mix', 'DRY', 85)],
  },
  {
    index: 14, code: '14: SLOW GEAR', name: 'SLOW GEAR', basedOn: 'Boss SG-1 Auto Swell', category: 'Specialty', character: 'Violin-like volume attack swell',
    params: [p('sens', 'SENS', 55), p('rise', 'RISE', 58), p('level', 'LEVEL', 78)],
  },
];

const delayModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: DIGITAL', name: 'DIGITAL', basedOn: 'Clean Digital Delay', category: 'Delay', character: 'Crystal-clear exact repeats',
    params: [p('time', 'TIME', 380, 40, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 36), p('mix', 'MIX', 28)],
  },
  {
    index: 2, code: '02: ANALOG', name: 'ANALOG', basedOn: 'Boss DM-2 / BBD Delay', category: 'Delay', character: 'Warm darkened decaying echoes',
    params: [p('time', 'TIME', 360, 40, 1200, 'ms', 'knob', 10), p('fdbk', 'FDBK', 40), p('mix', 'MIX', 32)],
  },
  {
    index: 3, code: '03: REAL', name: 'REAL', basedOn: 'Natural Acoustic Echo', category: 'Delay', character: 'Organic spacious room repeats',
    params: [p('time', 'TIME', 420, 40, 1500, 'ms', 'knob', 10), p('fdbk', 'FDBK', 34), p('mix', 'MIX', 30)],
  },
  {
    index: 4, code: '04: TAPE', name: 'TAPE', basedOn: 'Roland RE-201 Space Echo', category: 'Delay', character: 'Vintage tape flutter & warmth',
    params: [p('time', 'TIME', 410, 40, 1600, 'ms', 'knob', 10), p('fdbk', 'FDBK', 42), p('tone', 'TONE', 46), p('mix', 'MIX', 32)],
  },
  {
    index: 5, code: '05: MOD', name: 'MOD', basedOn: 'TC Flashback Mod Delay', category: 'Delay', character: 'Chorused dreamy repeating trails',
    params: [p('time', 'TIME', 440, 40, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 45), p('mod', 'MOD', 42), p('mix', 'MIX', 34)],
  },
  {
    index: 6, code: '06: REVERSE', name: 'REVERSE', basedOn: 'Backward Tape Delay', category: 'Delay', character: 'Psychedelic inverted echoes',
    params: [p('time', 'TIME', 500, 60, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 38), p('mix', 'MIX', 36)],
  },
  {
    index: 7, code: '07: PINGPONG', name: 'PINGPONG', basedOn: 'Stereo Ping-Pong Delay', category: 'Delay', character: 'Wide left-right bouncing repeats',
    params: [p('time', 'TIME', 375, 40, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 42), p('mix', 'MIX', 32)],
  },
  {
    index: 8, code: '08: DYNAMIC', name: 'DYNAMIC', basedOn: 'TC 2290 Ducking Delay', category: 'Delay', character: 'Ducks out while picking, swells on pauses',
    params: [p('time', 'TIME', 400, 40, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 40), p('duck', 'DUCKING', 58), p('mix', 'MIX', 35)],
  },
  {
    index: 9, code: '09: DUAL DELAY', name: 'DUAL DELAY', basedOn: 'Dual Rhythmic Dotted-8th', category: 'Delay', character: 'Two staggered ambient delay lines',
    params: [p('time', 'TIME A', 375, 40, 1800, 'ms', 'knob', 10), p('timeB', 'TIME B', 500, 40, 1800, 'ms', 'knob', 10), p('fdbk', 'FDBK', 42), p('mix', 'MIX', 32)],
  },
];

const reverbModels: EffectModelDefinition[] = [
  {
    index: 1, code: '01: ROOM', name: 'ROOM', basedOn: 'Small Live Room', category: 'Reverb', character: 'Natural tight studio air',
    params: [p('decay', 'DECAY', 32), p('preDelay', 'PRE DLY', 12), p('tone', 'TONE', 54), p('mix', 'MIX', 22)],
  },
  {
    index: 2, code: '02: HALL', name: 'HALL', basedOn: 'Large Concert Hall', category: 'Reverb', character: 'Lush expansive lead ambience',
    params: [p('decay', 'DECAY', 54), p('preDelay', 'PRE DLY', 24), p('tone', 'TONE', 52), p('mix', 'MIX', 28)],
  },
  {
    index: 3, code: '03: CHURCH', name: 'CHURCH', basedOn: 'Cathedral Stone Space', category: 'Reverb', character: 'Massive cinematic long tail',
    params: [p('decay', 'DECAY', 74), p('preDelay', 'PRE DLY', 36), p('tone', 'TONE', 48), p('mix', 'MIX', 34)],
  },
  {
    index: 4, code: '04: PLATE', name: 'PLATE', basedOn: 'EMT 140 Studio Plate', category: 'Reverb', character: 'Silky dense classic studio sheen',
    params: [p('decay', 'DECAY', 46), p('preDelay', 'PRE DLY', 18), p('tone', 'TONE', 60), p('mix', 'MIX', 26)],
  },
  {
    index: 5, code: '05: SPRING', name: 'SPRING', basedOn: 'Fender Tank Spring', category: 'Reverb', character: 'Splashy retro surf & blues drip',
    params: [p('decay', 'DECAY', 48), p('preDelay', 'PRE DLY', 14), p('tone', 'TONE', 58), p('mix', 'MIX', 30)],
  },
  {
    index: 6, code: '06: MOD', name: 'MOD', basedOn: 'Modulated Ambient Verb', category: 'Reverb', character: 'Subtle chorus-washed cloud tail',
    params: [p('decay', 'DECAY', 68), p('mod', 'MOD', 48), p('tone', 'TONE', 50), p('mix', 'MIX', 36)],
  },
  {
    index: 7, code: '07: CAVE', name: 'CAVE', basedOn: 'Deep Cavernous Diffusion', category: 'Reverb', character: 'Dark wide atmospheric bloom',
    params: [p('decay', 'DECAY', 78), p('preDelay', 'PRE DLY', 40), p('tone', 'TONE', 42), p('mix', 'MIX', 38)],
  },
  {
    index: 8, code: '08: SHIMMER', name: 'SHIMMER', basedOn: 'Octave Shimmer Ambient Verb', category: 'Reverb', character: 'Ethereal octave-up worship/shoegaze wash',
    params: [p('decay', 'DECAY', 82), p('shimmer', 'SHIMMER', 58), p('tone', 'TONE', 62), p('mix', 'MIX', 40)],
  },
];

export const MOOER_MODULES: ModuleDefinition[] = [
  { key: 'fxComp', shortLabel: 'FX / COMP', title: 'FX/COMP', models: fxModels },
  { key: 'dsOd', shortLabel: 'DS / OD', title: 'DS/OD', models: dsOdModels },
  { key: 'amp', shortLabel: 'AMP', title: 'AMP', models: ampModels },
  { key: 'cab', shortLabel: 'CAB', title: 'CAB', models: cabModels },
  { key: 'nsGate', shortLabel: 'NS GATE', title: 'NS GATE', models: nsGateModels },
  { key: 'eq', shortLabel: 'EQ', title: 'EQ', models: eqModels },
  { key: 'mod', shortLabel: 'MOD', title: 'MOD', models: modModels },
  { key: 'delay', shortLabel: 'DELAY', title: 'DELAY', models: delayModels },
  { key: 'reverb', shortLabel: 'REVERB', title: 'REVERB', models: reverbModels },
];

export const MODULE_MAP: Record<ModuleKey, ModuleDefinition> = MOOER_MODULES.reduce(
  (acc, mod) => {
    acc[mod.key] = mod;
    return acc;
  },
  {} as Record<ModuleKey, ModuleDefinition>
);

export function getModelByIndex(moduleKey: ModuleKey, modelIndex: number): EffectModelDefinition {
  const mod = MODULE_MAP[moduleKey];
  return mod.models.find((m) => m.index === modelIndex) ?? mod.models[0];
}

export function getDefaultParamsForModel(moduleKey: ModuleKey, modelIndex: number): Record<string, number> {
  const model = getModelByIndex(moduleKey, modelIndex);
  const out: Record<string, number> = {};
  for (const param of model.params) {
    out[param.key] = param.defaultValue;
  }
  return out;
}

export function clampModuleParams(
  moduleKey: ModuleKey,
  modelIndex: number,
  rawParams: Record<string, unknown>
): { modelIndex: number; params: Record<string, number> } {
  const mod = MODULE_MAP[moduleKey];
  const validIdx = Math.max(1, Math.min(mod.models.length, Math.round(Number(modelIndex) || 1)));
  const model = getModelByIndex(moduleKey, validIdx);
  const clean: Record<string, number> = {};
  for (const def of model.params) {
    const incoming = rawParams[def.key];
    const num = typeof incoming === 'number' && Number.isFinite(incoming) ? incoming : def.defaultValue;
    const clamped = Math.max(def.min, Math.min(def.max, num));
    clean[def.key] = def.step && def.step > 1 ? Math.round(clamped / def.step) * def.step : Math.round(clamped);
  }
  return { modelIndex: validIdx, params: clean };
}
