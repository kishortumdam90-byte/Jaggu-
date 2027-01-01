import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { BASE_APP_SIZE_MB, WORLD_PACKS_CATALOG } from './src/data/worldPacksCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Multi-API Key Rotation Pool to automatically multiply rate limits and prevent 429 quota exhaustion
const apiKeyPool: string[] = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
  process.env.GEMINI_API_KEY_4,
].filter((k): k is string => Boolean(k && k.trim().length > 0));

if (apiKeyPool.length === 0) {
  apiKeyPool.push('MISSING_KEY');
}

let currentKeyIndex = 0;

function getNextApiClient(apiVersion?: string) {
  const apiKey = apiKeyPool[currentKeyIndex % apiKeyPool.length];
  currentKeyIndex = (currentKeyIndex + 1) % apiKeyPool.length;
  return new GoogleGenAI({
    apiKey,
    apiVersion,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      retryOptions: { attempts: 1 },
    },
  });
}

const EMOTIONS = [
  'Happy',
  'Excited',
  'Playful',
  'Curious',
  'Shy',
  'Sad',
  'Annoyed',
  'Angry',
  'Calm',
  'Caring',
  'Surprised',
] as const;

const ACTIVITIES = [
  'walk_together',
  'dance',
  'sing',
  'cook',
  'eat_food',
  'drink_coffee',
  'rest',
  'sleep',
  'read_book',
  'gaming',
  'music_jam',
  'swim_pool',
  'drive_car',
  'study',
  'train_ride',
  'play_game',
  'watch_tv',
  'shop_mall',
  'beach_chill',
  'prank',
  'surprise',
  'garden_talk',
  'rain_fun',
  'photo_shoot',
  'mini_contest',
  'cricket',
  'badminton',
  'boxing',
  'racing',
  'fishing',
  'propose',
  'hold_hands',
  'slap',
  'mela_ride',
  'airplane_tour',
  'space_galaxy',
] as const;

const ZONES = [
  'meadow',
  'house',
  'house_living',
  'house_bedroom',
  'house_guest',
  'house_kitchen',
  'house_dining',
  'house_bathroom',
  'house_gaming',
  'house_music',
  'house_cinema',
  'house_library',
  'house_rooftop',
  'house_garage',
  'house_pool',
  'tea_rug',
  'park',
  'city_skyline',
  'restaurant',
  'hotel',
  'mall',
  'hospital',
  'university',
  'railway_station',
  'airport',
  'petrol_station',
  'amusement_park',
  'stadium',
  'parking_building',
  'village',
  'cinema',
  'pond_pier',
  'beach',
  'waterfall',
  'forest',
  'garden_bench',
  'cook_corner',
  'tv_nook',
  'road',
  'boxing_ring',
  'race_track',
  'sky_tour',
  'outer_space',
] as const;

const CATEGORIES = [
  'sweet_love',
  'funny_banter',
  'teasing',
  'cute_pout',
  'apology_makeup',
  'caring',
  'nostalgia',
  'fun_qa',
  'emotional',
  'compliments',
  'surprise',
  'quiet_moment',
] as const;

const VOICE_MOODS = [
  'Happy',
  'Romantic',
  'Angry',
  'Funny',
  'Sad',
  'Caring',
  'Surprise',
  'Laughing',
] as const;

// Strictly lock Motka/Choco/Jaggu to male voices & Motki to female voices so identities never mix!
const ALLOWED_MOTKA_VOICES = new Set(['Charon', 'Fenrir', 'Puck']);
const ALLOWED_MOTKI_VOICES = new Set(['Kore', 'Zephyr']);
const ALLOWED_CHOCO_VOICES = new Set(['Puck', 'Charon', 'Fenrir', 'Orus']);
const ALLOWED_JAGGU_VOICES = new Set(['Orus', 'Fenrir', 'Puck', 'Charon']);
const ALLOWED_NPC_VOICES = new Set(['Orus', 'Aoede', 'Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr']);

const VOICE_ACTION_TYPES = [
  'start_game',
  'pause_game',
  'resume_game',
  'switch_character',
  'move_character',
  'group_command',
  'navigate_zone',
  'find_nearest',
  'start_activity',
  'camera_control',
  'vehicle_control',
  'city_event',
  'home_control',
  'take_screenshot',
  'open_ui',
  'npc_interact',
  'run_routine',
  'update_setting',
  'plan_control',
  'device_action',
  'tv_play',
  'chat_only',
] as const;

const VOICE_MOVE_MODES = [
  'come_here',
  'follow_me',
  'stop',
  'return_home',
  'gather_house',
  'go_zone',
  'jump',
  'sit',
  'stand',
  'wave',
  'walk',
  'run',
  'call_companion',
  'introduce',
  'daily_routine',
  'divide_teams',
  'lie_down',
  'flip',
  'hold_hands',
  'slap',
  'propose',
  'pair_chat',
] as const;

const CITY_EVENT_KINDS = [
  'fair_festival',
  'park_concert',
  'food_festival',
  'sunset_cinematic',
  'night_party',
  'ai_surprise',
] as const;

const HOME_CONTROL_ACTIONS = [
  'decorate_villa',
  'lights_on',
  'lights_off',
  'party_lights',
  'tv_on',
  'smart_tv',
  'tv_off',
  'cook',
  'bedroom',
  'sofa_color',
] as const;

const VOICE_CAMERA_PRESETS = [
  'first_person',
  'third_person',
  'cinematic',
  'closeup',
  'free',
  'movie',
  'wide_city',
  'follow',
  'motka',
  'motki',
  'choco',
  'jaggu',
  'boxing_ring',
  'race_track',
  'house',
  'park',
  'mall',
  'restaurant',
  'stadium',
  'beach',
  'waterfall',
  'station',
  'airport',
] as const;

const VEHICLE_VARIANTS = [
  'sports',
  'luxury',
  'suv',
  'ev',
  'sedan',
  'police',
  'ambulance',
  'tractor',
  'moto',
  'scooter',
  'bicycle',
] as const;

const UI_DRAWER_KEYS = [
  'world_map',
  'activities',
  'memories',
  'character_settings',
  'ai_personality',
  'customize_game',
  'game_settings',
  'vehicles',
  'voice_studio',
  'multiplayer',
  'home_designer',
  'ai_studio',
  'missions',
  'smart_tv',
] as const;

const MOOD_ACTING_STYLES: Record<string, string> = {
  Happy: 'Cheerful, smiling, lively warm Indian tone with bright natural cadence',
  Romantic: 'Soft, affectionate, tender, slightly shy romantic tone speaking closely and warmly',
  Angry: 'Dramatically annoyed, firm, slightly raised pouty tone (still cute cartoon charm, never harsh)',
  Funny: 'Witty, cheeky, mischievous comedic timing with a grinning playful lilt',
  Sad: 'Gentle, soft, slightly wistful disappointed tone with a tender sigh',
  Caring: 'Warm, reassuring, loving, comforting voice full of genuine concern',
  Surprise: 'Bright sudden gasp of surprise, wide-eyed expressive pitch lift',
  Laughing: 'Giggling, laughing warmly mid-sentence with joyful chuckles',
};

function enhanceWithVocalBursts(text: string, mood: string): string {
  // Replace laughing emojis/markers with natural TTS vocal burst tag <laugh>
  let out = text
    .replace(/(?:😂|🤣|😆|😹)+/g, ' <laugh> ')
    .replace(/\b(?:haha|hahaha|hehe|hehehe|lol)\b/gi, '<laugh>')
    .replace(/(?:हाहाहा|हाहा|हीहीही|हीही)/g, '<laugh>')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (mood === 'Laughing' && !out.includes('<laugh>')) {
    out = `<laugh> ${out}`;
  } else if (mood === 'Surprise' && !out.includes('<gasp>')) {
    out = `<gasp> ${out}`;
  } else if ((mood === 'Romantic' || mood === 'Sad') && !out.includes('<breath>')) {
    out = `<breath> ${out}`;
  }
  return out;
}

const LIVE_MALE_VOICES: Record<string, string> = {
  Charon: 'hi-in-podcaster-12',
  Fenrir: 'hi-in-podcaster-8',
  Puck: 'hi-in-podcaster-2',
  Orus: 'hi-in-podcaster-8',
};

const LIVE_FEMALE_VOICES: Record<string, string> = {
  Kore: 'hi-in-podcaster-9',
  Zephyr: 'hi-in-assistant-9',
  Aoede: 'hi-in-assistant-9',
};

function pcm24kToWavBase64(pcm: Buffer, sampleRate = 24000): string {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * 2; // mono, 16-bit
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]).toString('base64');
}

async function synthesizeWithGeminiLive(
  text: string,
  voiceName: string,
  styleDirection: string,
): Promise<string | null> {
  const client = getNextApiClient('v1beta');
  const chunks: Buffer[] = [];
  let closeSession: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | null = null;

  try {
    const donePromise = new Promise<void>((resolve, reject) => {
      timer = setTimeout(() => {
        if (chunks.length > 0) resolve();
        else reject(new Error('429 gemini-4-live timed out'));
      }, 11000);

      void client.live
        .connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
            systemInstruction: `You are a real human Indian voice actor performing dialogue for a cozy game.
Style: ${styleDirection}.
CRITICAL RULES:
- Speak ONLY the exact dialogue line provided by the user. Do NOT add greetings, explanations, or extra words.
- Speak at a calm, normal, comfortable conversational speed — NOT fast or rushed.
- Keep pronunciation crystal clear in natural Hindi / Hinglish with genuine human warmth and emotion.`,
          },
          callbacks: {
            onmessage: (msg) => {
              for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  chunks.push(Buffer.from(part.inlineData.data, 'base64'));
                }
              }
              if (msg.serverContent?.turnComplete) {
                resolve();
              }
            },
            onerror: (err) => reject(err),
          },
        })
        .then((s) => {
          closeSession = () => s.close();
          s.sendClientContent({
            turns: [{ role: 'user', parts: [{ text }] }],
            turnComplete: true,
          });
        })
        .catch(reject);
    });

    await donePromise;
    if (chunks.length === 0) return null;
    return pcm24kToWavBase64(Buffer.concat(chunks), 24000);
  } finally {
    if (timer) clearTimeout(timer);
    try {
      closeSession?.();
    } catch {
      // ignore close errors
    }
  }
}

const app = express();
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(self)');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});
app.use(express.json({ limit: '15mb' }));

