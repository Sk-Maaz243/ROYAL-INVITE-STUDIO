import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';

interface HeartDateScratchSectionProps {
  dateStr?: string;
  timeStr?: string;
  coupleLabel: string;
  accentHex: string;
  inkHex?: string;
  surfaceBg?: string;
  heartColor?: string;
  cardBorderHex?: string;
  subtitle?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function parseDateParts(dateStr?: string): { year: number; month: number; day: number; weekday: string } {
  if (dateStr) {
    const iso = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      const y = Number(iso[1]);
      const m = Math.max(0, Math.min(11, Number(iso[2]) - 1));
      const d = Math.max(1, Math.min(31, Number(iso[3])));
      const dt = new Date(y, m, d, 12, 0, 0);
      return {
        year: y,
        month: m,
        day: d,
        weekday: dt.toLocaleDateString('en-US', { weekday: 'long' }),
      };
    }
    const parsed = new Date(dateStr);
    if (Number.isFinite(parsed.getTime())) {
      return {
        year: parsed.getFullYear(),
        month: parsed.getMonth(),
        day: parsed.getDate(),
        weekday: parsed.toLocaleDateString('en-US', { weekday: 'long' }),
      };
    }
  }
  return { year: 2026, month: 11, day: 29, weekday: 'Tuesday' };
}

/**
 * Reusable interactive foil Scratch Card + Save-The-Date monthly calendar
 * featuring an animated glowing Heart shape drawn around the exact wedding date.
 */
