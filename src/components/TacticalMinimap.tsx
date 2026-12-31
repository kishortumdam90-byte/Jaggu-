import React, { useRef, useState } from 'react';
import {
  Car,
  Check,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react';
import { DEFAULT_CUSTOM_CONTROLS } from '../data/catalog';
import type { CustomButtonId, CustomControlSlot, HudTelemetry } from '../types/world';

interface TacticalMinimapProps {
  telemetry: HudTelemetry;
  zoneLabel: string;
  hudScale: number;
  onOpenWorldMap: () => void;
}

const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

function getCompassLabel(yawRad: number): string {
  const deg = (((yawRad * 180) / Math.PI) % 360 + 360) % 360;
  const idx = Math.round(deg / 45) % 8;
  return `${COMPASS_DIRS[idx]} ${Math.round(deg)}°`;
}

function toRadar(wx: number, wz: number, px: number, pz: number, span = 42): { x: number; y: number } {
  const half = 56;
  const dx = ((wx - px) / span) * half;
  const dy = ((wz - pz) / span) * half;
  return {
    x: Math.max(4, Math.min(108, half + dx)),
    y: Math.max(4, Math.min(108, half + dy)),
  };
}

export const TacticalMinimap: React.FC<TacticalMinimapProps> = ({
  telemetry,
  zoneLabel,
  hudScale,
  onOpenWorldMap,
}) => {
  const px = telemetry.playerX;
  const pz = telemetry.playerZ;
  const span = telemetry.isDriving ? 54 : 38;
  const half = 56;

  const nsRoadX = half + ((7.0 - px) / span) * half;
  const ewRoadY = half + ((-20.5 - pz) / span) * half;
  const railY = half + ((28.0 - pz) / span) * half;
  const lagoon = {
    x: half + ((21.5 - px) / span) * half,
    y: half + ((-3.2 - pz) / span) * half,
    r: (13.2 / span) * half,
  };
  const villa = toRadar(-18, -14, px, pz, span);
  const downtown = toRadar(19, -27, px, pz, span);
  const mall = toRadar(16.8, 11.4, px, pz, span);
  const carPt = toRadar(telemetry.carX, telemetry.carZ, px, pz, span);
  const motkiPt = toRadar(telemetry.motkiX, telemetry.motkiZ, px, pz, span);
  const chocoPt = toRadar(telemetry.chocoX ?? px - 1.5, telemetry.chocoZ ?? pz + 1, px, pz, span);
  const jagguPt = toRadar(telemetry.jagguX ?? px + 1.5, telemetry.jagguZ ?? pz + 1, px, pz, span);
  const heliPt = toRadar(telemetry.heliX, telemetry.heliZ, px, pz, span);
  const yawDeg = (telemetry.yawRad * 180) / Math.PI;

  return (
    <div
      className="pointer-events-auto flex flex-col gap-1.5 select-none"
      style={{ transform: `scale(${hudScale})`, transformOrigin: 'top left' }}
    >
      <div className="flex items-center gap-2 rounded-xl border border-[#4f3d32]/85 bg-[#181412]/90 px-2.5 py-1 text-[11px] font-semibold text-[#f8ede0] shadow-md [@media(max-height:520px)]:gap-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[10px]">
        <Compass className="h-3.5 w-3.5 text-[#f59e0b] [@media(max-height:520px)]:h-3 [@media(max-height:520px)]:w-3" />
        <span className="font-mono-num text-[#fde68a]">{getCompassLabel(telemetry.yawRad)}</span>
        <span className="text-[#8a7566]" aria-hidden="true">·</span>
        <span className="max-w-[120px] truncate text-[#e7d8c9] [@media(max-height:520px)]:max-w-[90px]">{zoneLabel}</span>
      </div>

      <button
        type="button"
        onClick={onOpenWorldMap}
        title="Open Full World Map"
        aria-label="Open Full World Map"
        className="group relative h-[112px] w-[112px] cursor-pointer overflow-hidden rounded-2xl border-2 border-[#e5c294]/80 bg-[#1c261d]/92 shadow-xl transition-transform hover:scale-[1.03] [@media(max-height:520px)]:h-[72px] [@media(max-height:520px)]:w-[72px] [@media(max-height:520px)]:rounded-xl"
      >
        <svg viewBox="0 0 112 112" className="h-full w-full">
          <circle cx="56" cy="56" r="24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
          <circle cx="56" cy="56" r="46" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />

          <circle cx={lagoon.x} cy={lagoon.y} r={lagoon.r} fill="rgba(56, 189, 248, 0.45)" />

          <line x1={nsRoadX} y1="0" x2={nsRoadX} y2="112" stroke="#525866" strokeWidth="4.2" />
          <line x1="0" y1={ewRoadY} x2="112" y2={ewRoadY} stroke="#525866" strokeWidth="4.2" />
          <line x1="0" y1={railY} x2="112" y2={railY} stroke="#8c7a6b" strokeWidth="2" strokeDasharray="3 2" />

          <rect x={villa.x - 4} y={villa.y - 4} width="8" height="8" rx="1.5" fill="#e9b872" opacity="0.85" />
          <rect x={downtown.x - 5} y={downtown.y - 5} width="10" height="10" rx="1.5" fill="#60a5fa" opacity="0.8" />
          <rect x={mall.x - 4} y={mall.y - 4} width="8" height="8" rx="1.5" fill="#f472b6" opacity="0.8" />

          {telemetry.crates.map((cr, idx) => {
            const p = toRadar(cr.x, cr.z, px, pz, span);
            return (
              <polygon
                key={`cr-${idx}`}
                points={`${p.x},${p.y - 3.6} ${p.x + 3.6},${p.y} ${p.x},${p.y + 3.6} ${p.x - 3.6},${p.y}`}
                fill="#ef4444"
                stroke="#fde68a"
                strokeWidth="0.7"
              />
            );
          })}

          {telemetry.orbs.map((o, idx) => {
            const p = toRadar(o.x, o.z, px, pz, span);
            return <circle key={`orb-${idx}`} cx={p.x} cy={p.y} r="1.8" fill="#38bdf8" opacity="0.92" />;
          })}

          {telemetry.citizens.slice(0, 24).map((c, idx) => {
            const p = toRadar(c.x, c.z, px, pz, span);
            return <circle key={`c-${idx}`} cx={p.x} cy={p.y} r="1.3" fill="#cbd5e1" opacity="0.68" />;
          })}

          {telemetry.vehicles.map((v, idx) => {
            const p = toRadar(v.x, v.z, px, pz, span);
            return <rect key={`v-${idx}`} x={p.x - 1.7} y={p.y - 1.7} width="3.4" height="3.4" fill="#fb923c" />;
          })}

          {!telemetry.isDriving && (
            <rect x={carPt.x - 2.6} y={carPt.y - 2.6} width="5.2" height="5.2" rx="1" fill="#facc15" stroke="#1e293b" strokeWidth="0.7" />
          )}

          {!telemetry.isDriving && (
            <>
              <circle cx={motkiPt.x} cy={motkiPt.y} r="3.2" fill="#f472b6" stroke="#ffffff" strokeWidth="0.8" />
              <circle cx={chocoPt.x} cy={chocoPt.y} r="2.7" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.7" />
              <circle cx={jagguPt.x} cy={jagguPt.y} r="2.7" fill="#22d3ee" stroke="#ffffff" strokeWidth="0.7" />
            </>
          )}

          <g transform={`translate(${heliPt.x}, ${heliPt.y})`}>
            <line x1="-3.2" y1="-3.2" x2="3.2" y2="3.2" stroke="#f8fafc" strokeWidth="1.1" />
            <line x1="3.2" y1="-3.2" x2="-3.2" y2="3.2" stroke="#f8fafc" strokeWidth="1.1" />
            <circle cx="0" cy="0" r="1.6" fill="#f59e0b" />
          </g>

          <g transform={`translate(56, 56) rotate(${yawDeg})`}>
            <polygon points="0,-6 4.2,5 0,2.5 -4.2,5" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.9" />
          </g>
        </svg>

        <span className="absolute right-1.5 bottom-1 rounded bg-[#181412]/80 px-1 text-[9px] font-bold text-[#f4d7b2]">
          GPS
        </span>
      </button>

      {telemetry.exploreActive && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 rounded-xl border border-[#4f3d32]/85 bg-[#181412]/90 px-2.5 py-1 text-[11px] font-semibold text-[#f8ede0] shadow-md [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[10px]">
            {telemetry.isDriving ? (
              <>
                <Gauge className={`h-3.5 w-3.5 ${telemetry.isBoosting ? 'text-[#f97316]' : 'text-[#38bdf8]'}`} />
                <span className={`font-mono-num ${telemetry.isBoosting ? 'text-[#fdba74]' : 'text-[#7dd3fc]'}`}>
                  {telemetry.speedKmh} km/h
                </span>
                <span className="text-[#6b5a4d]" aria-hidden="true">|</span>
                <Flame className="h-3 w-3 text-[#38bdf8]" />
                <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#332a24]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${telemetry.isBoosting ? 'bg-[#f97316]' : 'bg-[#38bdf8]'}`}
                    style={{ width: `${telemetry.nitroPct}%` }}
                  />
                </div>
              </>
            ) : (
              <>
                <Zap className="h-3.5 w-3.5 text-[#34d399]" />
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#332a24]">
                  <div
                    className="h-full rounded-full bg-[#34d399] transition-[width] duration-100"
                    style={{ width: `${telemetry.staminaPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[10px] text-[#a7f3d0]">{telemetry.staminaPct}%</span>
              </>
            )}
          </div>
          {telemetry.scorePts > 0 && (
            <div className="flex items-center gap-1.5 self-start rounded-lg border border-[#614a35]/85 bg-[#181412]/88 px-2 py-0.5 text-[10px] font-bold text-[#fde68a] shadow">
              <Trophy className="h-3 w-3 text-[#f59e0b]" />
              <span className="font-mono-num">{telemetry.scorePts} PTS</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ExploreControlsProps {
  telemetry: HudTelemetry;
  showTouchPad: boolean;
  currentZone?: string;
  customControls?: Record<CustomButtonId, CustomControlSlot>;
  isCustomizing?: boolean;
  onUpdateCustomControls?: (next: Record<CustomButtonId, CustomControlSlot>) => void;
  onDoneCustomizing?: () => void;
  onJoystick: (moveX: number, moveY: number, sprint: boolean) => void;
  onJump: () => void;
  onFlip?: () => void;
  onAction?: () => void;
  onToggleDrive: () => void;
  onHorn: () => void;
  onBoost: (active: boolean) => void;
}

const BUTTON_LABELS: Record<CustomButtonId, string> = {
  joystick: 'Joystick',
  run: 'Run / Sprint',
  jump: 'Jump',
  flip: 'Flip',
  drive: 'Drive Car',
  action: 'Action',
};

export const ExploreActionPad: React.FC<ExploreControlsProps> = ({
  telemetry,
  showTouchPad,
  currentZone,
  customControls,
  isCustomizing = false,
  onUpdateCustomControls,
  onDoneCustomizing,
  onJoystick,
  onJump,
  onFlip,
  onAction,
  onToggleDrive,
  onHorn,
  onBoost,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);
  const [selectedBtn, setSelectedBtn] = useState<CustomButtonId>('joystick');
  const dragStateRef = useRef<{
    id: CustomButtonId;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  const layout: Record<CustomButtonId, CustomControlSlot> = {
    ...DEFAULT_CUSTOM_CONTROLS,
    ...(customControls || {}),
  };

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnob({ x: kx, y: ky });
    const nx = kx / maxR;
    const ny = -ky / maxR;
    onJoystick(nx, ny, sprintLocked || dist > maxR * 0.85);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0, false);
  };

  const startDrag = (id: CustomButtonId, e: React.PointerEvent) => {
    if (!isCustomizing) return;
    e.stopPropagation();
    setSelectedBtn(id);
    const slot = layout[id];
    dragStateRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: slot.xPct,
      origYPct: slot.yPct,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: React.PointerEvent) => {
    if (!isCustomizing || !dragStateRef.current || !onUpdateCustomControls) return;
    const st = dragStateRef.current;
    const vw = Math.max(window.innerWidth, 320);
    const vh = Math.max(window.innerHeight, 320);
    const nextX = Math.max(7, Math.min(93, st.origXPct + ((e.clientX - st.startX) / vw) * 100));
    const nextY = Math.max(14, Math.min(90, st.origYPct + ((e.clientY - st.startY) / vh) * 100));
    onUpdateCustomControls({
      ...layout,
      [st.id]: {
        ...layout[st.id],
        xPct: Math.round(nextX * 10) / 10,
        yPct: Math.round(nextY * 10) / 10,
      },
    });
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  const adjustScale = (delta: number) => {
    if (!onUpdateCustomControls) return;
    const cur = layout[selectedBtn];
    const nextScale = Math.max(0.7, Math.min(1.45, Math.round((cur.scale + delta) * 20) / 20));
    onUpdateCustomControls({
      ...layout,
      [selectedBtn]: { ...cur, scale: nextScale },
    });
  };

  const toggleVisible = () => {
    if (!onUpdateCustomControls) return;
    const cur = layout[selectedBtn];
    onUpdateCustomControls({
      ...layout,
      [selectedBtn]: { ...cur, visible: !cur.visible },
    });
  };

  const slotStyle = (id: CustomButtonId): React.CSSProperties => {
    const slot = layout[id];
    return {
      left: `${slot.xPct}%`,
      top: `${slot.yPct}%`,
      transform: `translate(-50%, -50%) scale(${slot.scale})`,
      opacity: isCustomizing && !slot.visible ? 0.42 : 1,
    };
  };

  const customizeBorder = (id: CustomButtonId) =>
    isCustomizing
      ? selectedBtn === id
        ? 'ring-2 ring-[#f59e0b] ring-offset-2 ring-offset-[#15110e] cursor-grab active:cursor-grabbing'
        : 'ring-1 ring-white/60 cursor-grab active:cursor-grabbing'
      : '';

  const contextActionLabel =
    currentZone === 'boxing_ring'
      ? 'Box'
      : currentZone === 'pond_pier' || currentZone === 'beach'
      ? 'Fish'
      : currentZone === 'race_track'
      ? 'Race'
      : 'Action';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Customize Controls Toolbar (only shown while dragging/resizing buttons) */}
      {isCustomizing && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#e5c294]/70 bg-[#1a1512]/95 px-3 py-2 text-xs text-[#f9efe4] shadow-2xl">
          <span className="font-bold text-[#fbbf24]">
            Drag: {BUTTON_LABELS[selectedBtn]}
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-[#4a3a2f] bg-[#241c17] px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => adjustScale(-0.1)}
              className="cursor-pointer rounded p-1 hover:bg-[#3a2d24]"
              title="Smaller"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num min-w-[36px] text-center text-[11px]">
              {Math.round(layout[selectedBtn].scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => adjustScale(0.1)}
              className="cursor-pointer rounded p-1 hover:bg-[#3a2d24]"
              title="Larger"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={toggleVisible}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#4a3a2f] bg-[#241c17] px-2 py-1 text-[11px] font-semibold hover:bg-[#3a2d24]"
          >
            {layout[selectedBtn].visible ? <Eye className="h-3.5 w-3.5 text-[#34d399]" /> : <EyeOff className="h-3.5 w-3.5 text-[#f87171]" />}
            <span>{layout[selectedBtn].visible ? 'Visible' : 'Hidden'}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateCustomControls?.({ ...DEFAULT_CUSTOM_CONTROLS })}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#4a3a2f] bg-[#241c17] px-2 py-1 text-[11px] font-semibold hover:bg-[#3a2d24]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onDoneCustomizing}
            className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#d97706] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#b45309]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </div>
      )}

      {/* 1. Virtual Analog Stick */}
      {(isCustomizing || (showTouchPad && layout.joystick.visible)) && (
        <div
          ref={padRef}
          style={slotStyle('joystick')}
          onPointerDown={(e) => {
            if (isCustomizing) {
              startDrag('joystick', e);
              return;
            }
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            handleStickMove(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (isCustomizing) {
              moveDrag(e);
              return;
            }
            if (e.buttons > 0 || e.pointerType === 'touch') {
              handleStickMove(e.clientX, e.clientY);
            }
          }}
          onPointerUp={isCustomizing ? endDrag : resetStick}
          onPointerCancel={isCustomizing ? endDrag : resetStick}
          className={`pointer-events-auto fixed flex h-26 w-26 touch-none items-center justify-center rounded-full border-2 border-[#f3d4ac]/70 bg-[#1a1411]/75 shadow-xl [@media(max-height:520px)]:h-20 [@media(max-height:520px)]:w-20 ${customizeBorder('joystick')}`}
        >
          <div
            className="h-10 w-10 rounded-full border border-white/60 bg-[#f59e0b]/90 shadow-md [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
      )}

      {/* 2. Drive / Exit Car */}
      {(isCustomizing || layout.drive.visible) && (
        <button
          type="button"
          style={slotStyle('drive')}
          onPointerDown={(e) => startDrag('drive', e)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onClick={() => !isCustomizing && onToggleDrive()}
          className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold shadow-lg active:scale-95 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:px-3 ${
            telemetry.isDriving
              ? 'border-[#ef4444]/85 bg-[#7f1d1d]/92 text-white'
              : 'border-[#fbbf24]/85 bg-[#1d283a]/92 text-[#fde68a]'
          } ${customizeBorder('drive')}`}
        >
          <Car className="h-4 w-4" />
          <span>{telemetry.isDriving ? 'Exit Car' : 'Drive'}</span>
        </button>
      )}

      {/* 3. Run / Sprint (or Nitro while driving) */}
      {(isCustomizing || (layout.run.visible && (showTouchPad || telemetry.isDriving))) && (
        telemetry.isDriving && !isCustomizing ? (
          <button
            type="button"
            style={slotStyle('run')}
            onPointerDown={() => onBoost(true)}
            onPointerUp={() => onBoost(false)}
            onPointerLeave={() => onBoost(false)}
            onPointerCancel={() => onBoost(false)}
            className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold shadow-lg active:scale-95 ${
              telemetry.isBoosting
                ? 'border-[#fdba74] bg-[#c2410c] text-white'
                : 'border-[#38bdf8]/80 bg-[#0c4a6e]/92 text-[#e0f2fe]'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>Nitro</span>
          </button>
        ) : (
          <button
            type="button"
            style={slotStyle('run')}
            onPointerDown={(e) => startDrag('run', e)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onClick={() => !isCustomizing && setSprintLocked((v) => !v)}
            className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1 rounded-full border px-3.5 text-xs font-bold shadow-lg ${
              sprintLocked
                ? 'border-[#34d399] bg-[#065f46] text-white'
                : 'border-[#6b5a4d] bg-[#1c1816]/90 text-[#e7d8c9]'
            } ${customizeBorder('run')}`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Run</span>
          </button>
        )
      )}

      {/* 4. Jump (or Horn while driving) */}
      {(isCustomizing || layout.jump.visible) && (
        telemetry.isDriving && !isCustomizing ? (
          <button
            type="button"
            style={slotStyle('jump')}
            onClick={onHorn}
            className="pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#f59e0b]/80 bg-[#2b211a]/92 px-3.5 text-xs font-bold text-[#fde68a] shadow-lg active:scale-95"
          >
            <Volume2 className="h-4 w-4" />
            <span>Horn</span>
          </button>
        ) : (
          <button
            type="button"
            style={slotStyle('jump')}
            onPointerDown={(e) => startDrag('jump', e)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onClick={() => !isCustomizing && onJump()}
            className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#7dd3fc]/80 bg-[#182938]/92 px-3.5 text-xs font-bold text-[#e0f2fe] shadow-lg active:scale-95 ${customizeBorder('jump')}`}
          >
            <Navigation className="h-3.5 w-3.5 -rotate-45" />
            <span>Jump</span>
          </button>
        )
      )}

      {/* 5. Flip */}
      {(isCustomizing || (layout.flip.visible && !telemetry.isDriving)) && (
        <button
          type="button"
          style={slotStyle('flip')}
          onPointerDown={(e) => startDrag('flip', e)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onClick={() => !isCustomizing && onFlip?.()}
          className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1 rounded-full border border-[#c084fc]/80 bg-[#2e1a42]/92 px-3 text-xs font-bold text-[#f3e8ff] shadow-lg active:scale-95 ${customizeBorder('flip')}`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Flip</span>
        </button>
      )}

      {/* 6. Contextual Action */}
      {(isCustomizing || (layout.action.visible && !telemetry.isDriving)) && (
        <button
          type="button"
          style={slotStyle('action')}
          onPointerDown={(e) => startDrag('action', e)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onClick={() => !isCustomizing && onAction?.()}
          className={`pointer-events-auto fixed flex h-11 cursor-pointer items-center gap-1 rounded-full border border-[#fb7185]/80 bg-[#3a1822]/92 px-3 text-xs font-bold text-[#ffe4e6] shadow-lg active:scale-95 ${customizeBorder('action')}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{contextActionLabel}</span>
        </button>
      )}
    </div>
  );
};