function extractJsonObject<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function mapApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key/i.test(msg) || /400/.test(msg) && /key/i.test(msg)) {
    return {
      status: 400,
      message: 'Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (/PERMISSION_DENIED|403/i.test(msg)) {
    return {
      status: 403,
      message: 'Permission denied. Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment or check quota in Settings > Secrets.',
    };
  }
  return { status: 500, message: msg || 'Upstream AI service error' };
}

const modelCooldownUntil = new Map<string, number>();
const RATE_LIMIT_COOLDOWN_MS = 3 * 60 * 1000;

function isModelCoolingDown(model: string): boolean {
  return Date.now() < (modelCooldownUntil.get(model) || 0);
}

function markModelRateLimited(model: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 429 || /429|RESOURCE_EXHAUSTED|Rate limit/i.test(msg)) {
    modelCooldownUntil.set(model, Date.now() + RATE_LIMIT_COOLDOWN_MS);
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Prevent unhandled rejection if the underlying SDK call settles after timeout
  promise.catch(() => {});
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return status === 429 || status === 503 || status === 500 || /429|503|RESOURCE_EXHAUSTED|high demand|Rate limit|timed out/i.test(msg);
}

async function createDialogueWithFallback(params: Record<string, unknown>): Promise<{ output_text?: string }> {
  const models = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;
  let lastErr: unknown;
  // Try across models and rotated API keys
  for (let attempt = 0; attempt < apiKeyPool.length * models.length; attempt++) {
    const model = models[attempt % models.length];
    if (isModelCoolingDown(model)) continue;
    const client = getNextApiClient();
    try {
      const res = await withTimeout(
        client.interactions.create({ ...params, model } as Parameters<typeof client.interactions.create>[0]),
        20000,
        model,
      );
      return res as { output_text?: string };
    } catch (err) {
      lastErr = err;
      markModelRateLimited(model, err);
      if (!isRetryableModelError(err)) throw err;
    }
  }
  throw lastErr ?? new Error('429 All AI models temporarily cooling down');
}

function formatTraits(label: string, traits: Record<string, number> | undefined): string {
  if (!traits) return `${label}: balanced playful warmth`;
  return `${label}: Humor ${traits.humor ?? 75}%, Mischief ${traits.mischief ?? 65}%, Affection ${traits.affection ?? 85}%, Stubbornness ${traits.stubbornness ?? 45}%, Empathy ${traits.empathy ?? 80}%, Chatteriness ${traits.chatteriness ?? 75}%`;
}

const compiledPacks = new Map<string, { json: string; buf: Buffer; sha256: string }>();

for (const pack of WORLD_PACKS_CATALOG) {
  const payload = {
    packId: pack.id,
    version: '3.0.0',
    number: pack.number,
    titleEn: pack.titleEn,
    titleHi: pack.titleHi,
    sizeMb: pack.sizeMb,
    sceneLayer: pack.sceneLayer,
    assets: pack.assets,
    lodProfile: {
      geometryQuality: 'hd',
      anisotropy: 8,
      shaderTier: 'pbr_aces',
      meshNodes: Array.from({ length: 64 }, (_, idx) => ({
        node: `${pack.id}_node_${idx + 1}`,
        tier: idx % 2 === 0 ? 'lod0' : 'lod1',
        scale: [1, 1, 1],
      })),
    },
  };
  const json = JSON.stringify(payload);
  const buf = Buffer.from(json, 'utf8');
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  compiledPacks.set(pack.id, { json, buf, sha256 });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    version: '5.0.0',
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    packsCount: WORLD_PACKS_CATALOG.length,
    multiplayerRooms: multiplayerRooms.size,
  });
});

app.get('/api/packs', (_req: Request, res: Response) => {
  res.json({
    version: '5.0.0',
    baseAppSizeMb: BASE_APP_SIZE_MB,
    packs: WORLD_PACKS_CATALOG.map((p) => ({
      ...p,
      byteLength: compiledPacks.get(p.id)?.buf.byteLength ?? 0,
      sha256: compiledPacks.get(p.id)?.sha256 ?? '',
    })),
  });
});

