import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Heart, Sparkles, X } from 'lucide-react';
import type { Dream3DDesignTheme } from './designThemes';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function parseInviteDateParts(dateStr?: string): { year: number; month: number; day: number } {
  if (dateStr) {
    const iso = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      return {
        year: Number(iso[1]),
        month: Math.max(0, Math.min(11, Number(iso[2]) - 1)),
        day: Math.max(1, Math.min(31, Number(iso[3]))),
      };
    }
    const d = new Date(dateStr);
    if (Number.isFinite(d.getTime())) {
      return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
    }
  }
  return { year: 2026, month: 11, day: 17 };
}

export function formatReadableDate(dateStr?: string): string {
  const { year, month, day } = parseInviteDateParts(dateStr);
  return `${day} ${MONTH_NAMES[month]} ${year}`;
}

export function computeLiveCountdown(dateStr?: string) {
  const { year, month, day } = parseInviteDateParts(dateStr);
  const diff = new Date(year, month, day, 19, 0, 0).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, mins: 0, secs: 0 };
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    mins: Math.floor((diff / 60000) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

interface ScratchCardProps {
  theme: Dream3DDesignTheme;
  dateText: string;
  coupleTitle: string;
  revealed: boolean;
  onRevealed: () => void;
}

export const Dream3DScratchCard: React.FC<ScratchCardProps> = ({
  theme,
  dateText,
  coupleTitle,
  revealed,
  onRevealed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const doneRef = useRef(revealed);

  useEffect(() => {
    if (revealed) {
      doneRef.current = true;
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fff4cf');
    grad.addColorStop(0.32, '#d8a64c');
    grad.addColorStop(0.68, '#fae09a');
    grad.addColorStop(1, '#9e6d1c');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let x = -h; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 9, 0);
      ctx.lineTo(x + h + 9, h);
      ctx.lineTo(x + h, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#331e08';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('SCRATCH TO UNLOCK DATE', w / 2, h / 2 - 4);
    ctx.font = '12px sans-serif';
    ctx.fillText('Rub here to open Heart Calendar', w / 2, h / 2 + 19);
  }, [revealed]);

  const checkProgress = () => {
    if (doneRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const stride = 16;
    for (let i = 3; i < data.length; i += 4 * stride) {
      if (data[i] < 128) cleared++;
    }
    if (cleared / (data.length / (4 * stride)) > 0.3) {
      doneRef.current = true;
      onRevealed();
    }
  };

  const scratch = (cx: number, cy: number) => {
    const canvas = canvasRef.current;
    if (!canvas || doneRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((cx - rect.left) / rect.width) * canvas.width;
    const y = ((cy - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
    checkProgress();
  };

  return (
    <div className="w-full max-w-[300px] mx-auto">
      <div
        className="relative h-[96px] rounded-2xl overflow-hidden border-2 shadow-2xl"
        style={{
          borderColor: theme.accentSoft,
          background: 'linear-gradient(155deg, rgba(255,250,240,0.95) 0%, rgba(244,224,186,0.95) 100%)',
          boxShadow: `0 16px 40px rgba(0,0,0,0.5), 0 0 26px ${theme.accentHex}44`,
        }}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 text-[#2b1b0a]">
          <span className="text-[9.5px] font-bold uppercase tracking-[0.24em] text-[#8f601d]">
            {coupleTitle}
          </span>
          <p className="mt-0.5 font-display text-2xl font-bold text-[#4a1220]">
            {dateText}
          </p>
          <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#a8243c]">
            <Heart className="w-3 h-3 fill-[#d12d4a] text-[#d12d4a] animate-pulse" />
            Heart Calendar Unlocked
          </span>
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={340}
            height={120}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratch(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratch(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 w-full h-full cursor-pointer touch-none"
            aria-label="Scratch to reveal wedding date and open heart calendar"
          />
        )}
      </div>

      <div className="mt-2 flex justify-center">
        <button
          type="button"
          onClick={() => {
            doneRef.current = true;
            onRevealed();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-md text-[10.5px] font-semibold cursor-pointer hover:scale-105 transition"
          style={{
            backgroundColor: theme.glassBg,
            borderColor: theme.glassBorder,
            color: theme.accentSoft,
          }}
        >
          <Sparkles className="w-3 h-3" />
          <span>{revealed ? 'Open Heart Calendar' : 'Tap to scratch & open Heart Calendar'}</span>
        </button>
      </div>
    </div>
  );
};

interface HeartCalendarPopupProps {
  theme: Dream3DDesignTheme;
  dateStr?: string;
  coupleTitle: string;
  open: boolean;
  onClose: () => void;
  onZoomThroughHeart: () => void;
}

/**
 * Animated Holographic Glass Heart-Calendar Popup Modal:
 * - Auto-scrolls directly to the exact wedding date cell
 * - Surrounds the wedding day inside a glowing pulsing ("dhak-dhak") Heart
 * - Shows a glowing arrow button to ZOOM RIGHT THROUGH the pulsing heart into Stage 3!
 */
export const Dream3DHeartCalendarPopup: React.FC<HeartCalendarPopupProps> = ({
  theme,
  dateStr,
  coupleTitle,
  open,
  onClose,
  onZoomThroughHeart,
}) => {
  const { year, month, day } = useMemo(() => parseInviteDateParts(dateStr), [dateStr]);
  const [countdown, setCountdown] = useState(() => computeLiveCountdown(dateStr));
  const [heartArrived, setHeartArrived] = useState(false);
  const [showNextArrow, setShowNextArrow] = useState(false);
  const targetDayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setHeartArrived(false);
      setShowNextArrow(false);
      return;
    }
    const id = window.setInterval(() => setCountdown(computeLiveCountdown(dateStr)), 1000);
    const t1 = window.setTimeout(() => {
      targetDayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHeartArrived(true);
    }, 320);
    const t2 = window.setTimeout(() => setShowNextArrow(true), 1250);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, dateStr]);

  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = useMemo(() => {
    const out: (number | null)[] = Array(firstDow).fill(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(d);
    return out;
  }, [firstDow, daysInMonth]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center p-4 backdrop-blur-md"
      style={{ backgroundColor: 'rgba(6, 4, 12, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Save the Date Heart Calendar"
    >
      <style>{`
        @keyframes dhakDhak {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(244, 63, 94, 0.65)); }
          14% { transform: scale(1.24); filter: drop-shadow(0 0 22px rgba(255, 100, 130, 0.95)); }
          28% { transform: scale(1.06); filter: drop-shadow(0 0 14px rgba(244, 63, 94, 0.75)); }
          42% { transform: scale(1.28); filter: drop-shadow(0 0 26px rgba(255, 130, 160, 1)); }
          70% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(244, 63, 94, 0.65)); }
        }
        .dhak-dhak-heart {
          animation: dhakDhak 1.35s ease-in-out infinite;
        }
      `}</style>

      <div
        className="relative w-full max-w-[356px] rounded-[30px] border p-5 backdrop-blur-xl shadow-2xl overflow-hidden"
        style={{
          backgroundColor: theme.calendarTint,
          borderColor: theme.accentSoft,
          boxShadow: `0 28px 72px rgba(0,0,0,0.68), 0 0 42px ${theme.accentHex}38, inset 0 1px 0 rgba(255,255,255,0.48)`,
          color: theme.textPrimary,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer hover:scale-105 transition"
          style={{
            borderColor: `${theme.accentHex}55`,
            backgroundColor: 'rgba(0,0,0,0.28)',
            color: theme.textPrimary,
          }}
          aria-label="Close calendar"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Big Pulsing Heart Header */}
        <div className="flex flex-col items-center text-center pt-1 pb-3 border-b" style={{ borderColor: `${theme.accentHex}38` }}>
          <div className="relative flex items-center justify-center w-16 h-16 mb-1.5">
            <svg
              viewBox="0 0 64 58"
              className={`w-16 h-16 ${heartArrived ? 'dhak-dhak-heart' : ''}`}
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="heartPulseGrad" cx="40%" cy="32%" r="68%">
                  <stop offset="0%" stopColor="#ff94aa" />
                  <stop offset="55%" stopColor="#e11d48" />
                  <stop offset="100%" stopColor="#881337" />
                </radialGradient>
              </defs>
              <path
                d="M32 54 C32 54 4 36 4 18 C4 9 11 3 19.5 3 C25 3 29.5 6 32 10.5 C34.5 6 39 3 44.5 3 C53 3 60 9 60 18 C60 36 32 54 32 54 Z"
                fill="url(#heartPulseGrad)"
                stroke={theme.accentSoft}
                strokeWidth="2.2"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-bold text-white pb-1">
              {day}
            </span>
          </div>

          <p className="text-[10px] font-bold uppercase tracking-[0.28em]" style={{ color: theme.accentSoft }}>
            Save The Date
          </p>
          <h3 className={`${theme.headingFontClass} mt-0.5 text-2xl font-bold`} style={{ color: theme.textPrimary }}>
            {MONTH_NAMES[month]} {year}
          </h3>
          <p className="text-[11px] italic opacity-90" style={{ color: theme.textMuted }}>
            {coupleTitle}
          </p>
        </div>

        {/* Scrollable Full Month Grid with Pulsing Heart on exact Wedding Day */}
        <div className="max-h-[210px] overflow-y-auto pt-2.5 pb-1 pr-1">
          <div
            className="grid grid-cols-7 gap-y-1 text-center text-[9.5px] font-bold uppercase mb-1.5"
            style={{ color: theme.textMuted }}
          >
            {WEEK_DAYS.map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center text-xs font-semibold tabular-nums">
            {cells.map((num, idx) => {
              if (num === null) return <span key={`e-${idx}`} />;
              const isDay = num === day;
              return (
                <div
                  key={`d-${num}`}
                  ref={isDay ? targetDayRef : undefined}
                  className="relative h-9 flex items-center justify-center"
                  style={{ color: isDay ? '#fff' : theme.textPrimary }}
                >
                  {isDay && (
                    <svg
                      viewBox="0 0 44 40"
                      className="absolute w-10 h-9 dhak-dhak-heart pointer-events-none"
                      aria-hidden="true"
                    >
                      <path
                        d="M22 36 C22 36 4 24.5 4 13 C4 6.8 8.8 3 14.2 3 C17.8 3 20.5 5 22 7.8 C23.5 5 26.2 3 29.8 3 C35.2 3 40 6.8 40 13 C40 24.5 22 36 22 36 Z"
                        fill="rgba(225, 29, 72, 0.85)"
                        stroke={theme.accentSoft}
                        strokeWidth="2.2"
                      />
                    </svg>
                  )}
                  <span className="relative z-10 font-bold">{num}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Countdown */}
        <div
          className="mt-2.5 pt-2.5 border-t grid grid-cols-4 gap-1.5 text-center"
          style={{ borderColor: `${theme.accentHex}34` }}
        >
          {[
            { label: 'Days', value: countdown.days },
            { label: 'Hours', value: countdown.hours },
            { label: 'Mins', value: countdown.mins },
            { label: 'Secs', value: countdown.secs },
          ].map((u) => (
            <div
              key={u.label}
              className="rounded-xl py-1.5 border"
              style={{
                backgroundColor: 'rgba(0,0,0,0.24)',
                borderColor: `${theme.accentHex}36`,
              }}
            >
              <p className="font-display text-base font-bold leading-none tabular-nums" style={{ color: theme.accentSoft }}>
                {String(u.value).padStart(2, '0')}
              </p>
              <p className="mt-0.5 text-[8.5px] uppercase tracking-wider" style={{ color: theme.textMuted }}>
                {u.label}
              </p>
            </div>
          ))}
        </div>

        {/* Auto-appearing Glowing Arrow Button to zoom through the Heart into Stage 3 */}
        <div
          className={`mt-3.5 transition-all duration-700 ${
            showNextArrow ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-1'
          }`}
        >
          <button
            type="button"
            onClick={onZoomThroughHeart}
            className="w-full py-2.5 rounded-full border-2 text-xs font-bold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95 transition shadow-xl"
            style={{
              background: theme.ctaGrad,
              borderColor: theme.accentSoft,
              color: theme.ctaText,
              boxShadow: `0 0 26px ${theme.accentHex}66`,
            }}
          >
            <span>Continue Journey</span>
            <ArrowDown className="w-4 h-4 animate-bounce" style={{ color: theme.accentSoft }} />
          </button>
        </div>
      </div>
    </div>
  );
};
