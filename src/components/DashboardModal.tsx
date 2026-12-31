import React from 'react';
import {
  Activity,
  BookHeart,
  Brain,
  Car,
  Cloud,
  Download,
  Film,
  Home,
  Map as MapIcon,
  MessageCircle,
  Mic,
  Monitor,
  Palette,
  Play,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trees,
  Trophy,
  Umbrella,
  UserCheck,
  Users,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';

export type DashboardAction =
  | 'play_world'
  | 'city_map'
  | 'motka_home'
  | 'vehicles'
  | 'shopping_mall'
  | 'restaurants'
  | 'beach'
  | 'forest'
  | 'ai_life'
  | 'movie_mode'
  | 'character_customization'
  | 'download_center'
  | 'graphics_settings'
  | 'sound_settings'
  | 'activities'
  | 'memories'
  | 'ai_personality'
  | 'customize_game'
  | 'talk_both'
  | 'multiplayer'
  | 'home_designer'
  | 'ai_studio'
  | 'missions'
  | 'voice_studio'
  | 'player_id';

interface DashboardModalProps {
  open: boolean;
  onClose: () => void;
  onAction: (action: DashboardAction) => void;
  bondScore: number;
  totalMinutes: number;
  memoriesCount: number;
}

const MAIN_MENU_ITEMS: Array<{
  id: DashboardAction;
  titleEn: string;
  titleHi: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}> = [
  { id: 'play_world', titleEn: 'PLAY WORLD', titleHi: 'दुनिया खेलें / ड्राइव करें', icon: Play, accent: true },
  { id: 'voice_studio', titleEn: 'VOICE UNIVERSE 5.0', titleHi: 'आवाज़ से पूरी दुनिया चलाएं', icon: Mic },
  { id: 'multiplayer', titleEn: 'MULTIPLAYER & CLOUD', titleHi: 'लाइव रूम, दोस्त, चैट व क्लाउड', icon: Users },
  { id: 'player_id', titleEn: 'MY 3D AVATAR & ID', titleHi: 'पर्सनल ID, 3D अवतार व कपड़े', icon: UserCheck },
  { id: 'ai_studio', titleEn: 'AI BRAIN 4.0', titleHi: 'सपने, AI दिमाग व 24 नागरिक', icon: Brain },
  { id: 'missions', titleEn: 'MISSIONS & BADGES', titleHi: 'क्रिकेट, फोटो और रिवॉर्ड चैलेंज', icon: Trophy },
  { id: 'home_designer', titleEn: 'VILLA DESIGNER', titleHi: 'सोफ़ा, लाइट व इंटीरियर बदलें', icon: Palette },
  { id: 'city_map', titleEn: 'CITY MAP', titleHi: 'मेगा सिटी नक्शा', icon: MapIcon },
  { id: 'motka_home', titleEn: 'MOTKA HOME', titleHi: 'मोटका-मोटकी लक्ज़री घर', icon: Home },
  { id: 'vehicles', titleEn: 'VEHICLES', titleHi: 'कार, बाइक व वाहन गैराज', icon: Car },
  { id: 'shopping_mall', titleEn: 'SHOPPING MALL', titleHi: 'ग्रैंड शॉपिंग मॉल', icon: ShoppingBag },
  { id: 'restaurants', titleEn: 'RESTAURANTS', titleHi: 'रेस्टोरेंट व कैफ़े', icon: Utensils },
  { id: 'beach', titleEn: 'BEACH', titleHi: 'गोल्डन बीच व आइलैंड', icon: Umbrella },
  { id: 'forest', titleEn: 'FOREST', titleHi: 'घना जंगल व झील', icon: Trees },
  { id: 'ai_life', titleEn: 'AI LIFE', titleHi: 'ऑटोमैटिक AI लाइफ', icon: Sparkles },
  { id: 'movie_mode', titleEn: 'MOVIE MODE', titleHi: 'सिनेमैटिक मूवी मोड', icon: Film },
  { id: 'character_customization', titleEn: 'CHARACTER STUDIO', titleHi: 'किरदार, लुक व हिंदी आवाज़', icon: UserCheck },
  { id: 'download_center', titleEn: 'DOWNLOAD CENTER', titleHi: '10 HD पैक व स्टोरेज मैनेजर', icon: Download },
  { id: 'graphics_settings', titleEn: 'GRAPHICS SETTINGS', titleHi: 'HD / Ultra ग्राफिक्स व लाइटिंग', icon: Monitor },
  { id: 'sound_settings', titleEn: 'SOUND SETTINGS', titleHi: 'आवाज़, म्यूज़िक व साउंड', icon: Volume2 },
];

export const DashboardModal: React.FC<DashboardModalProps> = ({
  open,
  onClose,
  onAction,
  bondScore,
  totalMinutes,
  memoriesCount,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#231812]/55 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e3ceb8] bg-[#fff8f0] p-5 text-[#34241b] shadow-2xl sm:p-6 [@media(max-height:520px)]:p-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[#ead7c3] pb-3.5 [@media(max-height:520px)]:mb-2.5 [@media(max-height:520px)]:pb-2">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#3d291e] sm:text-2xl [@media(max-height:520px)]:text-base">
              Motka &amp; Motki · Voice Universe 5.0
            </h2>
            <p className="mt-0.5 text-xs text-[#7c5d49]">
              Bond <span className="font-mono-num font-semibold">{bondScore}</span>/100
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono-num font-semibold">{memoriesCount}</span> memories
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono-num font-semibold">{totalMinutes}</span>m together
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e3ceb8] bg-white text-[#5a3d2d] transition-colors hover:bg-[#f6e8da]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 [@media(max-height:520px)]:grid-cols-4 [@media(max-height:520px)]:gap-1.5">
          {MAIN_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onAction(item.id)}
                className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:p-3 ${
                  item.accent
                    ? 'border-[#b95a45] bg-[#c8624d] text-white hover:bg-[#b55440]'
                    : 'border-[#e8d5c0] bg-white text-[#3c291f] hover:border-[#cfa888] hover:bg-[#fdf1e6]'
                }`}
              >
                <Icon className={`h-4 w-4 ${item.accent ? 'text-white' : 'text-[#c4604a]'}`} />
                <span className="text-xs font-bold leading-tight sm:text-[13px]">{item.titleEn}</span>
                <span
                  className={`text-[11px] leading-tight ${
                    item.accent ? 'text-white/85' : 'text-[#866651]'
                  }`}
                >
                  {item.titleHi}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ead7c3] pt-3 text-xs text-[#6e503d]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAction('talk_both')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#c4604a]" />
              Talk / Voice
            </button>
            <button
              type="button"
              onClick={() => onAction('activities')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <Activity className="h-3.5 w-3.5 text-[#c4604a]" />
              Activities
            </button>
            <button
              type="button"
              onClick={() => onAction('memories')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <BookHeart className="h-3.5 w-3.5 text-[#c4604a]" />
              Memories
            </button>
            <button
              type="button"
              onClick={() => onAction('ai_personality')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <Brain className="h-3.5 w-3.5 text-[#c4604a]" />
              AI Brain
            </button>
            <button
              type="button"
              onClick={() => onAction('customize_game')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#c4604a]" />
              UI Size &amp; Public
            </button>
            <button
              type="button"
              onClick={() => onAction('multiplayer')}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#fdf1e6]"
            >
              <Cloud className="h-3.5 w-3.5 text-[#c4604a]" />
              Cloud &amp; Co-op
            </button>
          </div>
          <span className="hidden text-[11px] text-[#866651] sm:inline">Esc to return</span>
        </div>
      </div>
    </div>
  );
};