app.get('/api/packs/:packId', async (req: Request, res: Response) => {
  const packId = String(req.params.packId || '');
  const entry = compiledPacks.get(packId);
  if (!entry) {
    return res.status(404).json({ error: `Unknown pack: ${packId}` });
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', String(entry.buf.byteLength));
  res.setHeader('X-Pack-Sha256', entry.sha256);
  res.setHeader('Cache-Control', 'no-store');

  // Stream in realistic chunks so client ReadableStream displays smooth byte progress
  const chunkSize = Math.max(512, Math.ceil(entry.buf.byteLength / 6));
  for (let offset = 0; offset < entry.buf.byteLength; offset += chunkSize) {
    const slice = entry.buf.subarray(offset, offset + chunkSize);
    res.write(slice);
    await new Promise((r) => setTimeout(r, 45));
  }
  res.end();
});

app.post('/api/chat/autonomous', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
    }

    const {
      timeOfDay = 'afternoon',
      weather = 'sunny',
      activeActivity = 'garden_talk',
      activeZone = 'meadow',
      moodMotka = 'Happy',
      moodMotki = 'Playful',
      bondScore = 75,
      category,
      languagePref = 'hindi',
      recentHistory = [],
      memoriesMotka = [],
      memoriesMotki = [],
      sharedMemories = [],
      personalityMotka,
      personalityMotki,
      evolutionMotka,
      evolutionMotki,
      surprises = [],
      nameMotka = 'मोटका',
      nameMotki = 'मोटकी',
      nameChoco = 'चोको',
      nameJaggu = 'जग्गू',
      initiator,
      pairFocus = 'all',
      aiBrains,
      playerProfile,
    } = req.body ?? {};

    const chosenCategory =
      CATEGORIES.includes(category) ? category : CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const validSpeakers = ['motka', 'motki', 'choco', 'jaggu'] as const;
    const chosenInitiator = validSpeakers.includes(initiator)
      ? initiator
      : pairFocus === 'choco_jaggu'
      ? (Math.random() < 0.5 ? 'choco' : 'jaggu')
      : pairFocus === 'motka_motki'
      ? (Math.random() < 0.5 ? 'motka' : 'motki')
      : validSpeakers[Math.floor(Math.random() * validSpeakers.length)];

    const recentLines = (Array.isArray(recentHistory) ? recentHistory.slice(-10) : [])
      .map((t: { speaker?: string; text?: string }) => `${t.speaker}: ${t.text}`)
      .join('\n');

    const memMotka = (Array.isArray(memoriesMotka) ? memoriesMotka.slice(-5) : [])
      .map((m: { text?: string }) => `- ${m.text}`)
      .join('\n');
    const memMotki = (Array.isArray(memoriesMotki) ? memoriesMotki.slice(-5) : [])
      .map((m: { text?: string }) => `- ${m.text}`)
      .join('\n');
    const memShared = (Array.isArray(sharedMemories) ? sharedMemories.slice(-4) : [])
      .map((m: { text?: string }) => `- ${m.text}`)
      .join('\n');

    const evoMotkaStr = evolutionMotka
      ? `Favorites: ${evolutionMotka.favoriteActivity}, ${evolutionMotka.favoriteFood}, Style: ${evolutionMotka.conversationStyle} (Lv ${evolutionMotka.evolutionLevel ?? 1})`
      : '';
    const evoMotkiStr = evolutionMotki
      ? `Favorites: ${evolutionMotki.favoriteActivity}, ${evolutionMotki.favoriteFood}, Style: ${evolutionMotki.conversationStyle} (Lv ${evolutionMotki.evolutionLevel ?? 1})`
      : '';
    const activeSurpriseStr =
      Array.isArray(surprises) && surprises.length > 0
        ? `Recent City Surprise: ${surprises[0]?.title ?? ''} at ${surprises[0]?.zone ?? ''}`
        : '';

    const langRule =
      languagePref === 'english'
        ? 'Write natural cute conversational English.'
        : languagePref === 'hinglish'
        ? 'Write natural cozy Hinglish (Hindi written in Roman script, cute everyday tone).'
        : 'Write natural, lively, everyday conversational Hindi in Devanagari script (occasional tiny cute Hinglish word like sorry, cutie, coffee, boxing, racing, tractor is natural).';

    const randomSeedFactor = Math.floor(Math.random() * 999999);
    const systemInstruction = `You are the Super AI Brain 5.0 behind FOUR adorable, independent 3D companions living in a MASSIVE REAL LIVING 3D WORLD with their supreme controller **Boss (बॉस)** and visiting users/friends (CRITICAL RULE: ONLY address the controller as **बॉस / Boss** — NEVER use Kishor, Sonia, किशोर, सोनिया, or Commander!):
- **2-Floor Luxury Modern Villa**: Living Room (house_living) with Smart Mini TV, Modern Kitchen (house_kitchen), Upstairs Bedroom (house_bedroom), RGB Gaming & Music Studio (house_gaming / house_music), Library (house_library), Bathroom (house_bathroom), Backyard Swimming Pool (house_pool), Porch (house).
- **Grand Mela & Mega City**: Grand Mela / Amusement Park (amusement_park) with Giant Rotating Jhula Ferris Wheel, Swinging Dragon Ride, Carousel & Mela Stalls for \`mela_ride\`; Championship Boxing Ring Arena (boxing_ring) for Boxing (boxing), Turbo F1 Racing Circuit (race_track) for Car Racing (racing), Crystal Fishing Pond & Sunset Pier (pond_pier) for Fishing (fishing), Downtown Skyscrapers & Hotel (city_skyline / hotel), Bistro Restaurant (restaurant), Grand Shopping Mall (mall), Starlight Cinema (cinema), Central Fountain Park (park), Grand Stadium (stadium) for Cricket (cricket) and Badminton (badminton).
- **Sky & Outer Space**: 3D Explorer Airplane Sky Tour (\`airplane_tour\` at \`sky_tour\`) where all 4 friends fly over the world, and 3D Space Rocket Galaxy Explorer (\`space_galaxy\` at \`outer_space\`) orbiting outside Earth past Moon, Mars, Saturn, Jupiter & Spiral Galaxy!
- **Transit & Nature**: Railway Station (railway_station), Airport (airport), Highway & Petrol Station (petrol_station / road), Green Village & Farm Tractor (village), Waterfall (waterfall), Beach (beach), Daisy Meadow (meadow), Tea & Cookie Rug (tea_rug), Pine Forest (forest).

Characters:
1. **${nameMotka} (motka)** — Chubby caramel-brown bear with daisy crown. Deeply in love with Motki (sweet romantic love story, holds hands, proposes, playful teasing), funny, bold boxer & driver, devoted and obedient to Boss.
2. **${nameMotki} (motki)** — Chubby cream panda with dark brown ears & scarf. Sweet, witty, romantic & adorably sassy with Motka, smart strategist, loves Mela Jhula rides, pond fishing, waterfall photos & serving Boss warmly.
3. **${nameChoco} (choco)** — Energetic brown-caramel bear buddy in a teal cap & bandana. Hilarious foodie & boxing hype-man, cracks jokes with Jaggu, challenges Motka on the race track, super loyal to Boss & friendly to guests.
4. **${nameJaggu} (jaggu)** — Cool slate-blue buddy in an orange headband. Clever prankster, turbo F1 & tractor mechanic, loves Dragon Jhula rides at the Mela & witty banter with Choco!

CRITICAL RULES:
- Session Random Seed: ${randomSeedFactor} (100% fresh, non-repetitive, exciting banter!).
- Pair focus requested: ${pairFocus} (if 'motka_motki', focus on Motka & Motki's cute romantic love story; if 'choco_jaggu', focus on Choco & Jaggu's hilarious buddy banter; otherwise let all 4 interact naturally!).
- NEVER use the words "Commander", "कमांडर", "Kishor", "किशोर", "Sonia", or "सोनिया"! ONLY address the world controller as **बॉस / Boss**!
- Generate a FRESH, ORIGINAL, natural 2-to-4 turn mini-conversation. NEVER repeat lines from recent history!
- Start the conversation with **${chosenInitiator}**.
- Category theme: **${chosenCategory}**.
- ${langRule}
- Each spoken line should be SHORT, expressive, punchy (6–18 words), perfect for real Hindi voice acting!
- Avoid hashtags, markdown, excessive emojis (0–1 max), or narrator text.
- React naturally to the current weather (${weather}) and time (${timeOfDay}).
- Choose emotion from: ${EMOTIONS.join(', ')} and voiceMood from: ${VOICE_MOODS.join(', ')}.
- Suggest next fitting activity from: ${ACTIVITIES.join(', ')} and zone from: ${ZONES.join(', ')}.
- Respond ONLY with valid JSON matching the requested schema.`;

    const brainContext = aiBrains
      ? `AI Brains: Motka(goal="${aiBrains.motka?.currentGoal || ''}", mood=${aiBrains.motka?.mood || moodMotka}, curiosity=${aiBrains.motka?.curiosity ?? 80}), Motki(goal="${aiBrains.motki?.currentGoal || ''}", mood=${aiBrains.motki?.mood || moodMotki}), Choco(goal="${aiBrains.choco?.currentGoal || ''}"), Jaggu(goal="${aiBrains.jaggu?.currentGoal || ''}")`
      : '';
    const activeVisitor = playerProfile?.displayName && !/^(kishor|sonia|commander)$/i.test(playerProfile.displayName)
      ? `${playerProfile.displayName} (ID: ${playerProfile.playerTag || 'MM-BOSS01'})`
      : 'बॉस (Boss)';

    const prompt = `Current World Context:
- World Controller: ${activeVisitor} (Only call the controller बॉस / Boss)
- Time of day: ${timeOfDay}
- Weather: ${weather}
- Current Activity: ${activeActivity} at ${activeZone}
- Relationship Bond: ${bondScore}/100
- ${nameMotka}'s mood: ${moodMotka} | ${formatTraits(nameMotka, personalityMotka)} ${evoMotkaStr ? `| ${evoMotkaStr}` : ''}
- ${nameMotki}'s mood: ${moodMotki} | ${formatTraits(nameMotki, personalityMotki)} ${evoMotkiStr ? `| ${evoMotkiStr}` : ''}
${brainContext ? `- ${brainContext}` : ''}
${activeSurpriseStr ? `- ${activeSurpriseStr}` : ''}

Recent Dialogue (DO NOT REPEAT):
${recentLines || '(Fresh morning start!)'}

${nameMotka}'s Memories:
${memMotka || '- Still making new memories.'}

${nameMotki}'s Memories:
${memMotki || '- Still making new memories.'}

Shared Moments:
${memShared || '- Just enjoying the cozy world.'}

Generate the next lively autonomous exchange about "${chosenCategory}" initiated by ${chosenInitiator}.`;

    const interaction = await createDialogueWithFallback({
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            turns: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu'] },
                  text: { type: 'string' },
                  emotion: { type: 'string', enum: [...EMOTIONS] },
                  voiceMood: { type: 'string', enum: [...VOICE_MOODS] },
                  voiceStyle: { type: 'string' },
                },
                required: ['speaker', 'text', 'emotion', 'voiceMood', 'voiceStyle'],
              },
            },
            category: { type: 'string', enum: [...CATEGORIES] },
            suggestedActivity: { type: 'string', enum: [...ACTIVITIES] },
            suggestedZone: { type: 'string', enum: [...ZONES] },
            motkaZone: { type: 'string', enum: [...ZONES] },
            motkiZone: { type: 'string', enum: [...ZONES] },
            activitySummary: { type: 'string' },
            newMemoryMotka: { type: 'string' },
            newMemoryMotki: { type: 'string' },
            memoryKind: {
              type: 'string',
              enum: ['moment', 'grudge', 'sweet', 'player', 'lesson', 'fun'],
            },
            bondDelta: { type: 'integer' },
          },
          required: [
            'turns',
            'category',
            'suggestedActivity',
            'suggestedZone',
            'activitySummary',
            'bondDelta',
          ],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed || !Array.isArray(parsed.turns) || parsed.turns.length === 0) {
      return res.status(502).json({ error: 'Received incomplete dialogue from AI.' });
    }

    res.json(parsed);
  } catch (err) {
    const { status, message } = mapApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/chat/player', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
    }

    const {
      message = '',
      target = 'both', // 'motka' | 'motki' | 'both'
      timeOfDay = 'afternoon',
      weather = 'sunny',
      activeActivity = 'garden_talk',
      activeZone = 'meadow',
      moodMotka = 'Happy',
      moodMotki = 'Happy',
      bondScore = 75,
      recentHistory = [],
      memoriesMotka = [],
      memoriesMotki = [],
      sharedMemories = [],
      personalityMotka,
      personalityMotki,
      nameMotka = 'मोटका',
      nameMotki = 'मोटकी',
      nameChoco = 'चोको',
      nameJaggu = 'जग्गू',
      playerProfile,
      aiBrains,
    } = req.body ?? {};

    if (!String(message).trim()) {
      return res.status(400).json({ error: 'Message is empty.' });
    }

    const recentLines = (Array.isArray(recentHistory) ? recentHistory.slice(-10) : [])
      .map((t: { speaker?: string; text?: string }) => `${t.speaker}: ${t.text}`)
      .join('\n');

    const memLines = [
      ...(Array.isArray(memoriesMotka) ? memoriesMotka.slice(-4).map((m: { text?: string }) => `[${nameMotka}] ${m.text}`) : []),
      ...(Array.isArray(memoriesMotki) ? memoriesMotki.slice(-4).map((m: { text?: string }) => `[${nameMotki}] ${m.text}`) : []),
      ...(Array.isArray(sharedMemories) ? sharedMemories.slice(-3).map((m: { text?: string }) => `[Shared] ${m.text}`) : []),
    ].join('\n');

    const targetRule =
      target === 'motka'
        ? `User is talking ONLY to ${nameMotka} (motka). Return 1 turn with speaker="motka".`
        : target === 'motki'
        ? `User is talking ONLY to ${nameMotki} (motki). Return 1 turn with speaker="motki".`
        : target === 'choco'
        ? `User is talking ONLY to ${nameChoco} (choco). Return 1 turn with speaker="choco".`
        : target === 'jaggu'
        ? `User is talking ONLY to ${nameJaggu} (jaggu). Return 1 turn with speaker="jaggu".`
        : target === 'choco_jaggu'
        ? `User is talking to buddies ${nameChoco} (choco) and ${nameJaggu} (jaggu). Return 2 playful turns between choco and jaggu.`
        : target === 'all'
        ? `User is talking to the whole squad (motka, motki, choco, jaggu). Return 2 to 4 lively turns across them.`
        : `User is talking to BOTH ${nameMotka} and ${nameMotki}. Return 2 natural romantic/playful back-and-forth turns.`;

    const systemInstruction = `You are roleplaying FOUR adorable living 3D companions whose sole supreme controller is **Boss (बॉस)**, and who also chat warmly with normal visiting users/guests:
- **${nameMotka} (motka)**: Chubby caramel bear with a daisy flower crown. Funny, mischievous, deeply romantic with Motki, loves boxing, tractor/racing & Mela rides.
- **${nameMotki} (motki)**: Chubby sweet cream panda with dark brown ears and brown scarf. Sweet, witty, sassy, loving, loves Mela Jhula, pond fishing & Motka.
- **${nameChoco} (choco)**: Cheerful brown-caramel bear buddy with teal cap & bandana. Foodie, boxing hype-man, best pal of Jaggu.
- **${nameJaggu} (jaggu)**: Cool slate-blue companion with orange headband. Clever prankster, mechanic, loves Dragon ride, racing & fishing with Choco.

${targetRule}

NAME & LANGUAGE RULE (STRICT):
- ONLY address the controller as **बॉस / Boss** (unless a guest user specifies their own name; NEVER call anyone Kishor, Sonia, किशोर, सोनिया, or Commander!).
- Obey Boss instantly & cheerfully!
- Automatically detect the player's language (Hindi Devanagari, Hinglish Roman Hindi, English, or any regional Indian language) and respond in the EXACT SAME language & script!
- Keep each line natural, warm, concise (7–22 words), expressive for real voice synthesis.
- Map places/actions when asked: sit/baitho -> sit; stand/utho -> stand; walk/chalo -> walk; mela/jhula/dragon -> mela_ride@amusement_park; boxing -> boxing@boxing_ring; racing -> racing@race_track; fishing/pond -> fishing@pond_pier; propose -> propose; hold hands -> hold_hands; slap -> slap; kitchen/cook -> cook@house_kitchen; gaming -> gaming@house_gaming; pool -> swim_pool@house_pool; cricket -> cricket@stadium; badminton -> badminton@park; waterfall -> photo_shoot@waterfall; mall -> shop_mall@mall; restaurant -> eat_food@restaurant; beach -> beach_chill@beach.
- Record memorable lines in newMemory!
- Choose voiceMood from: ${VOICE_MOODS.join(', ')}.
- Respond ONLY with valid JSON.`;

    const speakerLabel =
      playerProfile?.displayName && !/^(kishor|sonia|commander)$/i.test(playerProfile.displayName)
        ? `${playerProfile.displayName} (${playerProfile.playerTag || 'MM-BOSS01'})`
        : 'बॉस (Boss)';
    const prompt = `Active User: ${speakerLabel} | Controller: बॉस (Boss) | World: ${timeOfDay}, ${weather}, ${activeActivity} at ${activeZone}. Bond: ${bondScore}/100.
Moods: ${nameMotka}=${moodMotka}, ${nameMotki}=${moodMotki}.
${aiBrains ? `Brains: Motka="${aiBrains.motka?.currentGoal || ''}", Motki="${aiBrains.motki?.currentGoal || ''}", Choco="${aiBrains.choco?.currentGoal || ''}", Jaggu="${aiBrains.jaggu?.currentGoal || ''}"` : ''}
${formatTraits(nameMotka, personalityMotka)}
${formatTraits(nameMotki, personalityMotki)}

Recent History:
${recentLines || '(Start of conversation)'}

Memories:
${memLines || '(None yet)'}

User says: "${String(message).trim()}"`;

    const interaction = await createDialogueWithFallback({
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            turns: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu'] },
                  text: { type: 'string' },
                  emotion: { type: 'string', enum: [...EMOTIONS] },
                  voiceMood: { type: 'string', enum: [...VOICE_MOODS] },
                  voiceStyle: { type: 'string' },
                },
                required: ['speaker', 'text', 'emotion', 'voiceMood', 'voiceStyle'],
              },
            },
            detectedLanguage: {
              type: 'string',
              enum: ['hindi', 'hinglish', 'english'],
            },
            suggestedActivity: { type: 'string', enum: [...ACTIVITIES] },
            suggestedZone: { type: 'string', enum: [...ZONES] },
            newMemory: {
              type: 'object',
              properties: {
                owner: { type: 'string', enum: ['motka', 'motki', 'shared'] },
                text: { type: 'string' },
                kind: {
                  type: 'string',
                  enum: ['moment', 'grudge', 'sweet', 'player', 'lesson', 'fun'],
                },
                emotion: { type: 'string', enum: [...EMOTIONS] },
              },
              required: ['owner', 'text', 'kind', 'emotion'],
            },
            bondDelta: { type: 'integer' },
          },
          required: ['turns', 'detectedLanguage', 'bondDelta'],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed || !Array.isArray(parsed.turns) || parsed.turns.length === 0) {
      return res.status(502).json({ error: 'Received incomplete reply from AI.' });
    }

    res.json(parsed);
  } catch (err) {
    const { status, message } = mapApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        audioBase64: '',
        fallback: true,
        speaker: req.body?.speaker || 'motka',
        voiceMood: 'Happy',
      });
    }

    const {
      text = '',
      speaker = 'motka',
      emotion = 'Happy',
      voiceMood = '',
      voiceStyle = '',
      voiceId = '',
      language = 'hi-IN',
    } = req.body ?? {};

    const rawText = String(text).trim();
    if (!rawText) {
      return res.status(400).json({ error: 'Text is required for TTS.' });
    }

    // Strict locked Voice Identity enforcement: Motka/Choco/Jaggu male voices, Motki female voices
    const isNpc = speaker === 'npc';
    const isMotka = speaker === 'motka';
    const isChoco = speaker === 'choco';
    const isJaggu = speaker === 'jaggu';
    const isMaleNpc = isNpc && (voiceId === 'Orus' || voiceId === 'Fenrir' || voiceId === 'Puck' || voiceId === 'Charon');
    const voice = isNpc
      ? ALLOWED_NPC_VOICES.has(voiceId) ? voiceId : 'Orus'
      : isChoco
      ? ALLOWED_CHOCO_VOICES.has(voiceId) ? voiceId : 'Puck'
      : isJaggu
      ? ALLOWED_JAGGU_VOICES.has(voiceId) ? voiceId : 'Orus'
      : isMotka
      ? ALLOWED_MOTKA_VOICES.has(voiceId) ? voiceId : 'Charon'
      : ALLOWED_MOTKI_VOICES.has(voiceId) ? voiceId : 'Kore';

    const resolvedMood = VOICE_MOODS.includes(voiceMood)
      ? voiceMood
      : emotion === 'Angry' || emotion === 'Annoyed'
      ? 'Angry'
      : emotion === 'Sad'
      ? 'Sad'
      : emotion === 'Surprised'
      ? 'Surprise'
      : emotion === 'Caring'
      ? 'Caring'
      : emotion === 'Shy'
      ? 'Romantic'
      : emotion === 'Playful'
      ? 'Funny'
      : 'Happy';

    const expressiveText = enhanceWithVocalBursts(rawText, resolvedMood);

    const identityPersona = isNpc
      ? `Living City Citizen NPC (${voiceStyle || 'warm friendly Indian resident'})`
      : isChoco
      ? 'Choco: Energetic, upbeat, warm young Indian male companion voice actor with cheerful brotherly banter'
      : isJaggu
      ? 'Jaggu: Clever, witty, confident young Indian male buddy voice actor with playful mischievous flair'
      : isMotka
      ? 'Motka: Professional studio-grade human male voice actor, rich, warm, deeply emotional, engaging and natural Indian boyfriend conversational performance'
      : 'Motki: Professional studio-grade human female voice actor, sweet, melodic, captivating, emotionally expressive Indian girlfriend conversational performance';

    const moodDirection = MOOD_ACTING_STYLES[resolvedMood] || MOOD_ACTING_STYLES.Happy;
    const fullStyle = voiceStyle
      ? `${identityPersona}. Voice mood: ${resolvedMood} (${moodDirection}). Nuance: ${voiceStyle}`
      : `${identityPersona}. Voice mood: ${resolvedMood} (${moodDirection}).`;

    const hasDevanagari = /[\u0900-\u097F]/.test(expressiveText);
    const resolvedLang = hasDevanagari ? 'hi-IN' : language === 'english' ? 'en-IN' : 'hi-IN';

    // 1. Primary: Gemini 4 Live Native Audio with authentic Indian hi-IN voices (normal conversational speed)
    const liveVoiceName = isNpc
      ? (isMaleNpc ? LIVE_MALE_VOICES[voice] || 'hi-in-podcaster-8' : LIVE_FEMALE_VOICES[voice] || 'hi-in-assistant-9')
      : isChoco
      ? LIVE_MALE_VOICES[voice] || 'hi-in-podcaster-2'
      : isJaggu
      ? LIVE_MALE_VOICES[voice] || 'hi-in-podcaster-8'
      : isMotka
      ? LIVE_MALE_VOICES[voice] || 'hi-in-podcaster-12'
      : LIVE_FEMALE_VOICES[voice] || 'hi-in-podcaster-9';

    let audioBase64: string | null = null;
    let usedModel = 'gemini-4-live';
    let lastTtsErr: unknown = null;

    if (!isModelCoolingDown('gemini-4-live')) {
      for (let k = 0; k < apiKeyPool.length; k++) {
        try {
          const cleanLine = rawText.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
          audioBase64 = await synthesizeWithGeminiLive(cleanLine, liveVoiceName, fullStyle);
          if (audioBase64) break;
        } catch (err) {
          lastTtsErr = err;
          markModelRateLimited('gemini-4-live', err);
          if (!isRetryableModelError(err)) break;
        }
      }
    }

    // 2. Fallback: gemini-3.8-flash-tts / gemini-3.8-flash-lite-tts across key pool
    if (!audioBase64) {
      const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;
      for (let attempt = 0; attempt < apiKeyPool.length * ttsModels.length; attempt++) {
        const ttsModel = ttsModels[attempt % ttsModels.length];
        if (isModelCoolingDown(ttsModel)) continue;
        const client = getNextApiClient('v1beta');
        try {
          const interaction = await withTimeout(
            client.interactions.create({
              model: ttsModel,
              input: [
                {
                  type: 'text',
                  text: expressiveText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: `${fullStyle}. Speak at a calm, normal, clear conversational pace (not fast).`,
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language: resolvedLang,
                    voice,
                  },
                ],
              },
              store: false,
            }),
            9000,
            ttsModel,
          );
          if (interaction?.output_audio?.data) {
            audioBase64 = interaction.output_audio.data;
            usedModel = ttsModel;
            break;
          }
        } catch (err) {
          lastTtsErr = err;
          markModelRateLimited(ttsModel, err);
          if (!isRetryableModelError(err)) throw err;
        }
      }
    }

    if (!audioBase64) {
      return res.json({
        audioBase64: '',
        fallback: true,
        speaker,
        voice: usedModel === 'gemini-4-live' ? liveVoiceName : voice,
        model: 'native-fallback',
        voiceMood: resolvedMood,
      });
    }

    res.json({
      audioBase64,
      mimeType: 'audio/wav',
      speaker,
      voice: usedModel === 'gemini-4-live' ? liveVoiceName : voice,
      model: usedModel,
      voiceMood: resolvedMood,
    });
  } catch {
    res.json({
      audioBase64: '',
      fallback: true,
      speaker: req.body?.speaker || 'motka',
      voiceMood: 'Happy',
    });
  }
});