export const HeartDateScratchSection: React.FC<HeartDateScratchSectionProps> = ({
  dateStr,
  timeStr,
  coupleLabel,
  accentHex,
  inkHex = '#2c1f16',
  surfaceBg = 'linear-gradient(160deg, rgba(255,252,246,0.96) 0%, rgba(246,236,220,0.94) 100%)',
  heartColor = '#b82844',
  cardBorderHex,
  subtitle = 'Scratch the royal foil to reveal the wedding date',
}) => {
  const { year, month, day, weekday } = useMemo(() => parseDateParts(dateStr), [dateStr]);
  const readableDate = `${day} ${MONTH_NAMES[month]} ${year}`;
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const borderCol = cardBorderHex || `${accentHex}80`;

  const cells = useMemo(() => {
    const out: (number | null)[] = Array(firstDow).fill(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(d);
    return out;
  }, [firstDow, daysInMonth]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const clearedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);

  // Reset canvas whenever date changes
  useEffect(() => {
    clearedRef.current = false;
    setRevealed(false);
  }, [dateStr]);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fae6b0');
    grad.addColorStop(0.35, accentHex);
    grad.addColorStop(0.7, '#f5d88b');
    grad.addColorStop(1, '#8f6520');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer stripes
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = -h; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 9, 0);
      ctx.lineTo(x + h + 9, h);
      ctx.lineTo(x + h, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#2d1c08';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ SCRATCH TO REVEAL DATE ✦', w / 2, h / 2 - 4);
    ctx.font = '12px sans-serif';
    ctx.fillText('खुरचकर शुभ तारीख देखें', w / 2, h / 2 + 18);
  }, [revealed, accentHex, dateStr]);

  const checkCleared = () => {
    if (clearedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16;
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 128) cleared += 1;
    }
    if (cleared / (data.length / (4 * step)) > 0.34) {
      clearedRef.current = true;
      setRevealed(true);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || clearedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.fill();
    checkCleared();
  };

  return (
    <div
      className="w-full max-w-4xl mx-auto rounded-3xl p-5 sm:p-8 border shadow-[0_24px_60px_rgba(32,20,14,0.12)] backdrop-blur-xl"
      style={{ background: surfaceBg, borderColor: borderCol, color: inkHex }}
    >
      <div className="text-center mb-6">
        <p
          className="text-[10px] font-bold uppercase tracking-[0.26em] inline-flex items-center gap-1.5"
          style={{ color: accentHex }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Save The Date · Scratch &amp; Calendar
        </p>
        <h3 className="mt-1.5 font-script text-3xl sm:text-4xl leading-none" style={{ color: inkHex }}>
          {coupleLabel}
        </h3>
        <p className="mt-1.5 text-xs opacity-75">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Interactive Foil Scratch Card */}
        <div className="flex flex-col items-center">
          <div
            className="relative w-full max-w-[330px] h-[132px] rounded-2xl overflow-hidden border-2 shadow-[0_18px_40px_rgba(0,0,0,0.18)]"
            style={{
              borderColor: accentHex,
              background: 'linear-gradient(155deg, #fffdf8 0%, #f7ebd4 100%)',
            }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: accentHex }}
              >
                {weekday}
              </span>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#2b1d0d]">
                {readableDate}
              </p>
              <span
                className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold"
                style={{ color: heartColor }}
              >
                <Heart className="w-3.5 h-3.5" style={{ fill: heartColor, color: heartColor }} />
                {timeStr ? `${timeStr} Onwards` : 'Highlighted in heart on calendar'}
              </span>
            </div>

            {!revealed && (
              <canvas
                ref={canvasRef}
                width={340}
                height={136}
                onPointerDown={(e) => {
                  drawingRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  scratchAt(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current) return;
                  scratchAt(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  drawingRef.current = false;
                }}
                onPointerCancel={() => {
                  drawingRef.current = false;
                }}
                className="absolute inset-0 w-full h-full cursor-pointer touch-none"
                aria-label="Scratch metallic foil to reveal wedding date"
              />
            )}
          </div>

          <div className="mt-3 flex items-center gap-3">
            {!revealed ? (
              <button
                type="button"
                onClick={() => {
                  clearedRef.current = true;
                  setRevealed(true);
                }}
                className="text-[11px] font-semibold underline underline-offset-4 cursor-pointer opacity-80 hover:opacity-100"
                style={{ color: heartColor }}
              >
                Tap to Reveal Date
              </button>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-bold"
                style={{ color: heartColor }}
              >
                <Heart className="w-3.5 h-3.5 animate-pulse" style={{ fill: heartColor, color: heartColor }} />
                Date Revealed!
              </span>
            )}
          </div>
        </div>

        {/* Monthly Calendar with Glowing Heart encircling the Wedding Date */}
        <div
          className="w-full max-w-[330px] mx-auto rounded-2xl p-4 sm:p-5 border shadow-inner"
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            borderColor: `${accentHex}55`,
          }}
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-black/10">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: accentHex }}>
              {MONTH_NAMES[month]}
            </span>
            <span className="font-display text-base font-bold" style={{ color: inkHex }}>
              {year}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 pt-2.5 text-center text-[10px] font-bold uppercase opacity-65">
            {WEEK_DAYS.map((wd, idx) => (
              <span key={`${wd}-${idx}`}>{wd}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 pt-1.5 text-center text-xs font-semibold tabular-nums">
            {cells.map((num, idx) => {
              if (num === null) return <span key={`e-${idx}`} />;
              const isWeddingDay = num === day;
              return (
                <div
                  key={`d-${num}`}
                  className="relative h-8 flex items-center justify-center"
                  style={{ color: isWeddingDay ? heartColor : inkHex }}
                >
                  {isWeddingDay && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <svg
                        viewBox="0 0 44 40"
                        className={`w-9 h-8 transition-all duration-700 ${
                          revealed ? 'scale-110 opacity-100 drop-shadow-[0_0_8px_rgba(196,42,74,0.45)]' : 'scale-95 opacity-90'
                        }`}
                        aria-hidden="true"
                      >
                        <path
                          d="M22 36 C22 36 4 24.5 4 13 C4 6.8 8.8 3 14.2 3 C17.8 3 20.5 5 22 7.8 C23.5 5 26.2 3 29.8 3 C35.2 3 40 6.8 40 13 C40 24.5 22 36 22 36 Z"
                          fill={`${heartColor}28`}
                          stroke={heartColor}
                          strokeWidth="2.4"
                          className={revealed ? 'animate-pulse' : ''}
                        />
                      </svg>
                    </div>
                  )}
                  <span className={`relative z-10 ${isWeddingDay ? 'font-extrabold' : 'opacity-85'}`}>
                    {num}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
