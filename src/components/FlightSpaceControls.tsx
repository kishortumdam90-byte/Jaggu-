import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Globe,
  LogOut,
  Plane,
  Rocket,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { FlightControlState, FlightTargetId, FlightTelemetry } from '../types/world';

interface FlightSpaceControlsProps {
  mode: 'airplane' | 'rocket';
  telemetry?: FlightTelemetry;
  onControlInput: (patch: Partial<FlightControlState>) => void;
  onSelectTarget: (target: FlightTargetId) => void;
  onToggleAutopilot: () => void;
  onSwitchVehicle: (targetMode: 'airplane' | 'rocket') => void;
  onExitFlight: () => void;
}

const AIRPLANE_DESTINATIONS: Array<{ id: FlightTargetId; label: string; hint: string }> = [
  { id: 'city', label: 'City', hint: 'Skyline' },
  { id: 'beach', label: 'Beach', hint: 'Coast' },
  { id: 'mela', label: 'Mela', hint: 'Park' },
  { id: 'stratosphere', label: 'Real Earth Sky', hint: 'Curved Earth' },
];

const ROCKET_DESTINATIONS: Array<{ id: FlightTargetId; label: string; hint: string }> = [
  { id: 'earth', label: 'Earth', hint: 'HD Blue Planet' },
  { id: 'moon', label: 'Moon', hint: 'Craters' },
  { id: 'mars', label: 'Mars', hint: 'Red Planet' },
  { id: 'saturn', label: 'Saturn', hint: 'Rings' },
  { id: 'jupiter', label: 'Jupiter', hint: 'Storms' },
  { id: 'galaxy', label: 'HD Galaxy', hint: 'Milky Way' },
];

const TARGET_LABEL: Record<FlightTargetId, string> = {
  city: 'City Tour',
  beach: 'Ocean Coast',
  mela: 'Mela Sky',
  stratosphere: 'Real Earth Horizon',
  earth: 'Planet Earth',
  moon: 'Lunar Orbit',
  mars: 'Mars Sector',
  saturn: 'Saturn Rings',
  jupiter: 'Jupiter Orbit',
  galaxy: 'Milky Way Core',
};