app.post('/api/transcribe', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
    }

    const { audioBase64 = '', mimeType = 'audio/webm' } = req.body ?? {};
    const cleanAudio = String(audioBase64 || '').trim();
    if (!cleanAudio) {
      return res.status(400).json({ error: 'Audio data is required.' });
    }
    if (cleanAudio.length > 12_000_000) {
      return res.status(413).json({ error: 'Audio clip is too large. Keep clips under 30 seconds.' });
    }

    const rawMime = String(mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
    const ALLOWED_AUDIO_MIMES = new Set([
      'audio/webm',
      'audio/mp4',
      'audio/ogg',
      'audio/wav',
      'audio/mpeg',
      'audio/mp3',
      'audio/aac',
    ]);
    const safeMime = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

    let lastErr: unknown = null;
    let transcript = '';
    for (let attempt = 0; attempt < apiKeyPool.length; attempt++) {
      const client = getNextApiClient('v1beta');
      try {
        const interaction = await withTimeout(
          client.interactions.create({
            model: 'gemini-3.5-transcribe',
            input: [
              {
                type: 'audio',
                data: cleanAudio,
                mime_type: safeMime,
              },
              {
                type: 'text',
                text: 'Transcribe the exact spoken words accurately in their original language (Hindi in Devanagari or Hinglish/English). If the audio is silent or only background noise, return an empty string.',
              },
            ],
            store: false,
          }),
          12000,
          'gemini-3.5-transcribe',
        );
        transcript = (interaction.output_text || '').trim();
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (!isRetryableModelError(err)) throw err;
      }
    }

    if (lastErr) throw lastErr;
    res.json({ text: transcript });
  } catch (err) {
    const { status, message } = mapApiError(err);
    res.status(status).json({ error: message });
  }
});

