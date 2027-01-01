import { ACTIVITY_META, CITY_NPCS, HERO_VEHICLE_CATALOG, WORLD_LOCATIONS } from '../data/catalog';
import type {
  ActivityId,
  CameraPreset,
  CustomVoiceCommand,
  HeroVehicleVariant,
  VoiceCommanderAction,
  VoiceCommanderResponse,
  VoiceContextMemory,
  VoiceRoutine,
  ZoneId,
} from '../types/world';
import { detectSpokenLanguage, type DetectedLanguage } from './languageDetector';
import type { CharacterId } from '../types/world';

export interface OfflineContext {
  routines?: VoiceRoutine[];
  customCommands?: CustomVoiceCommand[];
  nameMotka?: string;
  nameMotki?: string;
  nameChoco?: string;
  nameJaggu?: string;
  speakerName?: string;
  contextMemory?: VoiceContextMemory;
}

const rx = (pattern: string): RegExp =>
  new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}_])(?:${pattern})(?=$|[^\\p{L}\\p{M}\\p{N}_])`, 'iu');

const ZONE_ALIASES: Array<{ keywords: RegExp; zone: ZoneId; activity?: ActivityId }> = [
  { keywords: rx('boxing|box|ring|fight|बॉक्सिंग|मुक्केबाज़ी|रिंग|लड़ाई'), zone: 'boxing_ring', activity: 'boxing' },
  { keywords: rx('racing|race track|race|circuit|f1|रेसिंग|रेस ट्रैक|रेस'), zone: 'race_track', activity: 'racing' },
  { keywords: rx('fishing|fish|pond|pier|machhli|machli|talab|तालाब|मछली'), zone: 'pond_pier', activity: 'fishing' },
  { keywords: rx('living room|लिविंग रूम|drawing room|hall'), zone: 'house_living', activity: 'rest' },
  { keywords: rx('kitchen|रसोई|cook|khana banao|खाना बनाओ'), zone: 'house_kitchen', activity: 'cook' },
  { keywords: rx('bedroom|बेडरूम|sleep|so jao|सो जाओ'), zone: 'house_bedroom', activity: 'sleep' },
  { keywords: rx('gaming|गेमिंग|game room'), zone: 'house_gaming', activity: 'gaming' },
  { keywords: rx('library|लाइब्रेरी|read|kitab|किताब'), zone: 'house_library', activity: 'read_book' },
  { keywords: rx('pool|पूल|swim|swimming|तैरना'), zone: 'house_pool', activity: 'swim_pool' },
  { keywords: rx('rooftop|terrace|छत|रूफटॉप'), zone: 'house_rooftop', activity: 'garden_talk' },
  { keywords: rx('garage|गैराज'), zone: 'house_garage', activity: 'drive_car' },
  { keywords: rx('home|house|villa|ghar|घर|वापस घर'), zone: 'house', activity: 'rest' },
  { keywords: rx('park|पार्क|fountain|बगीचा|bagicha'), zone: 'park', activity: 'badminton' },
  { keywords: rx('mall|shopping|मॉल|शॉपिंग'), zone: 'mall', activity: 'shop_mall' },
  { keywords: rx('restaurant|cafe|bistro|food|khana|रेस्टोरेंट|कैफे|खाना'), zone: 'restaurant', activity: 'eat_food' },
  { keywords: rx('railway|train|station|रेलवे|स्टेशन|ट्रेन'), zone: 'railway_station', activity: 'train_ride' },
  { keywords: rx('airport|plane|flight|एयरपोर्ट|हवाई'), zone: 'airport', activity: 'photo_shoot' },
  { keywords: rx('petrol|fuel|gas|highway|पेट्रोल|हाईवे'), zone: 'petrol_station', activity: 'drive_car' },
  { keywords: rx('hospital|doctor|अस्पताल|डॉक्टर|दवाखाना'), zone: 'hospital', activity: 'walk_together' },
  { keywords: rx('university|school|college|यूनिवर्सिटी|स्कूल|कॉलेज|पढ़ाई'), zone: 'university', activity: 'study' },
  { keywords: rx('cinema|movie theater|film hall|सिनेमा|थिएटर'), zone: 'cinema', activity: 'watch_tv' },
  { keywords: rx('stadium|cricket|स्टेडियम|क्रिकेट'), zone: 'stadium', activity: 'cricket' },
  { keywords: rx('amusement|ferris|jhula|dragon|mela|मेला|झूला|ड्रैगन'), zone: 'amusement_park', activity: 'mela_ride' },
  { keywords: rx('beach|sea|island|बीच|समुद्र'), zone: 'beach', activity: 'beach_chill' },
  { keywords: rx('waterfall|झरना|पहाड़|mountain'), zone: 'waterfall', activity: 'photo_shoot' },
  { keywords: rx('forest|jungle|जंगल'), zone: 'forest', activity: 'walk_together' },
  { keywords: rx('village|gaav|gaon|गाँव|बाज़ार'), zone: 'village', activity: 'walk_together' },
  { keywords: rx('city|downtown|skyscraper|शहर|सिटी|सैर'), zone: 'city_skyline', activity: 'walk_together' },
  { keywords: rx('tea|coffee|chai|चाय|कॉफी'), zone: 'tea_rug', activity: 'drink_coffee' },
  { keywords: rx('meadow|valley|मैदान'), zone: 'meadow', activity: 'walk_together' },
  { keywords: rx('parking|पार्किंग'), zone: 'parking_building', activity: 'drive_car' },
  { keywords: rx('airplane|aeroplane|plane|jahaj|हवाई जहाज|जहाज|उड़ान'), zone: 'sky_tour', activity: 'airplane_tour' },
  { keywords: rx('rocket|space|galaxy|earth|planet|antariksh|पृथ्वी|रॉकेट|स्पेस|अंतरिक्ष|गैलेक्सी'), zone: 'outer_space', activity: 'space_galaxy' },
];

function replyText(lang: DetectedLanguage, hi: string, hinglish: string, en: string): string {
  if (lang === 'english') return en;
  if (lang === 'hinglish') return hinglish;
  return hi;
}

export function findNearestZoneFromPosition(
  query: string,
  pos: { x: number; z: number },
): (typeof WORLD_LOCATIONS)[number] | null {
  const q = query.toLowerCase();
  const candidates = WORLD_LOCATIONS.filter((loc) => {
    if (q.includes('restaurant') || q.includes('cafe') || q.includes('food') || q.includes('रेस्टोरेंट') || q.includes('खाना')) {
      return loc.id === 'restaurant' || loc.id === 'tea_rug' || loc.id === 'house_kitchen';
    }
    if (q.includes('petrol') || q.includes('fuel') || q.includes('gas') || q.includes('पेट्रोल')) {
      return loc.id === 'petrol_station' || loc.id === 'parking_building';
    }
    if (q.includes('park') || q.includes('पार्क') || q.includes('garden')) {
      return loc.id === 'park' || loc.id === 'meadow' || loc.id === 'amusement_park';
    }
    if (q.includes('shop') || q.includes('mall') || q.includes('मॉल')) {
      return loc.id === 'mall' || loc.id === 'village';
    }
    if (q.includes('hospital') || q.includes('अस्पताल')) {
      return loc.id === 'hospital';
    }
    if (q.includes('station') || q.includes('train') || q.includes('स्टेशन')) {
      return loc.id === 'railway_station';
    }
    return (
      loc.labelEn.toLowerCase().includes(q) ||
      loc.labelHi.toLowerCase().includes(q) ||
      loc.id.replace('_', ' ').includes(q)
    );
  });

  const pool = candidates.length > 0 ? candidates : WORLD_LOCATIONS;
  let best = pool[0] || null;
  let bestDist = Infinity;
  for (const loc of pool) {
    const d = Math.hypot(loc.worldX - pos.x, loc.worldZ - pos.z);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return best;
}

function resolveZoneAlias(lower: string): { zone: ZoneId; activity: ActivityId } | null {
  for (const alias of ZONE_ALIASES) {
    if (alias.keywords.test(lower)) {
      const act =
        alias.activity ||
        WORLD_LOCATIONS.find((w) => w.id === alias.zone)?.defaultActivity ||
        'walk_together';
      return { zone: alias.zone, activity: act };
    }
  }
  return null;
}

function resolveTargetAndExceptions(
  lower: string,
  ctx: OfflineContext,
): {
  target: CharacterId | 'both' | 'choco_jaggu' | 'all';
  exceptions: Array<CharacterId>;
  explicitTarget: boolean;
} {
  const nMotka = (ctx.nameMotka || 'motka').toLowerCase();
  const nMotki = (ctx.nameMotki || 'motki').toLowerCase();
  const nChoco = (ctx.nameChoco || 'choco').toLowerCase();
  const nJaggu = (ctx.nameJaggu || 'jaggu').toLowerCase();

  const mentionsMotka =
    rx('motka|मोटका').test(lower) || (nMotka !== 'motka' && lower.includes(nMotka));
  const mentionsMotki =
    rx('motki|मोटकी').test(lower) || (nMotki !== 'motki' && lower.includes(nMotki));
  const mentionsChoco =
    rx('choco|चोको|छोको').test(lower) || (nChoco !== 'choco' && lower.includes(nChoco));
  const mentionsJaggu =
    rx('jaggu|जग्गू|जगू').test(lower) || (nJaggu !== 'jaggu' && lower.includes(nJaggu));
  const mentionsGroup =
    rx('everyone|all|team|teams|sab|sabhi|sab log|चारों|सब|सभी|सब लोग').test(lower);

  const exceptions: Array<CharacterId> = [];
  if (
    /(except|छोड़कर|ko chhodkar|without|bina)\s+(motka|मोटका)/i.test(lower) ||
    /(motka|मोटका)\s+(?:ko\s+chhodkar|chhodkar|को\s+छोड़कर|छोड़कर|ke\s+bina|के\s+बिना)/i.test(lower)
  ) {
    exceptions.push('motka');
  }
  if (
    /(except|छोड़कर|ko chhodkar|without|bina)\s+(motki|मोटकी)/i.test(lower) ||
    /(motki|मोटकी)\s+(?:ko\s+chhodkar|chhodkar|को\s+छोड़कर|छोड़कर|ke\s+bina|के\s+बिना)/i.test(lower)
  ) {
    exceptions.push('motki');
  }
  if (
    /(except|छोड़कर|ko chhodkar|without|bina)\s+(choco|चोको)/i.test(lower) ||
    /(choco|चोको)\s+(?:ko\s+chhodkar|chhodkar|को\s+छोड़कर|छोड़कर|ke\s+bina|के\s+बिना)/i.test(lower)
  ) {
    exceptions.push('choco');
  }
  if (
    /(except|छोड़कर|ko chhodkar|without|bina)\s+(jaggu|जग्गू)/i.test(lower) ||
    /(jaggu|जग्गू)\s+(?:ko\s+chhodkar|chhodkar|को\s+छोड़कर|छोड़कर|ke\s+bina|के\s+बिना)/i.test(lower)
  ) {
    exceptions.push('jaggu');
  }

  const anyCharMentioned = mentionsMotka || mentionsMotki || mentionsChoco || mentionsJaggu;
  const hasPronounRef = rx('him|her|usey|usko|usse|उसे|उसको|उनको').test(lower);
  if (!mentionsGroup && !anyCharMentioned && hasPronounRef && ctx.contextMemory?.lastMentionedCharacter) {
    return {
      target: ctx.contextMemory.lastMentionedCharacter,
      exceptions,
      explicitTarget: true,
    };
  }

  let target: CharacterId | 'both' | 'choco_jaggu' | 'all' = 'both';
  if (mentionsGroup) {
    target = 'all';
  } else if (mentionsChoco && mentionsJaggu && !mentionsMotka && !mentionsMotki) {
    target = 'choco_jaggu';
  } else if ((mentionsMotka || mentionsMotki) && (mentionsChoco || mentionsJaggu)) {
    target = 'all';
  } else if (mentionsChoco && !mentionsJaggu && !mentionsMotka && !mentionsMotki) {
    target = 'choco';
  } else if (mentionsJaggu && !mentionsChoco && !mentionsMotka && !mentionsMotki) {
    target = 'jaggu';
  } else if (mentionsMotka && !mentionsMotki) {
    target = 'motka';
  } else if (mentionsMotki && !mentionsMotka) {
    target = 'motki';
  } else {
    target = 'both';
  }

  return {
    target,
    exceptions,
    explicitTarget: mentionsGroup || anyCharMentioned,
  };
}

/**
 * Splits complex multi-step voice commands across Hindi/Hinglish/English conjunctions
 * only when at least 2 distinct executable clauses are recognized.
 */
function splitCompoundClauses(transcript: string): string[] {
  const parts = transcript
    .split(/(?:\s*[,;।]\s*|\s+(?:aur phir|uske baad|iske baad|after that|and then|then|phir|फिर|और फिर|उसके बाद|इसके बाद)\s+|\s+\band\b\s+|\s+\baur\b\s+|\s+और\s+)/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
  return parts;
}

function parseSingleClause(
  transcript: string,
  ctx: OfflineContext,
  lang: DetectedLanguage,
  allowMultiSplit: boolean,
): VoiceCommanderResponse {
  const lower = transcript.toLowerCase();
  const { target, exceptions } = resolveTargetAndExceptions(lower, ctx);
  const leadSpeaker: CharacterId =
    target === 'motki' ? 'motki' : target === 'choco' ? 'choco' : target === 'jaggu' ? 'jaggu' : target === 'choco_jaggu' ? 'choco' : 'motka';
  const isGuest = /^(user|guest)$/i.test(ctx.speakerName || '');
  const userHi = isGuest ? 'दोस्त' : 'बॉस';
  const userHinglish = isGuest ? 'Dost' : 'Boss';
  const userEn = isGuest ? 'Friend' : 'Boss';

  // 0. Pending Clarification Follow-Up (e.g., user answers "Motki" or "Choco" or "Park")
  const pending = ctx.contextMemory?.pendingClarification;
  if (pending) {
    if (pending.kind === 'pick_character_for_zone' && pending.pendingZone) {
      const mka = rx('motka|मोटका').test(lower);
      const mki = rx('motki|मोटकी').test(lower);
      const chc = rx('choco|चोको').test(lower);
      const jgg = rx('jaggu|जग्गू').test(lower);
      const all = rx('all|sab|sabhi|सभी|सब').test(lower);
      const both = rx('both|dono|दोनों').test(lower);
      if (mka || mki || chc || jgg || all || both) {
        const picked: CharacterId | 'both' | 'choco_jaggu' | 'all' =
          all || ((mka || mki) && (chc || jgg))
            ? 'all'
            : chc && jgg
            ? 'choco_jaggu'
            : both || (mka && mki)
            ? 'both'
            : chc
            ? 'choco'
            : jgg
            ? 'jaggu'
            : mka
            ? 'motka'
            : 'motki';
        const act =
          pending.pendingActivity ||
          WORLD_LOCATIONS.find((w) => w.id === pending.pendingZone)?.defaultActivity ||
          'walk_together';
        const loc = WORLD_LOCATIONS.find((w) => w.id === pending.pendingZone);
        return {
          detectedLanguage: lang,
          actions: [{ actionType: 'navigate_zone', zone: pending.pendingZone, activity: act, target: picked }],
          responseTurns: [
            {
              speaker: picked === 'motki' ? 'motki' : picked === 'choco' || picked === 'choco_jaggu' ? 'choco' : picked === 'jaggu' ? 'jaggu' : 'motka',
              text: replyText(
                lang,
                `बिल्कुल ${userHi}! चलो ${loc?.labelHi || pending.pendingZone} चलते हैं।`,
                `Bilkul ${userHinglish}! Chalo ${loc?.labelEn || pending.pendingZone} chalte hain.`,
                `Got it, ${userEn}! Heading to ${loc?.labelEn || pending.pendingZone} now.`,
              ),
              emotion: 'Happy',
              voiceMood: 'Happy',
              voiceStyle: 'Helpful bright tone',
            },
          ],
          bondDelta: 1,
          source: 'offline',
        };
      }
    } else if (pending.kind === 'pick_zone_for_character') {
      const zMatch = resolveZoneAlias(lower);
      if (zMatch) {
        const picked = pending.pendingCharacter || 'both';
        const loc = WORLD_LOCATIONS.find((w) => w.id === zMatch.zone);
        return {
          detectedLanguage: lang,
          actions: [{ actionType: 'navigate_zone', zone: zMatch.zone, activity: zMatch.activity, target: picked }],
          responseTurns: [
            {
              speaker: picked === 'motki' ? 'motki' : picked === 'choco' || picked === 'choco_jaggu' ? 'choco' : picked === 'jaggu' ? 'jaggu' : 'motka',
              text: replyText(
                lang,
                `ठीक है ${userHi}, अभी ${loc?.labelHi || zMatch.zone} चलते हैं!`,
                `Theek hai ${userHinglish}, abhi ${loc?.labelEn || zMatch.zone} chalte hain!`,
                `On our way to ${loc?.labelEn || zMatch.zone}, ${userEn}!`,
              ),
              emotion: 'Excited',
              voiceMood: 'Happy',
              voiceStyle: 'Upbeat friendly tone',
            },
          ],
          bondDelta: 1,
          source: 'offline',
        };
      }
    }
  }

  // 1. Multi-step Task Plan Control (Cancel / Pause / Resume previous plan)
  if (
    (rx('cancel|abort|stop|band|रद्द|बंद|खत्म').test(lower) &&
      rx('plan|task|routine|mission|kaam|प्लान|काम').test(lower)) ||
    rx('cancel all|sab band karo|सब काम बंद').test(lower)
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'plan_control', planControl: 'cancel', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'ठीक है, मौजूदा प्लान रद्द कर दिया है।', 'Theek hai, current plan cancel kar diya hai.', 'Okay, I cancelled the active task plan.'),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Calm responsive tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (
    rx('resume|continue|wapas|वापस|जारी').test(lower) &&
    rx('previous|last|old|pichhla|pichla|plan|task|kaam|पिछला|प्लान|काम').test(lower)
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'plan_control', planControl: 'resume', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'चलो पिछला काम फिर से शुरू करते हैं!', 'Chalo pichhla kaam phir se shuru karte hain!', 'Resuming the previous plan now!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful energetic tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('pause|रोको|पॉज़').test(lower) && rx('plan|task|kaam|प्लान|काम').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'plan_control', planControl: 'pause', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'प्लान को अभी पॉज़ कर दिया है।', 'Plan ko abhi pause kar diya hai.', 'Paused the active plan.'),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Calm tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }

  // 2. Custom User Commands (exact / substring match)
  for (const cmd of ctx.customCommands || []) {
    if (cmd.phrase && lower.includes(cmd.phrase.toLowerCase())) {
      const action: VoiceCommanderAction = {
        actionType: cmd.actionType,
        target: cmd.target,
      };
      if (cmd.actionType === 'navigate_zone') action.zone = cmd.param as ZoneId;
      else if (cmd.actionType === 'start_activity') action.activity = cmd.param as ActivityId;
      else if (cmd.actionType === 'open_ui') action.uiDrawer = cmd.param as VoiceCommanderAction['uiDrawer'];
      else if (cmd.actionType === 'camera_control') action.cameraPreset = cmd.param as CameraPreset;
      else if (cmd.actionType === 'vehicle_control') action.vehicleAction = 'toggle';
      else if (cmd.actionType === 'move_character') action.moveMode = 'come_here';

      return {
        detectedLanguage: lang,
        actions: [action],
        responseTurns: [
          {
            speaker: cmd.target === 'motki' ? 'motki' : 'motka',
            text: replyText(
              lang,
              `ठीक है! "${cmd.phrase}" कमांड चला दिया है।`,
              `Theek hai! "${cmd.phrase}" command chala diya hai.`,
              `Done! Running your shortcut "${cmd.phrase}".`,
            ),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful responsive tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
  }

  // 3. Saved Voice Routines
  for (const routine of ctx.routines || []) {
    if (
      (routine.triggerPhrase && lower.includes(routine.triggerPhrase.toLowerCase())) ||
      lower.includes(routine.name.toLowerCase())
    ) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'run_routine', routineId: routine.id, target: routine.target }],
        responseTurns: [
          {
            speaker: routine.target === 'motki' ? 'motki' : 'motka',
            text: routine.announcement || `Starting ${routine.name}!`,
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Enthusiastic lively tone',
          },
        ],
        bondDelta: 2,
        source: 'offline',
      };
    }
  }

  // 4. Multi-Clause Compound Sentence Decomposition (when called at top level)
  if (allowMultiSplit) {
    const clauses = splitCompoundClauses(transcript);
    if (clauses.length >= 2) {
      const subActions: VoiceCommanderAction[] = [];
      let inheritedTarget: 'motka' | 'motki' | 'both' | 'all' | undefined;
      for (const clause of clauses) {
        const sub = parseSingleClause(clause, ctx, lang, false);
        const meaningful = sub.actions.filter((a) => a.actionType !== 'chat_only');
        if (meaningful.length > 0) {
          const explicit = resolveTargetAndExceptions(clause.toLowerCase(), ctx).explicitTarget;
          for (const act of meaningful) {
            if (!explicit && inheritedTarget && (act.actionType === 'move_character' || act.actionType === 'navigate_zone' || act.actionType === 'start_activity')) {
              act.target = inheritedTarget;
            }
            if (explicit && act.target && act.target !== 'system') {
              inheritedTarget = act.target as 'motka' | 'motki' | 'both' | 'all';
            }
            subActions.push(act);
          }
        }
      }
      if (subActions.length >= 2) {
        return {
          detectedLanguage: lang,
          actions: subActions,
          responseTurns: [
            {
              speaker: 'motka',
              text: replyText(
                lang,
                `समझ गया! हम पूरे ${subActions.length} स्टेप्स का प्लान एक-एक करके पूरा कर रहे हैं!`,
                `Samajh gaya! Hum poore ${subActions.length} steps ek-ek karke poora kar rahe hain!`,
                `Got it! Executing all ${subActions.length} steps in order right now.`,
              ),
              emotion: 'Excited',
              voiceMood: 'Happy',
              voiceStyle: 'Confident upbeat tone',
            },
            {
              speaker: 'motki',
              text: replyText(
                lang,
                'चलो शुरू करते हैं, पहला कदम अभी हो रहा है!',
                'Chalo shuru karte hain, pehla step abhi chal raha hai!',
                'On our way—starting the first step right now!',
              ),
              emotion: 'Happy',
              voiceMood: 'Happy',
              voiceStyle: 'Cheerful collaborative tone',
            },
          ],
          bondDelta: 2,
          source: 'offline',
        };
      }
    }
  }

  // 5. Game Lifecycle Controls (Start / Pause / Resume)
  if (rx('pause|रोको|पॉज़|ठहरो').test(lower) && rx('game|world|गेम|दुनिया|sim|सब').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'pause_game', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'ठीक है, मैंने गेम पॉज़ कर दिया है।', 'Theek hai, maine game pause kar diya hai.', 'Okay, I have paused the world.'),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Calm reassuring tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('resume|unpause|वापस शुरू|फिर से चलाओ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'resume_game', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'चलो फिर से शुरू करते हैं!', 'Chalo phir se shuru karte hain!', 'Resuming the world now!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Bright energetic tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('start game|शुरू करो|खेल शुरू|play world').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_game', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'दुनिया शुरू हो गई है, स्वागत है!', 'Duniya shuru ho gayi hai, swagat hai!', 'World started! Welcome back.'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Welcoming upbeat tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 5b. Choco Android / Web Device Action Bridge (WhatsApp, Apps, Calls, Contacts, URLs)
  if (
    rx('whatsapp|व्हाट्सएप|वाट्सएप').test(lower) &&
    rx('open|kholo|khol|chalao|chalu|launch|start|खोलो|चलाओ|ओपन').test(lower)
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'device_action', target: 'choco', deviceAction: { kind: 'open_whatsapp', appName: 'WhatsApp' } }],
      responseTurns: [
        {
          speaker: 'choco',
          text: replyText(
            lang,
            'ठीक है, मैं अभी WhatsApp खोलने की कोशिश कर रहा हूँ!',
            'Theek hai, main abhi WhatsApp open karne ki koshish kar raha hoon!',
            'Sure, opening WhatsApp for you now!',
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful energetic assistant tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // Call explicit phone number (e.g. "Call 9876543210", "9876543210 par call karo")
  const phoneNumberMatch = transcript.match(/(?:\+?\d[\d\s\-]{6,15}\d)/);
  if (
    phoneNumberMatch &&
    rx('call|dial|phone|ring|lagao|karo|मिलाओ|कॉल|फोन').test(lower)
  ) {
    const cleanPhone = phoneNumberMatch[0].replace(/[^\d+]/g, '');
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'device_action', target: 'choco', deviceAction: { kind: 'make_call', phoneNumber: cleanPhone } }],
      responseTurns: [
        {
          speaker: 'choco',
          text: replyText(
            lang,
            `${cleanPhone} पर कॉल शुरू कर रहा हूँ।`,
            `${cleanPhone} par call initiate kar raha hoon.`,
            `Initiating call to ${cleanPhone}.`,
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Clear helpful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // Call contact by name (e.g. "Call Mom", "Mummy ko call karo", "Rahul ko phone lagao")
  if (rx('call|phone|dial|lagao|कॉल|फोन').test(lower)) {
    const callEn = transcript.match(/\b(?:please\s+)?(?:call|dial|phone|ring)\s+(?:my\s+)?([a-zA-Z\u0900-\u097F][a-zA-Z\u0900-\u097F\s]{0,28})/i);
    const callHi = transcript.match(/([a-zA-Z\u0900-\u097F][a-zA-Z\u0900-\u097F\s]{0,28}?)\s+(?:ko|को)\s+(?:call|phone|फोन|कॉल)/i);
    const rawContact = (callHi?.[1] || callEn?.[1] || '')
      .replace(/\b(please|abhi|jara|zara|karo|lagao|do|kar|my|ko|to)\b/gi, '')
      .trim();
    const normalizedContact = /^mother$/i.test(rawContact)
      ? 'Mom'
      : /^father$/i.test(rawContact)
      ? 'Dad'
      : rawContact;
    if (
      normalizedContact &&
      !rx('motka|motki|choco|jaggu|मोटका|मोटकी|चोको|जग्गू').test(normalizedContact.toLowerCase())
    ) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'device_action', target: 'choco', deviceAction: { kind: 'call_contact', contactName: normalizedContact } }],
        responseTurns: [
          {
            speaker: 'choco',
            text: replyText(
              lang,
              `${normalizedContact} को कॉल करने की कोशिश कर रहा हूँ—अगर एक से ज़्यादा नंबर मिले तो पूछूँगा।`,
              `${normalizedContact} ko call karne ki koshish kar raha hoon—agar browser mein contacts access nahi mila toh bata dunga.`,
              `Trying to call ${normalizedContact} via your device bridge now.`,
            ),
            emotion: 'Curious',
            voiceMood: 'Caring',
            voiceStyle: 'Helpful assistant tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
  }

  // Open installed app (YouTube, Instagram, Chrome, Settings, Maps, Gmail, Camera, etc.)
  // When user asks to search/play/watch a channel or mentions TV, let Section 5c open the Smart Mini TV instead!
  const appAliasMatch = lower.match(/\b(youtube|instagram|insta|chrome|settings|google maps|maps|gmail|camera|telegram|spotify|facebook|यूट्यूब|इंस्टाग्राम|क्रोम|सेटिंग्स)\b/i);
  const isYtOrTvPlayIntent =
    rx('search|play|channel|tv|टीवी|सर्च|चैनल|cartoon|song|gaana|video|dikhao|sunao|par|pe|mein|पर|में').test(lower);
  if (
    appAliasMatch &&
    !(isYtOrTvPlayIntent && rx('youtube|यूट्यूब|tv|टीवी').test(lower)) &&
    rx('open|kholo|khol|chalao|chalu|launch|start|खोलो|चलाओ|ओपन').test(lower)
  ) {
    const rawApp = appAliasMatch[1].toLowerCase();
    const appLabel =
      rawApp === 'insta' || rawApp === 'इंस्टाग्राम'
        ? 'Instagram'
        : rawApp === 'youtube' || rawApp === 'यूट्यूब'
        ? 'YouTube'
        : rawApp === 'क्रोम'
        ? 'Chrome'
        : rawApp === 'सेटिंग्स'
        ? 'Settings'
        : rawApp.charAt(0).toUpperCase() + rawApp.slice(1);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'device_action', target: 'choco', deviceAction: { kind: 'open_app', appName: appLabel } }],
      responseTurns: [
        {
          speaker: 'choco',
          text: replyText(
            lang,
            `${appLabel} खोलने की कोशिश कर रहा हूँ!`,
            `${appLabel} open kar raha hoon!`,
            `Opening ${appLabel} now!`,
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Upbeat helpful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 5c. Smart Mini TV (YouTube Search / Channels / Play inside Game TV + Android Apps inside TV)
  if (
    rx('youtube|यूट्यूब|smart tv|mini tv|chhota tv|छोटा टीवी|tv par|tv mein|टीवी पर|टीवी में|tv kholo|टीवी खोलो|channel chalao|चैनल चलाओ').test(
      lower,
    ) &&
    !rx('whatsapp|call|phone').test(lower)
  ) {
    const wantsClose = rx('band|close|off|बंद').test(lower) && rx('tv|टीवी').test(lower);
    if (wantsClose) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'tv_play', target: 'system', tvAction: { open: false } }],
        responseTurns: [
          {
            speaker: 'choco',
            text: replyText(lang, 'ठीक है बॉस, छोटा टीवी बंद कर दिया है।', 'Theek hai Boss, chhota TV band kar diya hai.', 'Closed the Smart Mini TV, Boss.'),
            emotion: 'Calm',
            voiceMood: 'Caring',
            voiceStyle: 'Helpful assistant tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }

    const tvAppMatch = lower.match(/\b(whatsapp|instagram|chrome|maps|gmail|spotify|settings|camera)\b/i);
    if (tvAppMatch && rx('tv|टीवी|app|ऐप').test(lower)) {
      const appName = tvAppMatch[1].charAt(0).toUpperCase() + tvAppMatch[1].slice(1);
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'tv_play', target: 'system', tvAction: { open: true, mode: 'apps', appName } }],
        responseTurns: [
          {
            speaker: 'choco',
            text: replyText(
              lang,
              `जी बॉस! स्मार्ट टीवी में ${appName} ऐप डॉक खोल रहा हूँ!`,
              `Ji Boss! Smart TV mein ${appName} app launch kar raha hoon!`,
              `Yes Boss! Launching ${appName} on your Smart Mini TV!`,
            ),
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Obedient upbeat assistant',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }

    // Extract YouTube search query cleanly if present
    let ytQuery = transcript
      .replace(/(?:youtube|यूट्यूब|smart tv|mini tv|chhota tv|छोटा टीवी|tv par|tv mein|टीवी पर|टीवी में|channel|चैनल)/gi, ' ')
      .replace(/\b(?:par|pe|mein|search|play|chalao|chala|kholo|open|on|dikhao|sunao|karo|please|boss|बॉस|सर्च|चलाओ|खोलो|दिखाओ|प्ले|करो)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!ytQuery || ytQuery.length < 2) {
      ytQuery = 'Motka Motki cartoon hindi';
    }
    return {
      detectedLanguage: lang,
      actions: [
        {
          actionType: 'tv_play',
          target: 'system',
          tvAction: { open: true, mode: 'youtube', query: ytQuery },
        },
      ],
      responseTurns: [
        {
          speaker: 'choco',
          text: replyText(
            lang,
            `जी बॉस! छोटे टीवी पर YouTube खोलकर "${ytQuery}" चला रहा हूँ!`,
            `Ji Boss! Chhote TV par YouTube kholkar "${ytQuery}" play kar raha hoon!`,
            `Right away Boss! Opening Smart Mini TV to play "${ytQuery}" on YouTube!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Obedient energetic tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  // 5b. Airplane World Explorer & Space Rocket Galaxy Explorer (with HD Target Selection)
  if (
    rx('space|galaxy|rocket|planet|antariksh|moon|chand|चांद|चाँद|mars|mangal|मंगल|saturn|shani|शनि|jupiter|brihaspati|बृहस्पति|रॉकेट|अंतरिक्ष|स्पेस|गैलेक्सी|ग्रह').test(lower)
  ) {
    const rocketTarget = rx('galaxy|milky|गैलेक्सी|आकाशगंगा').test(lower)
      ? 'galaxy'
      : rx('moon|chand|lunar|चांद|चाँद').test(lower)
      ? 'moon'
      : rx('mars|mangal|मंगल').test(lower)
      ? 'mars'
      : rx('saturn|shani|rings|शनि').test(lower)
      ? 'saturn'
      : rx('jupiter|brihaspati|बृहस्पति').test(lower)
      ? 'jupiter'
      : 'earth';
    return {
      detectedLanguage: lang,
      actions: [
        {
          actionType: 'start_activity',
          activity: 'space_galaxy',
          zone: 'outer_space',
          target: 'all',
          flightTarget: rocketTarget,
        },
        { actionType: 'camera_control', cameraPreset: 'space_cam' },
      ],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            rocketTarget === 'galaxy'
              ? 'थ्री टू वन लिफ्ट ऑफ बॉस! हमारा रॉकेट सीधी फुल HD मिल्की-वे गैलेक्सी की ओर उड़ चला है!'
              : rocketTarget === 'earth'
              ? 'थ्री टू वन लिफ्ट ऑफ बॉस! हम सब रॉकेट में बैठकर नीली पृथ्वी के बाहर अंतरिक्ष की सैर पर निकल चुके हैं!'
              : `जी बॉस! रॉकेट सीधा ${rocketTarget.toUpperCase()} की कक्षा में जा रहा है!`,
            rocketTarget === 'galaxy'
              ? 'Three two one lift off Boss! Hamara rocket seedha Full HD Milky Way Galaxy ki taraf ud chala hai!'
              : rocketTarget === 'earth'
              ? 'Three two one lift off Boss! Hum sab rocket mein baithkar Real Earth ke bahar space dekhne nikal chuke hain!'
              : `Ji Boss! Rocket seedha ${rocketTarget.toUpperCase()} orbit ki taraf badh raha hai!`,
            rocketTarget === 'galaxy'
              ? 'Three two one lift off Boss! Our space rocket is heading straight toward the Full HD Milky Way Galaxy!'
              : rocketTarget === 'earth'
              ? 'Three two one lift off Boss! We launched our space rocket outside Real Earth to explore space!'
              : `Roger Boss! Steering our space rocket into ${rocketTarget.toUpperCase()} orbit!`,
          ),
          emotion: 'Surprised',
          voiceMood: 'Surprise',
          voiceStyle: 'Awestruck space explorer tone',
        },
        {
          speaker: 'motki',
          text: replyText(
            lang,
            'बॉस, नीचे कंट्रोल पैनल से आप खुद भी रॉकेट को बाएँ-दाएँ या ऊपर-नीचे चला सकते हैं!',
            'Boss, screen ke control panel se aap khud bhi rocket ko left-right, up-down aur turbo pilot kar sakte hain!',
            'Boss, you can use the cockpit control panel buttons to pilot, boost, and warp to any planet!',
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Joyful excited tone',
        },
      ],
      bondDelta: 3,
      source: 'offline',
    };
  }

  if (
    rx('airplane|aeroplane|aroplane|plane|jahaj|हवाई जहाज|एरोप्लेन|जहाज|आसमान|real earth|prithvi|पृथ्वी|ऊपर उड़|upar ud|high altitude').test(lower)
  ) {
    const planeTarget = rx('real earth|earth|prithvi|dharti|upar|high|sky view|space view|पृथ्वी|धरती|ऊपर|ऊँचाई').test(lower)
      ? 'stratosphere'
      : rx('beach|ocean|samundar|समुद्र|बीच').test(lower)
      ? 'beach'
      : rx('mela|fair|jhula|मेला').test(lower)
      ? 'mela'
      : 'city';
    return {
      detectedLanguage: lang,
      actions: [
        {
          actionType: 'start_activity',
          activity: 'airplane_tour',
          zone: 'sky_tour',
          target: 'all',
          flightTarget: planeTarget,
        },
        { actionType: 'camera_control', cameraPreset: 'airplane_cam' },
      ],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            planeTarget === 'stratosphere'
              ? 'जी बॉस! हवाई जहाज़ बहुत ऊपर उड़ रहा है—नीचे देखिए पूरी असली गोल पृथ्वी, बादल और नीला वायुमंडल चमक रहा है!'
              : 'जी बॉस! मोटका-मोटकी, चोको और जग्गू हवाई जहाज़ में बैठकर आसमान से पूरी दुनिया घूम रहे हैं!',
            planeTarget === 'stratosphere'
              ? 'Ji Boss! Airplane upar stratosphere mein chadh raha hai—neeche dekhiye ekdum Real Earth, clouds aur blue atmosphere dikh raha hai!'
              : 'Ji Boss! Motka-Motki, Choco aur Jaggu airplane mein baithkar aasman se poori duniya ghoom rahe hain!',
            planeTarget === 'stratosphere'
              ? 'Climbing to high altitude Boss! Look below—our curved Real Earth, oceans, clouds, and blue atmosphere shine clearly!'
              : 'Yes Boss! Motka, Motki, Choco, and Jaggu are flying in our 3D airplane exploring the world from the sky!',
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Adventurous pilot tone',
        },
      ],
      bondDelta: 3,
      source: 'offline',
    };
  }

  // 6. Grand Mela / Jhula / Dragon Ride & City Events
  if (rx('mela|fair|carnival|festival|jhula|dragon|ferris|carousel|मेला|झूला|ड्रैगन|उत्सव').test(lower)) {
    const rideKind: 'ferris' | 'dragon' | 'carousel' | 'all' = rx('dragon|ड्रैगन').test(lower)
      ? 'dragon'
      : rx('carousel|ghoda|merry').test(lower)
      ? 'carousel'
      : rx('ferris|bada jhula|बड़ा झूला').test(lower)
      ? 'ferris'
      : 'all';
    return {
      detectedLanguage: lang,
      actions: [
        { actionType: 'city_event', cityEventKind: 'fair_festival', target: 'system' },
        { actionType: 'start_activity', activity: 'mela_ride', zone: 'amusement_park', rideKind, target: 'all' },
      ],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            `जी बॉस! हम सब मेले में बड़े झूले और ड्रैगन राइड पर बैठकर घूम रहे हैं!`,
            `Ji Boss! Hum sab mele mein bade jhule aur Dragon ride par baithkar jhool rahe hain!`,
            `Yes Boss! Everyone is heading to the Mela to ride the giant Jhula and Dragon coaster!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Festive excited tone',
        },
      ],
      bondDelta: 3,
      source: 'offline',
    };
  }
  if (rx('concert|कार्यक्रम|karyakram|event|majedar|मजेदार|surprise event|party night|night party').test(lower)) {
    const kind = /night|party|पार्टी/i.test(lower)
      ? 'night_party'
      : /majedar|surprise|मजेदार/i.test(lower)
      ? 'ai_surprise'
      : 'park_concert';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'city_event', cityEventKind: kind, target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(
            lang,
            'चलो! शानदार कार्यक्रम और मज़ेदार जश्न शुरू हो रहा है!',
            'Chalo! Shandaar karyakram aur mazedar jashn shuru ho raha hai!',
            'Let us go! Starting an exciting city celebration right now!',
          ),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Celebratory enthusiastic tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }
  if (rx('new restaurant|naya restaurant|food festival|नया रेस्टोरेंट|रेस्टोरेंट खोलो').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'city_event', cityEventKind: 'food_festival', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'बढ़िया! चलो शहर के नए फूड फेस्टिवल और रेस्टोरेंट चलते हैं!', 'Badhiya! Chalo naye food festival aur restaurant chalte hain!', 'Yum! Opening the city food festival at the restaurant!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm joyful tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  // 7. Home Control (Decorate Villa / Lights / TV / Sofa)
  if (
    (rx('decorate|design|prepare|taiyar|sajao|सुंदर|तैयार|सजाओ').test(lower) &&
      rx('home|house|villa|ghar|घर|विला').test(lower)) ||
    rx('sundar ghar|सुंदर घर').test(lower)
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'home_control', homeAction: 'decorate_villa', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(
            lang,
            'वाह! मैंने सुंदर फेयरी लाइट्स, पौधे और गर्मजोशी से पूरा घर सजा दिया है!',
            'Wah! Maine sundar fairy lights, plants aur cozy theme se poora ghar saja diya hai!',
            'Done! Your villa is decorated with cozy fairy lights and indoor plants!',
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Warm proud decorator tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }
  if (rx('party light|disco light|पार्टी लाइट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'home_control', homeAction: 'party_lights', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'घर में पार्टी लाइट्स ऑन कर दी हैं!', 'Ghar mein party lights on kar di hain!', 'Turned on party lights in the villa!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Playful upbeat tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('lights? on|light jalao|batti jalao|लाइट जलाओ|लाइट ऑन').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'home_control', homeAction: 'lights_on', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'घर की लाइट्स जला दी हैं।', 'Ghar ki lights jala di hain.', 'Turned the house lights on.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('lights? off|light band|batti band|लाइट बंद').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'home_control', homeAction: 'lights_off', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'लाइट्स धीमी कर दी हैं।', 'Lights dheemi kar di hain.', 'Dimmed the villa lights.'),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Soft calm tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('turn on tv|tv on|watch tv|tv chalao|टीवी चलाओ|टीवी ऑन').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [
        { actionType: 'home_control', homeAction: 'tv_on', target: 'both' },
        { actionType: 'tv_play', target: 'system', tvAction: { open: true, mode: 'youtube', query: 'Motka Motki cartoon hindi' } },
      ],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'जी बॉस! लिविंग रूम टीवी और स्मार्ट YouTube टीवी दोनों ऑन कर दिए हैं!', 'Ji Boss! Living room TV aur Smart YouTube TV dono on kar diye hain!', 'Yes Boss! Living room TV and Smart Mini TV are both on!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Cozy cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 8. Screenshot / Photo
  if (rx('screenshot|snapshot|take photo|take a photo|selfie|फोटो लो|फोटो खींचो|स्क्रीनशॉट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'take_screenshot', target: 'system' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'चीज़! मैंने प्यारी फोटो खींच ली है!', 'Cheese! Maine pyaari photo le li hai!', 'Cheese! I snapped a photo for you.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Playful cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 9. Weather, Time of Day, Language, Subtitles, Music & Graphics Settings
  if (rx('rain|barish|baarish|बारिश|बरसात').test(lower)) {
    const stopRain = rx('stop|band|off|हटाओ|बंद').test(lower);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'weather', settingValue: stopRain ? 'sunny' : 'light_rain' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: stopRain
            ? replyText(lang, 'बारिश रोक दी है, अब प्यारी धूप निकल आई!', 'Barish rok di hai, ab dhoop nikal aayi!', 'Cleared the rain—sunny skies are back!')
            : replyText(lang, 'लो, शहर में मीठी बारिश शुरू हो गई!', 'Lo, shehar mein meethi barish shuru ho gayi!', 'Making it rain gently across the city!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Cheerful weather tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('snow|snowfall|barf|बर्फ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'weather', settingValue: 'snowfall' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'वाह, बर्फबारी शुरू हो गई!', 'Wah, snowfall shuru ho gayi!', 'Let it snow across Mega City!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Delighted bright tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('sunny|clear sky|धूप|साफ मौसम|dhoop').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'weather', settingValue: 'sunny' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'मौसम बिल्कुल साफ़ और सुनहरा कर दिया है!', 'Mausam bilkul saaf aur sunehra kar diya hai!', 'Set the weather to bright sunny skies!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm upbeat tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('night mode|make it night|raat|रात').test(lower) && !rx('party|पार्टी').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'timeOfDay', settingValue: 'night' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'आसमान में तारे चमक उठे—अब सुंदर रात हो गई है!', 'Aasmaan mein taare chamak uthe—ab raat ho gayi hai!', 'Stars are out—switched the world to night!'),
          emotion: 'Calm',
          voiceMood: 'Romantic',
          voiceStyle: 'Soft dreamy tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('morning|subah|सुबह|daytime|din kar|दिन कर').test(lower)) {
    const val = rx('morning|subah|सुबह').test(lower) ? 'morning' : 'afternoon';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'timeOfDay', settingValue: val }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'ताज़ा सुबह की रोशनी कर दी है!', 'Taaza subah ki roshni kar di hai!', 'Bright daytime sunlight is back!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Fresh energetic tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('evening|shaam|sunset|शाम|सूर्यास्त').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'timeOfDay', settingValue: 'evening' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'सुनहरी शाम का नज़ारा सेट कर दिया है!', 'Sunehri shaam set kar di hai!', 'Switched to golden sunset evening!'),
          emotion: 'Happy',
          voiceMood: 'Romantic',
          voiceStyle: 'Warm poetic tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('graphics|quality|ग्राफिक्स|क्वालिटी').test(lower)) {
    const q = rx('ultra|4k|best|high|अच्छा').test(lower)
      ? lower.includes('ultra') || lower.includes('4k')
        ? 'ultra'
        : 'high'
      : lower.includes('low')
      ? 'low'
      : 'medium';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'graphicsQuality', settingValue: q }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, `ग्राफिक्स क्वालिटी ${q} पर सेट कर दी है!`, `Graphics quality ${q} par set kar di hai!`, `Set graphics quality to ${q}.`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Clear helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('music|gaana sound|संगीत').test(lower) && rx('off|mute|stop|on|chalu|बंद|चालू').test(lower)) {
    const on = rx('on|chalu|start|play|चालू').test(lower);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'musicEnabled', settingValue: String(on) }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, on ? 'म्यूज़िक चालू कर दिया!' : 'म्यूज़िक बंद कर दिया।', on ? 'Music on kar diya!' : 'Music band kar diya.', on ? 'Music turned on!' : 'Music muted.'),
          emotion: 'Calm',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('subtitle|subtitles|सबटाइटल').test(lower)) {
    const on = !rx('off|hide|band|बंद').test(lower);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'update_setting', settingKey: 'subtitles', settingValue: String(on) }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, on ? 'सबटाइटल चालू हैं।' : 'सबटाइटल छुपा दिए हैं।', on ? 'Subtitles on hain.' : 'Subtitles off kar diye.', on ? 'Subtitles enabled.' : 'Subtitles hidden.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }

  // 10. Vehicle Controls (Bring / Park / Drive To / Enter / Exit / Select)
  const matchedVeh = HERO_VEHICLE_CATALOG.find(
    (v) =>
      new RegExp(`\\b${v.id}\\b`, 'i').test(lower) ||
      lower.includes(v.label.toLowerCase()) ||
      (v.id === 'moto' && rx('superbike|bike|बाइक').test(lower)) ||
      (v.id === 'bicycle' && rx('cycle|साइकिल').test(lower)) ||
      (v.id === 'tractor' && rx('tractor|ट्रैक्टर|trolley|ट्रॉली').test(lower)),
  );
  const wantsVehicle = Boolean(
    matchedVeh || rx('car|gaadi|gadi|vehicle|tractor|गाड़ी|कार|वाहन|ट्रैक्टर').test(lower),
  );
  if (wantsVehicle) {
    if (rx('exit|get out|leave|बाहर निकलो|उतरो|utro').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'vehicle_control', vehicleAction: 'exit' }],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(lang, `ठीक है ${userHi}, हम गाड़ी से बाहर आ गए हैं।`, `Theek hai ${userHinglish}, hum gaadi se bahar aa gaye.`, `Exited the vehicle, ${userEn}.`),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Friendly tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('park|parking|पार्क|पार्किंग में लगाओ').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'vehicle_control', vehicleAction: 'park' }],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(lang, `गाड़ी को सुरक्षित पार्किंग में लगा दिया है ${userHi}!`, `Gaadi ko parking mein laga diya hai ${userHinglish}!`, `Safely parked the vehicle in the bay, ${userEn}!`),
            emotion: 'Calm',
            voiceMood: 'Happy',
            voiceStyle: 'Reliable driver tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
    const driveZone = resolveZoneAlias(lower);
    if (
      driveZone &&
      driveZone.zone !== 'parking_building' &&
      rx('drive|le chalo|chalo|jao|जाएं|ले चलो|चलो|take|go').test(lower)
    ) {
      const loc = WORLD_LOCATIONS.find((w) => w.id === driveZone.zone);
      return {
        detectedLanguage: lang,
        actions: [
          {
            actionType: 'vehicle_control',
            vehicleAction: 'drive_to',
            zone: driveZone.zone,
            vehicleVariant: matchedVeh?.id as HeroVehicleVariant | undefined,
          },
        ],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(
              lang,
              `सीट बेल्ट बांध लो ${userHi}! मैं ${matchedVeh?.labelHi || 'गाड़ी'} चलाकर ${loc?.labelHi || driveZone.zone} ले जा रहा हूँ!`,
              `Seat belt bandh lo ${userHinglish}! Main ${matchedVeh?.id === 'tractor' ? 'tractor' : 'gaadi'} se ${loc?.labelEn || driveZone.zone} le ja raha hoon!`,
              `Buckle up ${userEn}! Driving the ${matchedVeh?.label || 'car'} straight to ${loc?.labelEn || driveZone.zone}!`,
            ),
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Energetic driver tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
    if (rx('bring|nikal|nikalo|nikale|nikalna|lekar aao|le aao|lao|निकल|निकालो|निकाले|लेकर आओ|लाओ|summon|call').test(lower)) {
      const vehHi = matchedVeh?.labelHi || 'गाड़ी';
      const vehEn = matchedVeh?.label || 'car';
      return {
        detectedLanguage: lang,
        actions: [
          {
            actionType: 'vehicle_control',
            vehicleAction: 'bring',
            vehicleVariant: matchedVeh?.id as HeroVehicleVariant | undefined,
          },
        ],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(
              lang,
              `लो ${userHi}, मैं तुरंत ${vehHi} लेकर आ गया!`,
              `Lo ${userHinglish}, main turant ${matchedVeh?.id === 'tractor' ? 'tractor' : 'gaadi'} lekar aa gaya!`,
              `Bringing the ${vehEn} right up to you, ${userEn}!`,
            ),
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful energetic tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
    if (rx('enter|get in|drive|sit|baitho|बैठो|चलाओ').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [
          ...(matchedVeh
            ? [{ actionType: 'vehicle_control' as const, vehicleAction: 'select' as const, vehicleVariant: matchedVeh.id }]
            : []),
          { actionType: 'vehicle_control', vehicleAction: 'enter' },
        ],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(
              lang,
              `चलो ${userHi}, ${matchedVeh?.labelHi || 'गाड़ी'} में बैठते हैं—ड्राइव के लिए तैयार!`,
              `Chalo ${userHinglish}, ${matchedVeh?.id === 'tractor' ? 'tractor' : 'gaadi'} mein baithte hain, drive ready!`,
              `Hopping into the ${matchedVeh?.label || 'vehicle'} now, ${userEn}!`,
            ),
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Excited playful tone',
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
    if (matchedVeh) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'vehicle_control', vehicleAction: 'select', vehicleVariant: matchedVeh.id as HeroVehicleVariant }],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(lang, `${matchedVeh.labelHi} तैयार है!`, `${matchedVeh.label} select kar liya hai!`, `Selected ${matchedVeh.label}.`),
            emotion: 'Excited',
            voiceMood: 'Happy',
            voiceStyle: 'Cheerful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
  }

  // 11. Camera Controls (Rotate, Zoom, Reset, Presets)
  if (rx('camera|कैमरा|view').test(lower) && rx('reset|normal|default|रीसेट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraAdjust: 'reset' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'कैमरा नॉर्मल कर दिया है।', 'Camera normal kar diya hai.', 'Reset the camera view.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('rotate|turn|घुमाओ|कैमरा घुमाओ').test(lower) && rx('left|बाएं|बायें').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraAdjust: 'rotate_left' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'कैमरा बाएं घुमा दिया है।', 'Camera left ghooma diya hai.', 'Rotated camera left.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Clear helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('rotate|turn|घुमाओ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraAdjust: 'rotate_right' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'कैमरा घुमा दिया है।', 'Camera ghooma diya hai.', 'Rotated the camera.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Clear helpful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('zoom in|पास लाओ|ज़ूम इन|करीब').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraAdjust: 'zoom_in' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'कैमरा पास ले आई हूँ।', 'Camera paas le aayi hoon.', 'Zoomed in closer.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Friendly female tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('zoom out|दूर करो|ज़ूम आउट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraAdjust: 'zoom_out' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'कैमरा ज़ूम आउट कर दिया है।', 'Camera zoom out kar diya hai.', 'Zoomed out.'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Friendly female tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('movie mode|मूवी मोड').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraPreset: 'movie' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'सिनेमैटिक मूवी मोड ऑन कर दिया है!', 'Movie mode on kar diya hai!', 'Movie mode activated!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Excited cheerful tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (/\b(first person|third person|wide city|closeup|close up|cinematic|follow cam)\b/i.test(lower)) {
    const preset: CameraPreset = lower.includes('first')
      ? 'first_person'
      : lower.includes('third')
      ? 'third_person'
      : lower.includes('wide')
      ? 'wide_city'
      : lower.includes('close')
      ? 'closeup'
      : lower.includes('cinematic')
      ? 'cinematic'
      : 'follow';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'camera_control', cameraPreset: preset }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'कैमरा मोड बदल दिया है।', 'Camera mode badal diya hai.', `Switched to ${preset.replace('_', ' ')} camera.`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful male tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }

  // 12. Open UI / Map / Settings / Inventory / Home Designer / Voice Studio
  if (rx('open|show|खोलो|दिखाओ').test(lower)) {
    if (rx('map|नक्शा|मैप').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'world_map' }],
        responseTurns: [
          {
            speaker: 'motki',
            text: replyText(lang, 'मैंने शहर का मैप खोल दिया है।', 'Maine city map khol diya hai.', 'Opened the city map for you.'),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful female tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('voice settings|voice studio|वॉइस सेटिंग|माइक सेटिंग').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'voice_studio' }],
        responseTurns: [
          {
            speaker: 'motki',
            text: replyText(lang, 'वॉइस स्टूडियो खोल दिया है।', 'Voice studio khol diya hai.', 'Opened Voice Universe settings.'),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('home designer|interior|डिज़ाइन').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'home_designer' }],
        responseTurns: [
          {
            speaker: 'motki',
            text: replyText(lang, 'होम डिज़ाइनर खोल दिया है!', 'Home designer khol diya hai!', 'Opened the Home Designer!'),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('multiplayer|friends|मल्टीप्लेयर').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'multiplayer' }],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(lang, 'मल्टीप्लेयर लॉबी खोल दी है।', 'Multiplayer khol diya hai.', 'Opened Multiplayer lobby.'),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('ai studio|dreams|सपने').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'ai_studio' }],
        responseTurns: [
          {
            speaker: 'motki',
            text: replyText(lang, 'AI स्टूडियो खोल दिया है!', 'AI Studio khol diya hai!', 'Opened the AI Studio.'),
            emotion: 'Curious',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('settings|सेटिंग|सेटिंग्स').test(lower)) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer: 'game_settings' }],
        responseTurns: [
          {
            speaker: 'motka',
            text: replyText(lang, 'सेटिंग्स खोल दी हैं।', 'Settings khol di hain.', 'Opened settings.'),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Clear helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
    if (rx('memories|यादें|inventory|garage|vehicles|missions|activities').test(lower)) {
      const uiDrawer =
        lower.includes('memor') || lower.includes('याद')
          ? 'memories'
          : lower.includes('mission')
          ? 'missions'
          : lower.includes('activit')
          ? 'activities'
          : 'vehicles';
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'open_ui', uiDrawer }],
        responseTurns: [
          {
            speaker: 'motki',
            text: replyText(lang, 'ठीक है, खोल दिया है।', 'Theek hai, khol diya hai.', `Opened ${uiDrawer.replace('_', ' ')}.`),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: 'Helpful tone',
          },
        ],
        bondDelta: 0,
        source: 'offline',
      };
    }
  }

  // 13. NPC Voice Interaction (by Name, Role, or "nearest person")
  const npcRoleMap: Array<{ re: RegExp; npcId: string }> = [
    { re: rx('shopkeeper|merchant|dukaan|दुकानदार'), npcId: 'npc_shopkeeper' },
    { re: rx('barista|coffee wale|कैफे|चाय वाले'), npcId: 'npc_barista' },
    { re: rx('driver|taxi|cab|ड्राइवर|टैक्सी'), npcId: 'npc_driver' },
    { re: rx('doctor|nurse|डॉक्टर'), npcId: 'npc_doctor' },
    { re: rx('student|teacher|छात्र|पढ़ने'), npcId: 'npc_student' },
    { re: rx('villager|farmer|किसान|गाँव'), npcId: 'npc_villager' },
    { re: rx('pilot|पायलट'), npcId: 'npc_pilot' },
    { re: rx('nearest person|someone nearby|paas wale|आसपास|किसी से बात'), npcId: 'npc_park_friend' },
  ];
  for (const roleMatch of npcRoleMap) {
    if (roleMatch.re.test(lower) && rx('talk|speak|ask|call|meet|baat|bolo|बोलो|बात|मिलो').test(lower)) {
      const npc = CITY_NPCS.find((n) => n.id === roleMatch.npcId) || CITY_NPCS[0];
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'npc_interact', npcId: npc.id, target: npc.id }],
        responseTurns: [
          {
            speaker: 'npc',
            npcId: npc.id,
            text: replyText(
              lang,
              `नमस्ते! मैं ${npc.nameHi} (${npc.occupation}) हूँ। बताइए, क्या सेवा करूँ?`,
              `Namaste! Main ${npc.name} (${npc.occupation}) hoon. Boliye kya madad karoon?`,
              `Hello! I am ${npc.name}, the ${npc.occupation}. How can I assist you?`,
            ),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: `Warm friendly ${npc.occupation} tone`,
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
  }
  for (const npc of CITY_NPCS) {
    const first = npc.name.split(' ')[0].toLowerCase();
    if (lower.includes(first) || lower.includes(npc.nameHi.toLowerCase())) {
      return {
        detectedLanguage: lang,
        actions: [{ actionType: 'npc_interact', npcId: npc.id, target: npc.id }],
        responseTurns: [
          {
            speaker: 'npc',
            npcId: npc.id,
            text: replyText(
              lang,
              `नमस्ते! मैं ${npc.nameHi} (${npc.occupation}) हूँ। बताइए, आपकी क्या मदद करूँ?`,
              `Namaste! Main ${npc.name} hoon. Boliye kya madad karoon?`,
              `Hello! I am ${npc.name}, the ${npc.occupation}. How can I help?`,
            ),
            emotion: 'Happy',
            voiceMood: 'Happy',
            voiceStyle: `Warm friendly ${npc.occupation} tone`,
          },
        ],
        bondDelta: 1,
        source: 'offline',
      };
    }
  }

  // 14. Expressive Stunts, Postures, Love Story, Group Banter, Boxing, Racing & Fishing Pond
  if (
    rx('love story|pyar|romantic|लव स्टोरी|प्यार की कहानी|रोमांटिक').test(lower) ||
    (rx('talk to each other|aapas mein|आपस में|एक दूसरे से|se baat karo|से बात करो').test(lower) &&
      (rx('motka|मोटका').test(lower) || rx('choco|चोको').test(lower) || rx('jaggu|जग्गू').test(lower) || rx('sab|all|सब').test(lower)))
  ) {
    const isChocoJaggu = target === 'choco_jaggu' || rx('choco|चोको').test(lower) || rx('jaggu|जग्गू').test(lower);
    const pairTarget = isChocoJaggu ? 'choco_jaggu' : rx('love story|लव स्टोरी|motka|मोटका').test(lower) ? 'both' : 'all';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'group_command', target: pairTarget, moveMode: 'pair_chat', exceptions }],
      responseTurns: isChocoJaggu
        ? [
            {
              speaker: 'choco',
              text: replyText(
                lang,
                `जग्गू भाई, ${userHi} देख रहे हैं—आज बॉक्सिंग रिंग में कौन जीतेगा, मैं या मोटका?`,
                `Jaggu bhai, ${userHinglish} dekh rahe hain—aaj boxing ring mein kaun jeetega, main ya Motka?`,
                `Hey Jaggu! ${userEn} is watching—who takes the boxing crown today, me or Motka?`,
              ),
              emotion: 'Playful',
              voiceMood: 'Laughing',
              voiceStyle: 'Cheeky buddy tone',
            },
            {
              speaker: 'jaggu',
              text: replyText(
                lang,
                'चोको तू समोसे से फोकस हटा ले तो बात बने! वरना रेस ट्रैक पर मोटका फिर बाज़ी मार लेगा!',
                'Choco tu samose se focus hata le toh baat bane! Warna race track par Motka phir jeet jayega!',
                'Ha! Put down the snacks first Choco, or Motka will lap both of us at the race track!',
              ),
              emotion: 'Excited',
              voiceMood: 'Funny',
              voiceStyle: 'Witty playful buddy voice',
            },
          ]
        : [
            {
              speaker: 'motka',
              text: replyText(
                lang,
                `मोटकी, जब तुम तालाब किनारे मुस्कुराती हो ना, ${userHi} के इस शहर की हर रोशनी फीकी लगती है!`,
                `Motki, jab tum pond kinare muskurati ho na, ${userHinglish} ke is shehar ki har roshni feeki lagti hai!`,
                `Motki, whenever you smile by the sunset pond, the whole city lights up for ${userEn} and us!`,
              ),
              emotion: 'Shy',
              voiceMood: 'Romantic',
              voiceStyle: 'Soft romantic Indian male voice',
            },
            {
              speaker: 'motki',
              text: replyText(
                lang,
                'अरे मोटका, इतना प्यारा बोलकर मुझे शर्मा देते हो! चलो हाथ पकड़कर मेले तक टहलते हैं।',
                'Arre Motka, itna pyaara bolkar mujhe sharma dete ho! Chalo haath pakad kar walk karte hain.',
                'Aww Motka, you always make me blush! Hold my hand and let us stroll together.',
              ),
              emotion: 'Caring',
              voiceMood: 'Romantic',
              voiceStyle: 'Sweet loving Indian female voice',
            },
          ],
      bondDelta: 3,
      source: 'offline',
    };
  }

  if (rx('propose|angoothi|अंगूठी|ghutne|प्रपोज़|प्रपोज|घुटने पर').test(lower) && !rx('boxing|बॉक्सिंग').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target: 'both', moveMode: 'propose', exceptions }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            `मोटकी, ${userHi} के सामने कहता हूँ—क्या तुम हमेशा मेरा हाथ थामोगी?`,
            `Motki, ${userHinglish} ke saamne kehta hoon—kya tum hamesha mera haath thaamogi?`,
            `Motki, right in front of ${userEn}—will you always be my forever partner?`,
          ),
          emotion: 'Shy',
          voiceMood: 'Romantic',
          voiceStyle: 'Deep tender proposal voice',
        },
        {
          speaker: 'motki',
          text: replyText(
            lang,
            'हाँ मोटका! हज़ार बार हाँ! तुम मेरी पूरी दुनिया हो!',
            'Haan Motka! Hazaar baar haan! Tum meri poori duniya ho!',
            'Yes Motka, a thousand times yes! You mean the whole world to me!',
          ),
          emotion: 'Excited',
          voiceMood: 'Romantic',
          voiceStyle: 'Joyful tearful romantic voice',
        },
      ],
      bondDelta: 5,
      source: 'offline',
    };
  }

  if (rx('hold hands|haath pakdo|haath pakad|हाथ पकड़ो|हाथ थामो').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target: 'both', moveMode: 'hold_hands', exceptions }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(
            lang,
            `लो मोटका, हाथ पकड़ लिया! ${userHi} देखिए हमारी जोड़ी कितनी प्यारी है!`,
            `Lo Motka, haath pakad liya! ${userHinglish} dekhiye hamari jodi kitni pyaari hai!`,
            `Holding hands together now! Look at us, ${userEn}!`,
          ),
          emotion: 'Happy',
          voiceMood: 'Romantic',
          voiceStyle: 'Sweet affectionate tone',
        },
      ],
      bondDelta: 3,
      source: 'offline',
    };
  }

  if (rx('slap|thappad|chata|चाटा|थप्पड़|थप्पड').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'slap', exceptions }],
      responseTurns: [
        {
          speaker: target === 'motki' ? 'motka' : 'motki',
          text: replyText(
            lang,
            `अरे बाप रे! इतना ज़ोरदार थप्पड़! ${userHi} बचाओ, मैं तो अब सीधा हो गया!`,
            `Arre baap re! Itna zordaar thappad! ${userHinglish} bachao, main toh seedha ho gaya!`,
            `Whoa, what a playful slap! ${userEn}, save me!`,
          ),
          emotion: 'Surprised',
          voiceMood: 'Funny',
          voiceStyle: 'Dramatic comic gasp tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  if (rx('flip|backflip|palto|palti|पलटो|फ्लिप|पलटी').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'flip', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(
            lang,
            `देखो ${userHi}—पूरा 360 डिग्री हवा में फ्लिप! हुर्‍रे!`,
            `Dekho ${userHinglish}—poora 360 degree hawa mein flip! Hurray!`,
            `Watch this 360-degree mid-air flip, ${userEn}!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Acrobatic joyful tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  if (rx('lie down|let jao|niche leto|लेट जाओ|नीचे लेटो|लेट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'lie_down', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(
            lang,
            `जी ${userHi}! लो मैं आराम से ज़मीन पर लेट गया।`,
            `Ji ${userHinglish}! Lo main aaram se zameen par let gaya.`,
            `Right away, ${userEn}! Lying down comfortably right now.`,
          ),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Relaxed obedient tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  if (rx('boxing|box|boxing ring|मुक्केबाज़ी|बॉक्सिंग|लड़ाई').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_activity', activity: 'boxing', zone: 'boxing_ring', target: 'all', exceptions }],
      responseTurns: [
        {
          speaker: 'choco',
          text: replyText(
            lang,
            `डिंग-डिंग-डिंग! ${userHi}, बॉक्सिंग रिंग में ग्लव्स पहनकर धमाकेदार मैच शुरू हो रहा है!`,
            `Ding-ding-ding! ${userHinglish}, boxing ring mein gloves pehen kar match shuru ho raha hai!`,
            `Ding-ding-ding! Gloves on in the Boxing Ring, ${userEn}!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Hype ring announcer tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  if (rx('racing|car race|race|रेसिंग|रेस लगाओ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_activity', activity: 'racing', zone: 'race_track', target: 'all', exceptions }],
      responseTurns: [
        {
          speaker: 'jaggu',
          text: replyText(
            lang,
            `टर्बो इंजन ऑन! ${userHi}, रेसिंग ट्रैक पर असली स्पीड मुकाबला शुरू करते हैं!`,
            `Turbo engine on! ${userHinglish}, racing track par asli speed race shuru karte hain!`,
            `Engines roaring! Heading straight to the Turbo Racing Circuit, ${userEn}!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Fast excited racer voice',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  if (rx('fishing|fish|machhli|machli|मछली|तालाब').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_activity', activity: 'fishing', zone: 'pond_pier', target: 'all', exceptions }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(
            lang,
            `चलो ${userHi}! तालाब में रंग-बिरंगी मछलियाँ तैर रही हैं—आज फिशिंग में बहुत मज़ा आएगा!`,
            `Chalo ${userHinglish}! Talab mein rang-birangi machhliyan tair rahi hain—fishing mein maza aayega!`,
            `Look at all those colorful fish in the pond! Going fishing at the pier now, ${userEn}!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Delighted peaceful tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  // Group Social & Character Commands (Introduce, Daily Routine, Divide Teams, Call Companion)
  if (rx('introduce|parichay|परिचय|who are you|apna naam').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'group_command', target: 'all', moveMode: 'introduce', exceptions }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            `नमस्ते ${userHi}! मैं ${ctx.nameMotka || 'मोटका'} हूँ — गाड़ी रेसिंग, बॉक्सिंग, मेले का झूला और मोटकी से प्यार मेरा शौक है!`,
            `Namaste ${userHinglish}! Main ${ctx.nameMotka || 'Motka'} hoon — racing, boxing, mela aur Motki ka pyaar meri zindagi hai!`,
            `Hello ${userEn}! I am ${ctx.nameMotka || 'Motka'}—racer, boxer, and always ready for your command!`,
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm cheerful male voice',
        },
        {
          speaker: 'motki',
          text: replyText(
            lang,
            `और मैं ${ctx.nameMotki || 'मोटकी'} हूँ! ${userHi}, मुझे म्यूज़िक, झूले झूलना, तालाब की फिशिंग और आपकी हर बात मानना सबसे ज़्यादा पसंद है!`,
            `Aur main ${ctx.nameMotki || 'Motki'} hoon! ${userHinglish}, mujhe music, jhule jhoolna, fishing aur aapki har baat maanna bahut pasand hai!`,
            `And I am ${ctx.nameMotki || 'Motki'}! ${userEn}, I love music, Mela rides, pond fishing, and serving you happily!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Sweet lively female voice',
        },
        {
          speaker: 'choco',
          text: replyText(
            lang,
            `मैं हूँ ${ctx.nameChoco || 'चोको'}! ${userHi} की हर बात पर दौड़कर हाज़िर होने वाला नंबर-वन दोस्त!`,
            `Main hoon ${ctx.nameChoco || 'Choco'}! ${userHinglish} ki har baat par daudne wala number-one dost!`,
            `I am ${ctx.nameChoco || 'Choco'}, ${userEn}'s energetic foodie buddy!`,
          ),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Upbeat playful male voice',
        },
        {
          speaker: 'jaggu',
          text: replyText(
            lang,
            `और मैं ${ctx.nameJaggu || 'जग्गू'}! ${userHi}, हर रेस, ड्रैगन राइड, ट्रैक्टर राइड और मज़ाक में आपका पक्का पार्टनर!`,
            `Aur main ${ctx.nameJaggu || 'Jaggu'}! ${userHinglish}, har race, Dragon ride, tractor ride aur mazaak mein aapka pakka partner!`,
            `And I am ${ctx.nameJaggu || 'Jaggu'}—${userEn}'s racing mechanic and chief prankster!`,
          ),
          emotion: 'Playful',
          voiceMood: 'Happy',
          voiceStyle: 'Confident witty male voice',
        },
      ],
      bondDelta: 3,
      source: 'offline',
    };
  }
  if (
    rx('daily routine|go to work|apne kaam|kaam par jao|अपने काम|काम पर जाओ').test(lower) ||
    (rx('everyone|sab|sabhi|सभी').test(lower) && rx('work|kaam|काम').test(lower))
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'group_command', target: 'all', moveMode: 'daily_routine', exceptions }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'चलो, सब अपने-अपने रोज़ के काम पर निकलते हैं!', 'Chalo, sab apne-apne kaam par nikalte hain!', 'Heading to our daily routines now!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Focused cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('divide into teams|make teams|team banao|टीम बनाओ|do teams').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'group_command', target: 'all', moveMode: 'divide_teams', exceptions }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, 'टीम A और टीम B तैयार हैं—चलो मज़ेदार मुकाबला शुरू करें!', 'Team A aur Team B taiyar hain—chalo match shuru karein!', 'Teams divided! Team Motka vs Team Motki—ready!'),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Competitive cheerful tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }
  if (
    rx('call|bulao|bulaye|bulayein|bulawa|saath leke|sath lekar|saath lekar|बुलवाओ|बुलाओ|बुलाए|बुलाएँ|साथ लेकर आओ|को बुला').test(lower) &&
    rx('motka|motki|मोटका|मोटकी').test(lower) &&
    !resolveZoneAlias(lower)
  ) {
    const called: 'motka' | 'motki' | 'both' = rx('motki|मोटकी').test(lower) && !rx('motka|मोटका').test(lower)
      ? 'motki'
      : rx('motka|मोटका').test(lower) && !rx('motki|मोटकी').test(lower)
      ? 'motka'
      : 'both';
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target: called, moveMode: 'call_companion', exceptions }],
      responseTurns: [
        {
          speaker: called === 'motki' ? 'motki' : 'motka',
          text: replyText(
            lang,
            called === 'motki' ? 'आ गई! मैं अभी मोटका के साथ आ रही हूँ!' : 'आ रहा हूँ! अभी साथ चलते हैं!',
            called === 'motki' ? 'Aa gayi! Main abhi saath aa rahi hoon!' : 'Aa raha hoon! Abhi saath chalte hain!',
            'Coming right over to join you!',
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm friendly tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  if (rx('jump|kood|koodo|uchhlo|कूदो|उछलो|छलांग').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: rx('sab|all|everyone|both|दोनों|सब').test(lower) ? 'group_command' : 'move_character', target, moveMode: 'jump', exceptions }],
      responseTurns: [
        {
          speaker: target === 'motki' ? 'motki' : 'motka',
          text: replyText(lang, 'ये लो, उछलकर दिखाता हूँ! हुर्रे!', 'Ye lo! Oonchi chhalang!', 'Wheee! Watch this jump!'),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Joyful bouncy tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('wave|haath hilao|bye bolo|हाथ हिलाओ|बाय बोलो|हाय बोलो').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'wave', exceptions }],
      responseTurns: [
        {
          speaker: target === 'motki' ? 'motki' : 'motka',
          text: replyText(lang, 'हाय दोस्त! हम दोनों की तरफ से प्यारा हेलो!', 'Hi dost! Hum dono ki taraf se pyara hello!', 'Hey there! Waving right back at you!'),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Bright welcoming tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('clap|taali|shabash|well done|ताली|शाबाश').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'wave', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `शाबाश ${userHi}! लो हम सब खुशी से ताली बजा रहे हैं!`, `Shabash ${userHinglish}! Lo hum sab khushi se taali baja rahe hain!`, `Cheers, ${userEn}! Clapping and celebrating with you!`),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Cheerful celebratory tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }
  if (rx('sit|sit down|baith|baitho|baith jao|kursi|sofa|बैठो|बैठ जाओ|बैठ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'sit', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `जी ${userHi}, आराम से बैठ गए हैं!`, `Ji ${userHinglish}, aaram se baith gaye hain!`, `Sitting down comfortably now, ${userEn}!`),
          emotion: 'Calm',
          voiceMood: 'Happy',
          voiceStyle: 'Relaxed cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('stand|stand up|khade ho|khade ho jao|uth|utho|uth jao|jago|खड़े हो|खड़े हो जाओ|उठो|उठ जाओ|उठ|जागो').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'stand', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `लो ${userHi}, हम खड़े हो गए! बताइए अब क्या करें?`, `Lo ${userHinglish}, hum khade ho gaye! Bataiye ab kya karein?`, `Standing up and ready, ${userEn}! What next?`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Energetic ready tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('stop|रुको|रुक जाओ|ruk|ruko|stay|wahin ruko').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'stop', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `ठीक है ${userHi}, हम यहीं रुक गए हैं।`, `Theek hai ${userHinglish}, yahin ruk gaye hain.`, `Okay ${userEn}, stopping right here.`),
          emotion: 'Calm',
          voiceMood: 'Caring',
          voiceStyle: 'Calm obedient tone',
        },
      ],
      bondDelta: 0,
      source: 'offline',
    };
  }
  if (rx('follow|पीछे आओ|साथ चलो|mere peeche|saath aao|chalo mere|peeche aao').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'follow_me', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `ठीक है ${userHi}, मैं आपके पीछे-पीछे आ रहा हूँ!`, `Theek hai ${userHinglish}, main aapke peeche aa raha hoon!`, `On it, ${userEn}! Following right behind you.`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Loyal cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('come here|come to me|इधर आओ|यहाँ आओ|मेरे पास आओ|पास आओ|idhar aao|yahan aao|mere paas|paas aao|aao idhar').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'come_here', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(
            lang,
            target === 'motki' ? `मोटकी अभी आपके पास आ रही है ${userHi}!` : `जी ${userHi}, मैं अभी आपके पास आ रहा हूँ!`,
            target === 'motki' ? `Motki abhi aapke paas aa rahi hai ${userHinglish}!` : `Ji ${userHinglish}, main abhi aapke paas aa raha hoon!`,
            `Coming right over to you, ${userEn}!`,
          ),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm cheerful tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('gather|इकट्ठा|सब घर|return home|वापस घर|ghar wapas').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'group_command', target: 'all', moveMode: 'gather_house', exceptions }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(lang, `चलो ${userHi}, सब घर के पास इकट्ठा हो रहे हैं!`, `Chalo ${userHinglish}, sab ghar ke paas ikattha ho rahe hain!`, `Everyone is heading back home, ${userEn}!`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm friendly tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('run|sprint|daudo|daud|bhago|tez chalo|दौड़ो|तेज़ चलो|भागो').test(lower)) {
    const zRun = resolveZoneAlias(lower);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'run', zone: zRun?.zone, exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `ये लो ${userHi}, तेज़ दौड़ शुरू!`, `Ye lo ${userHinglish}, tez daud shuru!`, `Sprinting ahead right now, ${userEn}!`),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Energetic breathless tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (
    rx('walk|walk slowly|chalo|aage chalo|dheere chalo|tahal|chalte|चलो|आगे चलो|टहलो|धीरे चलो').test(lower) &&
    !resolveZoneAlias(lower)
  ) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'move_character', target, moveMode: 'walk', exceptions }],
      responseTurns: [
        {
          speaker: leadSpeaker,
          text: replyText(lang, `जी ${userHi}, चलो टहलते हुए आगे चलते हैं!`, `Ji ${userHinglish}, chalo tehalte hue aage chalte hain!`, `Walking ahead happily, ${userEn}!`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Relaxed warm tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 15. Nearest Query ("nearest restaurant", "sabse paas petrol")
  if (rx('nearest|closest|nearby|नज़दीकी|पास का|sabse paas|koi achha restaurant|कोई अच्छा रेस्टोरेंट').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'find_nearest', nearestQuery: transcript, target }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'मैं सबसे बढ़िया नज़दीकी जगह ढूँढकर वहाँ ले जा रही हूँ!', 'Sabse badhiya nazdeeki jagah dhoondh kar le ja rahi hoon!', 'Finding the nearest top spot and taking us there!'),
          emotion: 'Curious',
          voiceMood: 'Happy',
          voiceStyle: 'Helpful bright tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 16. Contextual Reference ("there / wahan" without naming a zone)
  if (
    rx('there|wahan|vahan|wahin|udhar|वहाँ|वहीँ|वहीं|उधर').test(lower) &&
    rx('go|send|take|walk|chalo|chalne|jao|jaane|bhejo|ले जाओ|चलो|चलने|जाओ|भेजो').test(lower) &&
    ctx.contextMemory?.lastDestination
  ) {
    const z = ctx.contextMemory.lastDestination;
    const loc = WORLD_LOCATIONS.find((w) => w.id === z);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'navigate_zone', zone: z, activity: loc?.defaultActivity || 'walk_together', target }],
      responseTurns: [
        {
          speaker: target === 'motki' ? 'motki' : 'motka',
          text: replyText(lang, `ठीक है, वहीं ${loc?.labelHi || z} चलते हैं!`, `Theek hai, wahin ${loc?.labelEn || z} chalte hain!`, `Sure, heading back over to ${loc?.labelEn || z}!`),
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Upbeat friendly tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 17. Navigation & Activities
  const zNav = resolveZoneAlias(lower);
  if (zNav) {
    const loc = WORLD_LOCATIONS.find((w) => w.id === zNav.zone);
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'navigate_zone', zone: zNav.zone, activity: zNav.activity, target }],
      responseTurns: [
        {
          speaker: target === 'motki' ? 'motki' : 'motka',
          text: replyText(
            lang,
            `ठीक है! चलो ${loc?.labelHi || 'वहाँ'} चलते हैं।`,
            `Theek hai! Chalo ${loc?.labelEn || 'wahan'} chalte hain.`,
            `Sure! Heading to ${loc?.labelEn || zNav.zone}.`,
          ),
          emotion: 'Excited',
          voiceMood: 'Happy',
          voiceStyle: 'Upbeat happy tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  if (rx('dance|नाचो|डांस').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_activity', activity: 'dance', target }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'चलो! अभी मस्त डांस करते हैं!', 'Chalo abhi mast dance karte hain!', 'Yay! Let us dance right here!'),
          emotion: 'Excited',
          voiceMood: 'Laughing',
          voiceStyle: 'Joyful giggling tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }
  if (rx('sing|गाना|गाओ').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'start_activity', activity: 'sing', target }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(lang, 'चलो आज प्यारा गाना गाते हैं!', 'Chalo aaj pyaara gaana gaate hain!', 'Let us sing a sweet song together!'),
          emotion: 'Happy',
          voiceMood: 'Romantic',
          voiceStyle: 'Sweet melodic tone',
        },
      ],
      bondDelta: 2,
      source: 'offline',
    };
  }

  // 18. Language Switch Settings
  if (rx('hindi mein|हिंदी में|hindi me').test(lower)) {
    return {
      detectedLanguage: 'hindi',
      actions: [{ actionType: 'update_setting', settingKey: 'languagePref', settingValue: 'hindi' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: 'ठीक है, अब हम हिंदी में ही बात करेंगे!',
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm friendly Indian male voice',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('english|अंग्रेजी').test(lower) && rx('talk|speak|बात|switch').test(lower)) {
    return {
      detectedLanguage: 'english',
      actions: [{ actionType: 'update_setting', settingKey: 'languagePref', settingValue: 'english' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: 'Sure! Let us talk in English now.',
          emotion: 'Happy',
          voiceMood: 'Happy',
          voiceStyle: 'Warm cheerful English tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 19. Storytelling, Jokes & Suggestions
  if (rx('story|kahani|कहानी').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'chat_only' }],
      responseTurns: [
        {
          speaker: 'motki',
          text: replyText(
            lang,
            'एक दिन मैं और मोटका समंदर किनारे गए, जहाँ जादुई रोशनी में एक प्यारा कुत्ता हमारा दोस्त बन गया!',
            'Ek din main aur Motka beach par gaye, jahan sunset mein ek pyaara puppy hamara dost ban gaya!',
            'Once upon a sunset at Daisy Beach, Motka and I met a friendly golden puppy who showed us the hidden waterfall!',
          ),
          emotion: 'Happy',
          voiceMood: 'Romantic',
          voiceStyle: 'Warm storytelling voice',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }
  if (rx('joke|funny|chutkula|हँसाओ|मज़ाक').test(lower)) {
    return {
      detectedLanguage: lang,
      actions: [{ actionType: 'chat_only' }],
      responseTurns: [
        {
          speaker: 'motka',
          text: replyText(
            lang,
            'अरे मोटकी, मैंने आज अपनी कार को बोला—मेगा सिटी घूमने चल! कार बोली—पहले चाय पिलाओ!',
            'Arre Motki, maine aaj apni car ko bola—Mega City ghoomne chal! Car boli—pehle chai pilao!',
            'Haha! I asked my sports car to race around Mega City, and it asked for a cup of masala chai first!',
          ),
          emotion: 'Playful',
          voiceMood: 'Laughing',
          voiceStyle: 'Playful laughing tone',
        },
      ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 20. Natural Greeting & Boss / User Recognition
  if (
    rx('hello|hi|hey|namaste|boss|बॉस|नमस्ते|हाय|हेलो|kaise ho|kya haal|how are you|kya kar rahe|what are you doing|baat karo|ghoomne|सैर').test(lower)
  ) {
    const isSingleChar = target === 'motka' || target === 'motki' || target === 'choco' || target === 'jaggu';
    return {
      detectedLanguage: lang,
      actions: [
        ...(isSingleChar
          ? [{ actionType: 'switch_character' as const, target }]
          : []),
        { actionType: 'move_character', target, moveMode: 'wave', exceptions },
      ],
      responseTurns: isSingleChar
        ? [
            {
              speaker: leadSpeaker,
              text: replyText(
                lang,
                `नमस्ते ${userHi}! ${target === 'choco' ? 'चोको' : target === 'jaggu' ? 'जग्गू' : target === 'motki' ? 'मोटकी' : 'मोटका'} आपकी हर बात मानने के लिए तैयार है!`,
                `Namaste ${userHinglish}! ${target === 'choco' ? 'Choco' : target === 'jaggu' ? 'Jaggu' : target === 'motki' ? 'Motki' : 'Motka'} aapki har baat maanne ke liye taiyar hai!`,
                `Hello ${userEn}! ${target.toUpperCase()} here and ready for whatever you say!`,
              ),
              emotion: 'Happy',
              voiceMood: 'Happy',
              voiceStyle: 'Warm loyal tone',
            },
          ]
        : [
            {
              speaker: 'motka',
              text: replyText(
                lang,
                `नमस्ते ${userHi}! मोटका, मोटकी, चोको और जग्गू सब तैयार हैं—बताइए आज क्या करें?`,
                `Namaste ${userHinglish}! Motka, Motki, Choco aur Jaggu sab taiyar hain—bataiye aaj kya karein?`,
                `Hello ${userEn}! Motka, Motki, Choco, and Jaggu are all right here—what should we do today?`,
              ),
              emotion: 'Happy',
              voiceMood: 'Happy',
              voiceStyle: 'Warm cheerful Indian male voice',
            },
            {
              speaker: 'motki',
              text: replyText(
                lang,
                `हाँ ${userHi}! ट्रैक्टर चलवाएँ, बॉक्सिंग करें, रेस लगाएँ, बैठें, उठें या लव स्टोरी सुनाएँ—जो बोलेंगे वही करेंगे!`,
                `Haan ${userHinglish}! Tractor chalayein, boxing karein, race lagayein, baithein, uthein ya love story sunayein—jo bolenge wahi karenge!`,
                `Yes ${userEn}! We can drive the tractor, box, race, fish, sit, stand, or stroll anywhere—just say the word!`,
              ),
              emotion: 'Playful',
              voiceMood: 'Happy',
              voiceStyle: 'Sweet cheerful Indian female voice',
            },
          ],
      bondDelta: 1,
      source: 'offline',
    };
  }

  // 21. Warm Smart Conversational Reply (understands casual chat seamlessly)
  const wordCount = transcript.split(/\s+/).filter(Boolean).length;
  const isQuestion = /\?|kya|kaise|kyun|kahan|kab|kaun|what|why|how|where|who|बोलो|बताओ/i.test(lower);
  return {
    detectedLanguage: lang,
    actions: [{ actionType: 'chat_only' }],
    clarificationNeeded: false,
    responseTurns: [
      {
        speaker: leadSpeaker,
        text: isQuestion
          ? replyText(
              lang,
              `बिल्कुल ${userHi}! मैं सब समझ रहा हूँ—अगर आप चाहें तो हम अभी हवाई जहाज़ में ऊपर जाकर असली पृथ्वी देख सकते हैं, या रॉकेट से गैलेक्सी घूम सकते हैं!`,
              `Bilkul ${userHinglish}! Main aapki baat samajh raha hoon—chahein toh abhi Airplane upar le jaakar Real Earth dekhein ya Rocket se HD Galaxy ghoomein!`,
              `Got it ${userEn}! I understand—whenever you are ready, we can fly high in the Airplane to see Real Earth or launch the Space Rocket!`,
            )
          : wordCount >= 3
          ? replyText(
              lang,
              `वाह ${userHi}, आपने बिल्कुल सही कहा! मोटका, मोटकी, चोको और जग्गू आपकी हर बात बड़े ध्यान से सुन रहे हैं।`,
              `Wah ${userHinglish}, aapne bilkul sahi kaha! Motka, Motki, Choco aur Jaggu aapki baat sun rahe hain—aage kya karein Boss?`,
              `That sounds awesome ${userEn}! Motka, Motki, Choco, and Jaggu are right here with you—what adventure should we try next?`,
            )
          : replyText(
              lang,
              `जी ${userHi}! मैं आपकी बात सुन रहा हूँ—बोलिए प्लेन उड़ाएँ, रॉकेट में स्पेस चलें, ट्रैक्टर चलाएँ या मज़े करें?`,
              `Ji ${userHinglish}! Sun raha hoon—boliye airplane udayein, rocket se galaxy chalein, tractor laayein ya baatein karein?`,
              `I am listening, ${userEn}! Should we fly the airplane, launch the space rocket, drive, or just hang out together?`,
            ),
        emotion: 'Happy',
        voiceMood: 'Happy',
        voiceStyle: 'Warm friendly conversational tone',
      },
    ],
    bondDelta: 1,
    source: 'offline',
  };
}

/**
 * Offline Voice Command Parser:
 * Executes core game, character, group, navigation, vehicle, home, city events,
 * plan controls, and multi-step commands offline or when Gemini API is unreachable.
 */
export function parseOfflineVoiceCommand(
  rawTranscript: string,
  ctx: OfflineContext = {},
): VoiceCommanderResponse {
  const transcript = rawTranscript.trim();
  const lang = detectSpokenLanguage(transcript);
  return parseSingleClause(transcript, ctx, lang, true);
}