function formatAlt(meters: number): string {
  if (meters >= 10_000) return `${(meters / 1000).toFixed(0)} km`;
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.max(0, Math.round(meters))} m`;
}

export const FlightSpaceControls: React.FC<FlightSpaceControlsProps> = ({
  mode,
  telemetry,
  onControlInput,
  onSelectTarget,
  onToggleAutopilot,
  onSwitchVehicle,
  onExitFlight,
}) => {
  const [activeSteer, setActiveSteer] = useState<-1 | 0 | 1>(0);
  const [activePitch, setActivePitch] = useState<-1 | 0 | 1>(0);
  const [turboHeld, setTurboHeld] = useState(false);

  const steerRef = useRef<-1 | 0 | 1>(0);
  const pitchRef = useRef<-1 | 0 | 1>(0);

  const applySteer = useCallback(
    (val: -1 | 0 | 1) => {
      steerRef.current = val;
      setActiveSteer(val);
      onControlInput(val !== 0 ? { manualMode: true, steer: val } : { steer: 0 });
    },
    [onControlInput],
  );

  const applyPitch = useCallback(
    (val: -1 | 0 | 1) => {
      pitchRef.current = val;
      setActivePitch(val);
      onControlInput(val !== 0 ? { manualMode: true, pitch: val } : { pitch: 0 });
    },
    [onControlInput],
  );

  const toggleTurbo = useCallback(() => {
    setTurboHeld((prev) => {
      const next = !prev;
      onControlInput({ boost: next });
      return next;
    });
  }, [onControlInput]);

  // Clear stuck holds if window loses focus
  useEffect(() => {
    const clearInputs = () => {
      if (steerRef.current !== 0 || pitchRef.current !== 0) {
        steerRef.current = 0;
        pitchRef.current = 0;
        setActiveSteer(0);
        setActivePitch(0);
        onControlInput({ steer: 0, pitch: 0 });
      }
    };
    window.addEventListener('blur', clearInputs);
    return () => {
      window.removeEventListener('blur', clearInputs);
      clearInputs();
    };
  }, [onControlInput]);

  // Keyboard flight support (Arrow keys / A-D steer, W-S climb/dive, Shift boost)
  useEffect(() => {
    const pressed = new Set<string>();
    const syncKeys = () => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const steer: -1 | 0 | 1 =
        pressed.has('ArrowLeft') || pressed.has('KeyA')
          ? -1
          : pressed.has('ArrowRight') || pressed.has('KeyD')
          ? 1
          : 0;
      const pitch: -1 | 0 | 1 =
        pressed.has('ArrowUp') || pressed.has('KeyW')
          ? 1
          : pressed.has('ArrowDown') || pressed.has('KeyS')
          ? -1
          : 0;
      const boost = pressed.has('ShiftLeft') || pressed.has('ShiftRight');

      if (steer !== steerRef.current) applySteer(steer);
      if (pitch !== pitchRef.current) applyPitch(pitch);
      if (boost) {
        setTurboHeld(true);
        onControlInput({ boost: true });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        pressed.add(e.code);
        syncKeys();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (!pressed.has(e.code)) return;
      pressed.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        setTurboHeld(false);
        onControlInput({ boost: false });
      }
      syncKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [applyPitch, applySteer, onControlInput]);

  const isRocket = mode === 'rocket';
  const destinations = isRocket ? ROCKET_DESTINATIONS : AIRPLANE_DESTINATIONS;
  const activeTarget: FlightTargetId = telemetry?.targetBody || (isRocket ? 'earth' : 'city');
  const isManual = telemetry?.manualMode ?? false;
  const isBoost = telemetry?.boost ?? turboHeld;
  const altM = telemetry?.altitudeM ?? (isRocket ? 408_000 : 2800);
  const spdKmh = telemetry?.speedKmh ?? (isRocket ? 27_500 : 520);
  const hdgDeg = telemetry?.headingDeg ?? 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-25 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Flight Telemetry & Mode Header */}
      <div className="mt-14 flex flex-wrap items-center justify-center gap-2 [@media(max-height:520px)]:mt-10">
        <div
          className={`pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs text-slate-100 shadow-lg ${
            isRocket
              ? 'border-indigo-400/40 bg-[#080d22]/92'
              : 'border-sky-400/40 bg-[#0a162b]/92'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold tracking-wide">
            {isRocket ? (
              <Rocket className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Plane className="h-3.5 w-3.5 text-sky-300" />
            )}
            <span className="uppercase">{isRocket ? 'Space Rocket' : 'Sky Airplane'}</span>
          </div>

          <span className="text-slate-500" aria-hidden="true">·</span>

          <span className="font-semibold text-sky-200">{TARGET_LABEL[activeTarget]}</span>

          <span className="text-slate-500" aria-hidden="true">|</span>

          <div
            className="flex items-center gap-2.5 font-mono text-[11px] text-slate-200"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <span>
              <span className="text-slate-400">ALT </span>
              {formatAlt(altM)}
            </span>
            <span>
              <span className="text-slate-400">SPD </span>
              {spdKmh.toLocaleString()} km/h
            </span>
            <span className="hidden sm:inline">
              <span className="text-slate-400">HDG </span>
              {String(hdgDeg).padStart(3, '0')}°
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleAutopilot}
            className={`ml-1 flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
              isManual
                ? 'border-amber-400/60 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
            }`}
          >
            <Compass className="h-3 w-3" />
            <span>{isManual ? 'Manual Pilot' : 'Auto Pilot'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchVehicle(isRocket ? 'airplane' : 'rocket')}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/20 px-2 py-1 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/35"
          >
            {isRocket ? <Plane className="h-3 w-3" /> : <Rocket className="h-3 w-3" />}
            <span>{isRocket ? 'Fly Plane' : 'Launch Rocket'}</span>
          </button>

          <button
            type="button"
            onClick={onExitFlight}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/35"
          >
            <LogOut className="h-3 w-3" />
            <span>Land</span>
          </button>
        </div>
      </div>

      {/* Bottom Left & Right Cockpit Control Decks (above main bottom dock) */}
      <div className="mb-16 flex items-end justify-between gap-2 [@media(max-height:520px)]:mb-12">
        {/* Left: Flight Stick & Turbo Controls */}
        <div
          className={`pointer-events-auto flex touch-none select-none items-center gap-2 rounded-2xl border p-2 shadow-xl ${
            isRocket
              ? 'border-indigo-400/35 bg-[#080d22]/92'
              : 'border-sky-400/35 bg-[#0a162b]/92'
          }`}
        >
          {/* Steer & Pitch Pad */}
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Climb Up"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                applyPitch(1);
              }}
              onPointerUp={() => applyPitch(0)}
              onPointerCancel={() => applyPitch(0)}
              className={`flex h-9 w-9 cursor-pointer flex-col items-center justify-center rounded-xl border text-[10px] font-bold transition-colors sm:h-10 sm:w-10 ${
                activePitch === 1
                  ? 'border-sky-300 bg-sky-500 text-white'
                  : 'border-slate-600/70 bg-slate-800/90 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />

            <button
              type="button"
              aria-label="Turn Left"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                applySteer(-1);
              }}
              onPointerUp={() => applySteer(0)}
              onPointerCancel={() => applySteer(0)}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                activeSteer === -1
                  ? 'border-sky-300 bg-sky-500 text-white'
                  : 'border-slate-600/70 bg-slate-800/90 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Turbo Boost"
              onClick={toggleTurbo}
              className={`flex h-9 w-9 cursor-pointer flex-col items-center justify-center rounded-xl border text-[9px] font-extrabold transition-colors sm:h-10 sm:w-10 ${
                isBoost
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/30'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>TURBO</span>
            </button>

            <button
              type="button"
              aria-label="Turn Right"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                applySteer(1);
              }}
              onPointerUp={() => applySteer(0)}
              onPointerCancel={() => applySteer(0)}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                activeSteer === 1
                  ? 'border-sky-300 bg-sky-500 text-white'
                  : 'border-slate-600/70 bg-slate-800/90 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
            </button>

            <div />
            <button
              type="button"
              aria-label="Dive Down"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                applyPitch(-1);
              }}
              onPointerUp={() => applyPitch(0)}
              onPointerCancel={() => applyPitch(0)}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                activePitch === -1
                  ? 'border-sky-300 bg-sky-500 text-white'
                  : 'border-slate-600/70 bg-slate-800/90 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <div />
          </div>

          <div className="hidden flex-col gap-0.5 pr-1 text-[10px] text-slate-300 sm:flex">
            <span className="font-bold text-sky-200">PILOT STICK</span>
            <span>↑ Climb · ↓ Dive</span>
            <span>← → Turn · Shift Turbo</span>
          </div>
        </div>

        {/* Right: Quick Planet / Altitude Destination Deck */}
        <div
          className={`pointer-events-auto flex max-w-[235px] flex-col gap-1.5 rounded-2xl border p-2 shadow-xl sm:max-w-[300px] ${
            isRocket
              ? 'border-indigo-400/35 bg-[#080d22]/92'
              : 'border-sky-400/35 bg-[#0a162b]/92'
          }`}
        >
          <div className="flex items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-1">
              {isRocket ? (
                <Sparkles className="h-3 w-3 text-amber-300" />
              ) : (
                <Globe className="h-3 w-3 text-sky-300" />
              )}
              <span>{isRocket ? 'HD Planet Warp' : 'Flight Destination'}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {destinations.map((dest) => {
              const selected = !isManual && activeTarget === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onSelectTarget(dest.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border px-2 py-1 text-left transition-colors ${
                    selected
                      ? isRocket
                        ? 'border-indigo-300 bg-indigo-500 text-white'
                        : 'border-sky-300 bg-sky-500 text-white'
                      : 'border-slate-600/60 bg-slate-800/85 text-slate-100 hover:bg-slate-700/90'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-tight">{dest.label}</span>
                  <span
                    className={`text-[9px] leading-tight ${
                      selected ? 'text-white/90' : 'text-slate-400'
                    }`}
                  >
                    {dest.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