// --- VOICE UNIVERSE 5.0: Central AI Commander Endpoint ---
app.post('/api/voice/commander', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
    }

    const {
      transcript = '',
      speakerProfileName = 'Player',
      screen = 'playing',
      gameMode = 'auto',
      isPaused = false,
      isDriving = false,
      timeOfDay = 'afternoon',
      weather = 'sunny',
      activeZone = 'meadow',
      activeActivity = 'walk_together',
      moodMotka = 'Happy',
      moodMotki = 'Playful',
      bondScore = 80,
      nameMotka = 'मोटका',
      nameMotki = 'मोटकी',
      nameChoco = 'चोको',
      nameJaggu = 'जग्गू',
      recentHistory = [],
      memoriesMotka = [],
      memoriesMotki = [],
      sharedMemories = [],
      npcs = [],
      routines = [],
      contextMemory = null,
    } = req.body ?? {};

    const cleanTranscript = String(transcript).trim().slice(0, 750);
    if (!cleanTranscript) {
      return res.status(400).json({ error: 'Voice transcript is empty.' });
    }

    const npcListStr = (Array.isArray(npcs) ? npcs : [])
      .map((n: { id?: string; name?: string; nameHi?: string; occupation?: string; homeZone?: string }) =>
        `${n.id}: ${n.name} (${n.nameHi}, ${n.occupation}, at ${n.homeZone})`,
      )
      .join('\n');

    const routineListStr = (Array.isArray(routines) ? routines : [])
      .map((r: { id?: string; name?: string; triggerPhrase?: string; zone?: string; activity?: string }) =>
        `${r.id}: "${r.triggerPhrase}" (${r.name} -> ${r.activity}@${r.zone})`,
      )
      .join('\n');

    const recentLines = (Array.isArray(recentHistory) ? recentHistory.slice(-8) : [])
      .map((t: { speaker?: string; text?: string }) => `${t.speaker}: ${t.text}`)
      .join('\n');

    const memLines = [
      ...(Array.isArray(memoriesMotka) ? memoriesMotka.slice(-4).map((m: { text?: string }) => `[${nameMotka}] ${m.text}`) : []),
      ...(Array.isArray(memoriesMotki) ? memoriesMotki.slice(-4).map((m: { text?: string }) => `[${nameMotki}] ${m.text}`) : []),
      ...(Array.isArray(sharedMemories) ? sharedMemories.slice(-3).map((m: { text?: string }) => `[Shared] ${m.text}`) : []),
    ].join('\n');

    const ctxStr = contextMemory
      ? `LastCharacter=${contextMemory.lastMentionedCharacter || 'none'}, LastDestination=${contextMemory.lastDestination || 'none'}, LastActivity=${contextMemory.lastActivity || 'none'}, PendingClarification=${JSON.stringify(contextMemory.pendingClarification || null)}`
      : 'Fresh context';

    const rawSpeaker = String(speakerProfileName || '').trim();
    const isGuestUser = /^(user|guest)$/i.test(rawSpeaker);
    const activeSpeakerLabel = isGuestUser
      ? 'Normal User / Guest'
      : 'Boss (बॉस)';
    const systemInstruction = `You are **Universal AI Voice Brain 5.0**, the central natural-language operating system for **Motka & Motki – ONE VOICE COMPLETE WORLD CONTROL**.
The active speaker is **${activeSpeakerLabel}**. The supreme controller of this world is **Boss (बॉस)**!
STRICT IDENTITY & OBEDIENCE RULE:
- ONLY call the controller **बॉस / Boss** (and NEVER call anyone किशोर, सोनिया, Kishor, Sonia, Commander, or कमांडर!).
- If a normal user/guest talks politely to Motka, Motki, Choco, Jaggu, or any NPC citizen, let that character or NPC chat naturally with them by voice!
- If **Boss** gives ANY order ("ये करो", "वो करो", "उठो", "बैठो", "चलो", "दौड़ो", "नाचो", "कूदो", "ट्रैक्टर लाओ", "मेले चलो", "झूले पर बैठो", "ड्रैगन झूला चलाओ", "छोटा टीवी खोलो", "YouTube पर गाना चलाओ"), ALL targeted characters MUST OBEY IMMEDIATELY in \`actions[]\` so they physically execute it on screen!

CHARACTERS & NPCS:
- **motka** (${nameMotka}): Chubby playful caramel bear, flower crown, romantic with Motki, loves boxing, car racing, Mela Jhula & obeys Boss instantly.
- **motki** (${nameMotki}): Chubby sweet cream panda, brown scarf, smart, caring, romantic with Motka, loves Mela, pond fishing, mall & photoshoots.
- **choco** (${nameChoco}): Energetic caramel bear buddy, teal cap & bandana, foodie, boxing cheerleader & Jaggu's best pal.
- **jaggu** (${nameJaggu}): Cool slate-blue buddy, orange headband, clever prankster, F1/tractor mechanic & Dragon ride lover.
- **NPCs** in the city:
${npcListStr || '(Default city citizens)'}

SAVED VOICE ROUTINES:
${routineListStr || '(None)'}

CONTEXTUAL MEMORY:
${ctxStr}
- If PendingClarification exists, resolve both pending destination/activity AND character!
- Resolve pronouns ("usey/usko/him/her" -> LastCharacter; "wahan/there/same place" -> LastDestination).

VALID ACTION TYPES (strictly choose from [${VOICE_ACTION_TYPES.join(', ')}]):
1. **move_character / group_command**:
   - target: 'motka' | 'motki' | 'choco' | 'jaggu' | 'both' (Motka+Motki) | 'choco_jaggu' (Choco+Jaggu) | 'all' (All 4 companions)
   - moveMode in [${VOICE_MOVE_MODES.join(', ')}]
   - exceptions: optional array of excluded CharacterIds from ['motka', 'motki', 'choco', 'jaggu']
   - Always honor everyday Boss commands immediately: 'stand', 'sit', 'walk', 'run', 'stop', 'come_here', 'follow_me', 'jump', 'wave', 'lie_down', 'flip', 'hold_hands', 'slap', 'propose', 'pair_chat', 'return_home', 'gather_house', 'call_companion', 'introduce', 'daily_routine', 'divide_teams'.
2. **navigate_zone / find_nearest / start_activity**:
   - Valid zones: [${ZONES.join(', ')}] (including 'amusement_park', 'boxing_ring', 'race_track', 'pond_pier', 'village')
   - Valid activities: [${ACTIVITIES.join(', ')}] (including 'mela_ride', 'boxing', 'racing', 'fishing', 'propose', 'hold_hands', 'slap')
   - MELA & RIDES: "मेले में जाओ / मेला घूमने चलो / झूले पर बैठो / ड्रैगन झूला चलाओ / बड़ा झूला झूलो / जलेबी चाट खाओ मेले में" -> \`start_activity('mela_ride', zone='amusement_park')\` + set \`rideKind\`: 'dragon' for Dragon ride, 'ferris' for giant Jhula/Ferris wheel, 'carousel' for Merry-go-round, or 'all' when all go together!
   - AIRPLANE & SPACE: "हवाई जहाज़ में बैठो / एरोप्लेन में दुनिया घूमो / ऊपर जाओ / रियल पृथ्वी देखो" -> \`start_activity('airplane_tour', zone='sky_tour')\` (and optionally \`flightTarget\`: 'stratosphere' for high-altitude Earth horizon, 'city', 'beach', or 'mela'); "रॉकेट में बैठो / पृथ्वी से बाहर अंतरिक्ष / गैलेक्सी / चाँद / मंगल / शनि / बृहस्पति घूमो" -> \`start_activity('space_galaxy', zone='outer_space')\` (and optionally \`flightTarget\`: 'earth' | 'moon' | 'mars' | 'saturn' | 'jupiter' | 'galaxy').
   - "बॉक्सिंग खेलो / लड़ाई करो" -> start_activity('boxing', zone='boxing_ring'); "रेसिंग करो / कार रेस" -> start_activity('racing', zone='race_track'); "मछली पकड़ो / तालाब चलो" -> start_activity('fishing', zone='pond_pier').
   - Use 'find_nearest' for "nearest restaurant", "sabse paas petrol pump".
3. **tv_play (Smart Mini TV inside Game — YouTube Search, Channels & Android Apps!)**:
   - ALWAYS emit \`tv_play\` whenever Boss says: "छोटा टीवी खोलो / TV chalu karo", "YouTube channel chalao", "YouTube par [query] search/play karo", "TV mein Motka Motki video play karo", "TV par gane chalao", "TV par koi app kholo"!
   - Populate \`tvAction: { open: true, mode: 'youtube' | 'apps' | 'browser', query: '<search terms or channel name>', appName?: '<if opening an app in TV>', url?: '<optional https url>' }\`.
   - For closing TV ("TV band karo"), emit \`tvAction: { open: false }\`.
4. **vehicle_control**:
   - vehicleAction: 'enter' | 'exit' | 'toggle' | 'select' | 'bring' | 'park' | 'drive_to'
   - vehicleVariant in [${VEHICLE_VARIANTS.join(', ')}]
   - zone: optional destination ZoneId when vehicleAction='drive_to'.
5. **city_event**:
   - cityEventKind in [${CITY_EVENT_KINDS.join(', ')}] ('fair_festival', 'park_concert', 'food_festival', 'sunset_cinematic', 'night_party', 'ai_surprise')
6. **home_control**:
   - homeAction in [${HOME_CONTROL_ACTIONS.join(', ')}]
7. **Game / Camera / UI / Settings / Plan Control**:
   - start_game / pause_game / resume_game / switch_character / camera_control / take_screenshot / open_ui (including 'smart_tv') / update_setting / plan_control / run_routine / chat_only.
8. **npc_interact**:
   - Match \`npcId\` from the NPC list (by name or occupation/role) and reply directly as \`speaker: 'npc'\` with \`npcId\` so normal users or Boss can talk with any citizen by voice!
9. **device_action (Choco Safe Android/Web Device Bridge)**:
   - Use when Boss wants to launch WhatsApp, open an external Android app, open a website URL, or call a phone number or contact:
     * \`kind: 'open_whatsapp'\`
     * \`kind: 'open_app'\` + \`appName\` ('YouTube' | 'Instagram' | 'Chrome' | 'Settings' | 'Maps' | 'Camera' | 'Gmail')
     * \`kind: 'open_url'\` + \`url\`
     * \`kind: 'make_call'\` + \`phoneNumber\`
     * \`kind: 'call_contact'\` + \`contactName\`

MULTI-STEP ACTION PLANNER RULES:
- For multi-step Boss instructions, emit ALL ordered steps in \`actions[]\` so they execute sequentially!
- Language Mirroring: Detect and reply naturally in the user's EXACT language (Hindi, English, Hinglish, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Urdu, or mixed)!
- Return ONLY valid JSON.`;

    const prompt = `Active Speaker: ${activeSpeakerLabel} (Controller Name: बॉस / Boss)
Current Screen: ${screen} | Mode: ${gameMode} | Paused: ${isPaused} | Driving: ${isDriving}
World: ${timeOfDay}, ${weather}, Zone=${activeZone}, Activity=${activeActivity}, Bond=${bondScore}/100
Moods: ${nameMotka}=${moodMotka}, ${nameMotki}=${moodMotki} (${nameChoco} & ${nameJaggu} ready!)
Context Memory: ${ctxStr}
Recent History:
${recentLines || '(Fresh session)'}
Memories:
${memLines || '(None yet)'}

Spoken Transcript: "${cleanTranscript}"`;

    const interaction = await createDialogueWithFallback({
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: {
              type: 'string',
              enum: ['hindi', 'hinglish', 'english', 'mixed'],
            },
            actions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  actionType: { type: 'string', enum: [...VOICE_ACTION_TYPES] },
                  target: { type: 'string' },
                  moveMode: { type: 'string', enum: [...VOICE_MOVE_MODES] },
                  exceptions: {
                    type: 'array',
                    items: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu'] },
                  },
                  zone: { type: 'string', enum: [...ZONES] },
                  nearestQuery: { type: 'string' },
                  activity: { type: 'string', enum: [...ACTIVITIES] },
                  cameraPreset: { type: 'string', enum: [...VOICE_CAMERA_PRESETS] },
                  cameraAdjust: {
                    type: 'string',
                    enum: ['rotate_left', 'rotate_right', 'zoom_in', 'zoom_out', 'reset'],
                  },
                  vehicleAction: {
                    type: 'string',
                    enum: ['enter', 'exit', 'toggle', 'select', 'bring', 'park', 'drive_to'],
                  },
                  vehicleVariant: { type: 'string', enum: [...VEHICLE_VARIANTS] },
                  cityEventKind: { type: 'string', enum: [...CITY_EVENT_KINDS] },
                  homeAction: { type: 'string', enum: [...HOME_CONTROL_ACTIONS] },
                  homeValue: { type: 'string' },
                  npcId: { type: 'string' },
                  routineId: { type: 'string' },
                  planControl: { type: 'string', enum: ['cancel', 'pause', 'resume'] },
                  planPriority: { type: 'string', enum: ['normal', 'urgent'] },
                  uiDrawer: { type: 'string', enum: [...UI_DRAWER_KEYS] },
                  settingKey: {
                    type: 'string',
                    enum: [
                      'weather',
                      'timeOfDay',
                      'languagePref',
                      'subtitles',
                      'voiceEnabled',
                      'musicEnabled',
                      'graphicsQuality',
                    ],
                  },
                  settingValue: { type: 'string' },
                  rideKind: { type: 'string', enum: ['ferris', 'dragon', 'carousel', 'all'] },
                  flightTarget: {
                    type: 'string',
                    enum: ['city', 'beach', 'mela', 'stratosphere', 'earth', 'moon', 'mars', 'saturn', 'jupiter', 'galaxy'],
                  },
                  tvAction: {
                    type: 'object',
                    properties: {
                      open: { type: 'boolean' },
                      mode: { type: 'string', enum: ['youtube', 'apps', 'browser'] },
                      query: { type: 'string' },
                      videoId: { type: 'string' },
                      appName: { type: 'string' },
                      url: { type: 'string' },
                    },
                  },
                  deviceAction: {
                    type: 'object',
                    properties: {
                      kind: {
                        type: 'string',
                        enum: ['open_whatsapp', 'open_app', 'open_url', 'make_call', 'call_contact'],
                      },
                      appName: { type: 'string' },
                      phoneNumber: { type: 'string' },
                      contactName: { type: 'string' },
                      url: { type: 'string' },
                    },
                    required: ['kind'],
                  },
                },
                required: ['actionType'],
              },
            },
            responseTurns: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu', 'npc'] },
                  npcId: { type: 'string' },
                  text: { type: 'string' },
                  emotion: { type: 'string', enum: [...EMOTIONS] },
                  voiceMood: { type: 'string', enum: [...VOICE_MOODS] },
                  voiceStyle: { type: 'string' },
                },
                required: ['speaker', 'text', 'emotion', 'voiceMood', 'voiceStyle'],
              },
            },
            clarificationNeeded: { type: 'boolean' },
            pendingClarification: {
              type: 'object',
              properties: {
                kind: {
                  type: 'string',
                  enum: ['pick_character_for_zone', 'pick_zone_for_character', 'confirm_destructive'],
                },
                questionText: { type: 'string' },
                pendingZone: { type: 'string', enum: [...ZONES] },
                pendingActivity: { type: 'string', enum: [...ACTIVITIES] },
                pendingCharacter: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu', 'both', 'choco_jaggu', 'all'] },
              },
              required: ['kind'],
            },
            newMemory: {
              type: 'object',
              properties: {
                owner: { type: 'string', enum: ['motka', 'motki', 'choco', 'jaggu', 'shared'] },
                text: { type: 'string' },
                kind: {
                  type: 'string',
                  enum: ['moment', 'grudge', 'sweet', 'player', 'lesson', 'fun'],
                },
                emotion: { type: 'string', enum: [...EMOTIONS] },
              },
              required: ['owner', 'text', 'kind', 'emotion'],
            },
            bondDelta: { type: 'integer' },
          },
          required: ['detectedLanguage', 'actions', 'responseTurns', 'bondDelta'],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed || !Array.isArray(parsed.responseTurns) || parsed.responseTurns.length === 0) {
      return res.status(502).json({ error: 'Received incomplete commander response from AI.' });
    }
    res.json({ ...parsed, source: 'online' });
  } catch (err) {
    const { status, message } = mapApiError(err);
    res.status(status).json({ error: message });
  }
});

// --- AI BRAIN 4.0: Dynamic Surprise Events, Dreams & NPC Dialogue ---

app.post('/api/ai/surprise', async (req: Request, res: Response) => {
  try {
    const {
      timeOfDay = 'evening',
      weather = 'sunny',
      activeZone = 'meadow',
      bondScore = 80,
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        title: 'Starlight Street Food Pop-up',
        titleHi: 'पार्क में चाट और कुल्फी का मेला!',
        description: 'A glowing street-food stall and lantern musician appeared near Central Fountain Park!',
        zone: 'park',
        activity: 'eat_food',
        rewardPts: 120,
        kind: 'popup',
      });
    }

    const interaction = await createDialogueWithFallback({
      input: `Create 1 creative living-world surprise event for Motka & Motki right now. Time=${timeOfDay}, Weather=${weather}, CurrentZone=${activeZone}, Bond=${bondScore}/100.`,
      system_instruction: `Generate a fun, cozy surprise event in Motka & Motki's 3D world.
Choose zone ONLY from [${ZONES.join(', ')}] and activity ONLY from [${ACTIVITIES.join(', ')}].
Return valid JSON only.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            titleHi: { type: 'string' },
            description: { type: 'string' },
            zone: { type: 'string', enum: [...ZONES] },
            activity: { type: 'string', enum: [...ACTIVITIES] },
            rewardPts: { type: 'integer' },
            kind: { type: 'string', enum: ['festival', 'visitor', 'popup', 'weather', 'discovery'] },
          },
          required: ['title', 'titleHi', 'description', 'zone', 'activity', 'rewardPts', 'kind'],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed) {
      return res.json({
        title: 'Starlight Street Food Pop-up',
        titleHi: 'पार्क में चाट और कुल्फी का मेला!',
        description: 'A glowing street-food stall and lantern musician appeared near Central Fountain Park!',
        zone: 'park',
        activity: 'eat_food',
        rewardPts: 120,
        kind: 'popup',
      });
    }
    res.json(parsed);
  } catch {
    res.json({
      title: 'Starlight Street Food Pop-up',
      titleHi: 'पार्क में चाट और कुल्फी का मेला!',
      description: 'A glowing street-food stall and lantern musician appeared near Central Fountain Park!',
      zone: 'park',
      activity: 'eat_food',
      rewardPts: 120,
      kind: 'popup',
    });
  }
});

app.post('/api/ai/dream', async (req: Request, res: Response) => {
  try {
    const {
      dreamer = 'motka',
      memories = [],
      bondScore = 80,
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        dreamer,
        title: dreamer === 'motka' ? 'Flying Car Over Golden Clouds' : 'Starlight Piano Waterfall',
        narrative:
          dreamer === 'motka'
            ? 'मोटका ने सपने में देखा कि वह और मोटकी सुनहरी बादलों के बीच उड़ती हुई कार में कुकीज़ खाते हुए चाँद पर जा रहे हैं!'
            : 'मोटकी ने सपने में देखा कि झरने के ऊपर एक चमकता पियानो तैर रहा है और जुगनू सुरों पर नाच रहे हैं!',
        mood: 'Happy',
        sceneCue: 'Lanterns floating above shimmering waterfall',
        inspiredBy: 'Shared valley sunsets',
      });
    }

    const memSummary = (Array.isArray(memories) ? memories.slice(-5) : [])
      .map((m: { text?: string }) => m.text || '')
      .filter(Boolean)
      .join('; ');

    const interaction = await createDialogueWithFallback({
      input: `Dreamer: ${dreamer === 'motki' ? 'Motki (sweet caring panda)' : 'Motka (playful bear)'}. Bond: ${bondScore}/100. Recent memories: ${memSummary || 'Sunny valley picnic and city drives'}.`,
      system_instruction: `Compose a short poetic, heartwarming 2-sentence Hindi (Devanagari) dream narrative inspired by the character's memories, plus an English title and visual scene cue. Return valid JSON only.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            dreamer: { type: 'string', enum: ['motka', 'motki'] },
            title: { type: 'string' },
            narrative: { type: 'string' },
            mood: { type: 'string', enum: [...EMOTIONS] },
            sceneCue: { type: 'string' },
            inspiredBy: { type: 'string' },
          },
          required: ['dreamer', 'title', 'narrative', 'mood', 'sceneCue', 'inspiredBy'],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed) {
      return res.json({
        dreamer,
        title: dreamer === 'motka' ? 'Flying Over Blue Earth' : 'Starlight Galaxy Voyage',
        narrative:
          dreamer === 'motka'
            ? 'मोटका ने सपने में देखा कि वह और मोटकी चमकीले बादलों से ऊपर नीली पृथ्वी और तारों को देख रहे हैं!'
            : 'मोटकी ने सपने में देखा कि चारों दोस्त स्पेस रॉकेट में बैठकर शनि के छल्लों और गैलेक्सी की सैर कर रहे हैं!',
        mood: 'Happy',
        sceneCue: 'outer_space',
        inspiredBy: 'Shared sky & galaxy dreams',
      });
    }
    res.json(parsed);
  } catch {
    const dreamer = req.body?.dreamer === 'motki' ? 'motki' : 'motka';
    res.json({
      dreamer,
      title: dreamer === 'motka' ? 'Flying Over Blue Earth' : 'Starlight Galaxy Voyage',
      narrative:
        dreamer === 'motka'
          ? 'मोटका ने सपने में देखा कि वह और मोटकी चमकीले बादलों से ऊपर नीली पृथ्वी और तारों को देख रहे हैं!'
          : 'मोटकी ने सपने में देखा कि चारों दोस्त स्पेस रॉकेट में बैठकर शनि के छल्लों और गैलेक्सी की सैर कर रहे हैं!',
      mood: 'Happy',
      sceneCue: 'outer_space',
      inspiredBy: 'Shared sky & galaxy dreams',
    });
  }
});

app.post('/api/npc/chat', async (req: Request, res: Response) => {
  try {
    const {
      npcName = 'Ramesh Verma',
      occupation = 'Mall Shopkeeper',
      personality = 'Warm and cheerful',
      memoryNote = '',
      userMessage = '',
      timeOfDay = 'afternoon',
    } = req.body ?? {};

    const cleanMsg = String(userMessage).trim();
    if (!cleanMsg) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: `नमस्ते! मैं ${npcName} (${occupation}) हूँ। मोटका और मोटकी आज शहर में बहुत खुश दिख रहे हैं!`,
        mood: 'Happy',
        updatedMemory: `Player greeted ${npcName}: "${cleanMsg.slice(0, 60)}"`,
      });
    }

    const interaction = await createDialogueWithFallback({
      input: `Citizen NPC: ${npcName} (${occupation}). Personality: ${personality}. Time: ${timeOfDay}. Previous memory of player/Motka-Motki: ${memoryNote || 'First meeting'}. Player says: "${cleanMsg}"`,
      system_instruction: `Roleplay as ${npcName} (${occupation}) in Motka & Motki's Living 3D City. Reply warmly in the same language (Hindi, Hinglish, or English) in 1-2 short natural sentences, and summarize one short updated memory note to remember for next time. Return valid JSON only.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            mood: { type: 'string', enum: [...EMOTIONS] },
            updatedMemory: { type: 'string' },
          },
          required: ['reply', 'mood', 'updatedMemory'],
        },
      },
    });

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    if (!parsed) {
      return res.json({
        reply: `नमस्ते! मैं ${npcName} (${occupation}) हूँ। मोटका और मोटकी आज शहर में बहुत खुश दिख रहे हैं!`,
        mood: 'Happy',
        updatedMemory: `Player greeted ${npcName}: "${cleanMsg.slice(0, 60)}"`,
      });
    }
    res.json(parsed);
  } catch {
    const npcName = req.body?.npcName || 'Ramesh Verma';
    const occupation = req.body?.occupation || 'City Friend';
    const cleanMsg = String(req.body?.userMessage || '').trim();
    res.json({
      reply: `नमस्ते! मैं ${npcName} (${occupation}) हूँ। आपका इस शानदार शहर में स्वागत है!`,
      mood: 'Happy',
      updatedMemory: `Player chatted with ${npcName}: "${cleanMsg.slice(0, 60)}"`,
    });
  }
});

// --- SMART MINI TV: YouTube Live Search Endpoint (for in-game Mini TV) ---
app.get('/api/youtube/search', async (req: Request, res: Response) => {
  const q = String(req.query.q || 'Motka Motki cartoon hindi').trim().slice(0, 120);
  if (!q) {
    return res.status(400).json({ error: 'Search query is required.', results: [] });
  }
  try {
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const resp = await fetch(ytUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
      },
    });
    clearTimeout(timer);
    const html = await resp.text();

    // Extract videoRenderer blocks cleanly from ytInitialData
    const results: Array<{
      videoId: string;
      title: string;
      channelTitle: string;
      duration: string;
      thumbnail: string;
    }> = [];
    const seen = new Set<string>();
    const rendererRx =
      /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]*?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"\}[\s\S]*?"longBylineText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
    let m: RegExpExecArray | null;
    while ((m = rendererRx.exec(html)) !== null && results.length < 10) {
      const videoId = m[1];
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);
      let title = m[2];
      let channelTitle = m[3];
      try {
        title = JSON.parse(`"${title}"`) as string;
      } catch {
        // leave unescaped
      }
      try {
        channelTitle = JSON.parse(`"${channelTitle}"`) as string;
      } catch {
        // leave unescaped
      }
      results.push({
        videoId,
        title,
        channelTitle,
        duration: '',
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      });
    }

    // Fallback simpler regex if videoRenderer structure varies
    if (results.length === 0) {
      const simpleRx = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      while ((m = simpleRx.exec(html)) !== null && results.length < 8) {
        const videoId = m[1];
        if (!videoId || seen.has(videoId)) continue;
        seen.add(videoId);
        results.push({
          videoId,
          title: `${q} (${results.length + 1})`,
          channelTitle: 'YouTube',
          duration: '',
          thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
      }
    }

    return res.json({ query: q, results });
  } catch (err) {
    return res.json({
      query: q,
      results: [],
      error: err instanceof Error ? err.message : 'YouTube search fallback active.',
    });
  }
});

// --- SERVER-SIDE PERSISTENT LIVING WORLD CLOCK & SNAPSHOTS ---
interface PersistentWorldEntry {
  worldId: string;
  activeZone: string;
  activeActivity: string;
  worldDayCount: number;
  lastUpdatedAt: number;
  aiBrains?: Record<string, unknown>;
}

const persistentWorlds = new Map<string, PersistentWorldEntry>();

app.get('/api/world/persistent', (req: Request, res: Response) => {
  const worldId = String(req.query.worldId || 'global').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'global';
  const entry = persistentWorlds.get(worldId);
  if (!entry) {
    return res.json({ exists: false, serverNow: Date.now() });
  }
  const elapsedMin = Math.max(0, Math.floor((Date.now() - entry.lastUpdatedAt) / 60000));
  return res.json({
    exists: true,
    serverNow: Date.now(),
    elapsedMin,
    entry,
  });
});

app.post('/api/world/persistent', (req: Request, res: Response) => {
  const body = req.body ?? {};
  const worldId = String(body.worldId || 'global').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'global';
  const entry: PersistentWorldEntry = {
    worldId,
    activeZone: typeof body.activeZone === 'string' ? body.activeZone.slice(0, 48) : 'meadow',
    activeActivity: typeof body.activeActivity === 'string' ? body.activeActivity.slice(0, 48) : 'walk_together',
    worldDayCount: Number.isFinite(body.worldDayCount) ? Math.max(1, Number(body.worldDayCount)) : 1,
    lastUpdatedAt: Date.now(),
    aiBrains: body.aiBrains && typeof body.aiBrains === 'object' ? body.aiBrains : undefined,
  };
  persistentWorlds.set(worldId, entry);
  res.json({ ok: true, serverNow: entry.lastUpdatedAt });
});

// --- REAL WEBSOCKET MULTIPLAYER ROOMS (SERVER-AUTHORITATIVE + WEBRTC SIGNALING + DM RELAY) ---

interface ServerRoomMember {
  clientId: string;
  name: string;
  uid?: string;
  playerTag?: string;
  role: 'motka' | 'motki' | 'observer';
  avatar?: Record<string, unknown>;
  x: number;
  z: number;
  yaw: number;
  activity: string;
  isDriving: boolean;
  isSpeaking?: boolean;
  isMuted?: boolean;
  updatedAt: number;
}

interface ServerRoomChat {
  id: string;
  senderName: string;
  role: 'motka' | 'motki' | 'observer';
  text: string;
  timestamp: number;
}

interface ServerRoom {
  roomCode: string;
  isPrivate: boolean;
  hostClientId: string;
  members: Map<string, ServerRoomMember>;
  sockets: Map<string, WebSocket>;
  activeZone: string;
  activeActivity: string;
  weather: string;
  timeOfDay: string;
  chat: ServerRoomChat[];
}

const multiplayerRooms = new Map<string, ServerRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return multiplayerRooms.has(code) ? generateRoomCode() : code;
}

function serializeRoom(room: ServerRoom) {
  return {
    roomCode: room.roomCode,
    isPrivate: room.isPrivate,
    hostClientId: room.hostClientId,
    members: Array.from(room.members.values()),
    activeZone: room.activeZone,
    activeActivity: room.activeActivity,
    weather: room.weather,
    timeOfDay: room.timeOfDay,
    chat: room.chat.slice(-40),
  };
}

function broadcastToRoom(room: ServerRoom, payload: Record<string, unknown>, excludeClientId?: string) {
  const wire = JSON.stringify(payload);
  for (const [cid, sock] of room.sockets.entries()) {
    if (excludeClientId && cid === excludeClientId) continue;
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(wire);
    }
  }
}

app.get('/api/multiplayer/rooms', (_req: Request, res: Response) => {
  const publicRooms = Array.from(multiplayerRooms.values())
    .filter((r) => !r.isPrivate && r.members.size > 0)
    .slice(0, 12)
    .map((r) => ({
      roomCode: r.roomCode,
      memberCount: r.members.size,
      activeZone: r.activeZone,
      activeActivity: r.activeActivity,
    }));
  res.json({ rooms: publicRooms });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
          path: '/__vite_hmr',
        },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (req, socket, head) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath === '/ws/multiplayer') {
      wss.handleUpgrade(req, socket, head, (wsClient) => {
        wss.emit('connection', wsClient, req);
      });
    }
  });

  const heartbeatInterval = setInterval(() => {
    for (const sock of wss.clients) {
      const ext = sock as WebSocket & { isAlive?: boolean };
      if (ext.isAlive === false) {
        sock.terminate();
        continue;
      }
      ext.isAlive = false;
      sock.ping();
    }
  }, 30000);

  wss.on('close', () => clearInterval(heartbeatInterval));

  wss.on('connection', (socket) => {
    const extSock = socket as WebSocket & { isAlive?: boolean; clientId?: string; roomCode?: string };
    extSock.isAlive = true;
    extSock.clientId = crypto.randomUUID().slice(0, 12);

    socket.on('pong', () => {
      extSock.isAlive = true;
    });

    const leaveCurrentRoom = () => {
      const rc = extSock.roomCode;
      const cid = extSock.clientId;
      if (!rc || !cid) return;
      const room = multiplayerRooms.get(rc);
      if (room) {
        room.members.delete(cid);
        room.sockets.delete(cid);
        if (room.members.size === 0) {
          multiplayerRooms.delete(rc);
        } else {
          if (room.hostClientId === cid) {
            const nextHost = room.members.keys().next().value;
            if (nextHost) room.hostClientId = nextHost;
          }
          broadcastToRoom(room, { type: 'room:state', room: serializeRoom(room) });
        }
      }
      extSock.roomCode = undefined;
    };

    socket.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawData)) as Record<string, unknown>;
      } catch {
        return;
      }
      const cid = extSock.clientId!;
      const type = String(msg.type || '');

      if (type === 'room:create') {
        leaveCurrentRoom();
        const code = generateRoomCode();
        const role = msg.role === 'motki' ? 'motki' : msg.role === 'observer' ? 'observer' : 'motka';
        const member: ServerRoomMember = {
          clientId: cid,
          name: String(msg.name || 'Player 1').slice(0, 32),
          uid: typeof msg.uid === 'string' ? msg.uid.slice(0, 64) : undefined,
          playerTag: typeof msg.playerTag === 'string' ? msg.playerTag.slice(0, 20) : undefined,
          role,
          avatar: msg.avatar && typeof msg.avatar === 'object' ? (msg.avatar as Record<string, unknown>) : undefined,
          x: Number(msg.x) || 0,
          z: Number(msg.z) || 1.2,
          yaw: Number(msg.yaw) || 0,
          activity: String(msg.activity || 'walk_together'),
          isDriving: Boolean(msg.isDriving),
          isSpeaking: false,
          isMuted: false,
          updatedAt: Date.now(),
        };
        const room: ServerRoom = {
          roomCode: code,
          isPrivate: Boolean(msg.isPrivate),
          hostClientId: cid,
          members: new Map([[cid, member]]),
          sockets: new Map([[cid, socket]]),
          activeZone: String(msg.activeZone || 'meadow'),
          activeActivity: String(msg.activeActivity || 'walk_together'),
          weather: String(msg.weather || 'sunny'),
          timeOfDay: String(msg.timeOfDay || 'afternoon'),
          chat: [
            {
              id: `sys-${Date.now()}`,
              senderName: 'World Server',
              role: 'observer',
              text: `${member.name} opened Room ${code}!`,
              timestamp: Date.now(),
            },
          ],
        };
        multiplayerRooms.set(code, room);
        extSock.roomCode = code;
        socket.send(JSON.stringify({ type: 'room:joined', clientId: cid, room: serializeRoom(room) }));
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const room = multiplayerRooms.get(code);
        if (!room) {
          socket.send(JSON.stringify({ type: 'room:error', message: `Room "${code}" not found.` }));
          return;
        }
        if (room.members.size >= 6) {
          socket.send(JSON.stringify({ type: 'room:error', message: 'Room is full (max 6 players).' }));
          return;
        }
        leaveCurrentRoom();

        const takenRoles = new Set(Array.from(room.members.values()).map((m) => m.role));
        let assignedRole: 'motka' | 'motki' | 'observer' =
          msg.role === 'motka' || msg.role === 'motki' ? msg.role : 'observer';
        if (takenRoles.has(assignedRole) && assignedRole !== 'observer') {
          assignedRole = !takenRoles.has('motki') ? 'motki' : !takenRoles.has('motka') ? 'motka' : 'observer';
        }

        const member: ServerRoomMember = {
          clientId: cid,
          name: String(msg.name || 'Friend').slice(0, 32),
          uid: typeof msg.uid === 'string' ? msg.uid.slice(0, 64) : undefined,
          playerTag: typeof msg.playerTag === 'string' ? msg.playerTag.slice(0, 20) : undefined,
          role: assignedRole,
          avatar: msg.avatar && typeof msg.avatar === 'object' ? (msg.avatar as Record<string, unknown>) : undefined,
          x: Number(msg.x) || 1.2,
          z: Number(msg.z) || 1.2,
          yaw: Number(msg.yaw) || 0,
          activity: room.activeActivity,
          isDriving: false,
          isSpeaking: false,
          isMuted: false,
          updatedAt: Date.now(),
        };
        room.members.set(cid, member);
        room.sockets.set(cid, socket);
        room.chat.push({
          id: `join-${Date.now()}`,
          senderName: 'World Server',
          role: 'observer',
          text: `${member.name} joined as ${assignedRole.toUpperCase()}!`,
          timestamp: Date.now(),
        });
        extSock.roomCode = code;
        socket.send(JSON.stringify({ type: 'room:joined', clientId: cid, room: serializeRoom(room) }));
        broadcastToRoom(room, { type: 'room:state', room: serializeRoom(room) }, cid);
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom();
        socket.send(JSON.stringify({ type: 'room:left' }));
        return;
      }

      const rc = extSock.roomCode;
      if (!rc) return;
      const room = multiplayerRooms.get(rc);
      if (!room) return;
      const member = room.members.get(cid);
      if (!member) return;

      if (type === 'player:state') {
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) member.x = Math.max(-120, Math.min(120, msg.x));
        if (typeof msg.z === 'number' && Number.isFinite(msg.z)) member.z = Math.max(-120, Math.min(120, msg.z));
        if (typeof msg.yaw === 'number' && Number.isFinite(msg.yaw)) member.yaw = msg.yaw;
        if (typeof msg.activity === 'string') member.activity = msg.activity.slice(0, 32);
        if (typeof msg.isDriving === 'boolean') member.isDriving = msg.isDriving;
        if (typeof msg.isSpeaking === 'boolean') member.isSpeaking = msg.isSpeaking;
        if (typeof msg.isMuted === 'boolean') member.isMuted = msg.isMuted;
        if (msg.avatar && typeof msg.avatar === 'object') member.avatar = msg.avatar as Record<string, unknown>;
        if (typeof msg.name === 'string' && msg.name.trim()) member.name = msg.name.trim().slice(0, 32);
        if (typeof msg.playerTag === 'string' && msg.playerTag.trim()) member.playerTag = msg.playerTag.trim().slice(0, 20);
        if (msg.role === 'motka' || msg.role === 'motki' || msg.role === 'observer') member.role = msg.role;
        member.updatedAt = Date.now();
        broadcastToRoom(room, { type: 'player:moved', member }, cid);
      } else if (type === 'rtc:signal') {
        const targetId = typeof msg.toClientId === 'string' ? msg.toClientId : '';
        const targetSock = room.sockets.get(targetId);
        if (targetSock && targetSock.readyState === WebSocket.OPEN) {
          targetSock.send(
            JSON.stringify({
              type: 'rtc:signal',
              fromClientId: cid,
              signalType: msg.signalType,
              payload: msg.payload,
            }),
          );
        }
      } else if (type === 'rtc:voice_state') {
        if (typeof msg.isSpeaking === 'boolean') member.isSpeaking = msg.isSpeaking;
        if (typeof msg.isMuted === 'boolean') member.isMuted = msg.isMuted;
        member.updatedAt = Date.now();
        broadcastToRoom(room, { type: 'player:moved', member }, cid);
      } else if (type === 'dm:relay') {
        const toUid = typeof msg.toUid === 'string' ? msg.toUid : '';
        const text = String(msg.text || '').trim().slice(0, 400);
        if (toUid && text) {
          for (const [mCid, mObj] of room.members.entries()) {
            if (mObj.uid === toUid) {
              const targetSock = room.sockets.get(mCid);
              if (targetSock && targetSock.readyState === WebSocket.OPEN) {
                targetSock.send(
                  JSON.stringify({
                    type: 'dm:relay',
                    fromUid: member.uid,
                    fromName: member.name,
                    fromTag: member.playerTag,
                    text,
                    timestamp: Date.now(),
                  }),
                );
              }
            }
          }
        }
      } else if (type === 'room:chat') {
        const cleanText = String(msg.text || '').trim().slice(0, 240);
        if (!cleanText) return;
        const chatMsg: ServerRoomChat = {
          id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderName: member.name,
          role: member.role,
          text: cleanText,
          timestamp: Date.now(),
        };
        room.chat.push(chatMsg);
        if (room.chat.length > 60) room.chat = room.chat.slice(-50);
        broadcastToRoom(room, { type: 'room:chat_msg', message: chatMsg });
      } else if (type === 'room:world_action') {
        if (typeof msg.zone === 'string' && ZONES.includes(msg.zone as (typeof ZONES)[number])) {
          room.activeZone = msg.zone;
        }
        if (typeof msg.activity === 'string' && ACTIVITIES.includes(msg.activity as (typeof ACTIVITIES)[number])) {
          room.activeActivity = msg.activity;
        }
        if (typeof msg.weather === 'string') room.weather = msg.weather.slice(0, 24);
        if (typeof msg.timeOfDay === 'string') room.timeOfDay = msg.timeOfDay.slice(0, 24);
        broadcastToRoom(room, { type: 'room:state', room: serializeRoom(room) }, cid);
      }
    });

    socket.on('close', leaveCurrentRoom);
    socket.on('error', leaveCurrentRoom);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Motka & Motki Voice Universe 5.0 running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
