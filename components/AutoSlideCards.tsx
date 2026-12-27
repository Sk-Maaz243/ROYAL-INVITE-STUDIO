import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Gift,
  HeartHandshake,
  Layers,
  MapPin,
  Plane,
  RotateCcw,
  Shirt,
  Sparkles,
} from 'lucide-react';
import type { LangCode, ThemeMeta } from '../types/invite';

export interface AutoSlideItem {
  id: string;
  kicker?: string;
  title: string;
  body: string;
  meta?: string;
}

export type CardDesignVariant =
  | 'passport'
  | 'deck'
  | 'scratch'
  | 'ribbon'
  | 'envelope'
  | 'arch'
  | 'timeline'
  | 'accordion'
  | 'flip'
  | 'film'
  // legacy aliases
  | 'ticket'
  | 'slide'
  | 'circle';

interface AutoSlideCardsProps {
  items: AutoSlideItem[];
  theme: ThemeMeta;
  isRtl?: boolean;
  isSecLang?: boolean;
  activeLang?: LangCode;
  intervalMs?: number;
  compact?: boolean;
  variant?: CardDesignVariant;
  labelPrev?: string;
  labelNext?: string;
}

function getItemGlyph(item: AutoSlideItem, fallbackIdx: number) {
  const txt = `${item.id} ${item.title} ${item.kicker || ''}`.toLowerCase();
  if (/women|men|dress|attire|परिधान|لباس|महिला|पुरुष/.test(txt)) return Shirt;
  if (/gift|आशीर्वाद|تحائف/.test(txt)) return Gift;
  if (/transport|travel|यातायात|سفری/.test(txt)) return Plane;
  if (/accommod|stay|आवास|قیام/.test(txt)) return MapPin;
  if (/ceremony|prog|event|कार्यक्रम|تقریب/.test(txt)) return CalendarClock;
  return fallbackIdx % 2 === 0 ? Sparkles : HeartHandshake;
}

function localizeHint(
  lang: LangCode,
  en: string,
  hi: string,
  ur: string,
) {
  if (lang === 'hi') return hi;
  if (lang === 'ur') return ur;
  return en;
}

/* ── 1. SCRATCH FOIL TICKET (Metallic Foil → Bright Ivory Coupon) ─────────── */
const ScratchFoilCard: React.FC<{
  item: AutoSlideItem;
  index: number;
  total: number;
  theme: ThemeMeta;
  isRtl: boolean;
  isSecLang: boolean;
  lang: LangCode;
  compact: boolean;
}> = ({ item, index, total, theme, isRtl, isSecLang, lang, compact }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const revealedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [burst, setBurst] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const Icon = getItemGlyph(item, index);

  useEffect(() => {
    revealedRef.current = false;
    setRevealed(false);
  }, [item.id, theme.key, resetTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);

    // Rich metallic foil (alternates silver/gold/rose feel per card index!)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (index % 3 === 1) {
      grad.addColorStop(0, '#f3d7d1');
      grad.addColorStop(0.45, '#d99a91');
      grad.addColorStop(1, '#a96b64');
    } else if (index % 3 === 2) {
      grad.addColorStop(0, '#e8edf2');
      grad.addColorStop(0.48, '#b8c3ce');
      grad.addColorStop(1, '#7d8a96');
    } else {
      grad.addColorStop(0, theme.palette.foilA);
      grad.addColorStop(0.48, theme.palette.head);
      grad.addColorStop(1, theme.palette.foilB);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Diagonal metallic shimmer bars
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 12;
    for (let x = -H; x < W + H; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + H * 0.55, H);
      ctx.stroke();
    }
    ctx.restore();

    // Glitter dust
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(20,16,10,0.16)';
      ctx.beginPath();
      ctx.arc(((i * 67) % W), ((i * 53) % H), (i % 3) * 0.5 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(24,16,8,0.82)';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      localizeHint(
        lang,
        `✦ SCRATCH TO REVEAL · ${item.title.toUpperCase()}`,
        `✦ खुरचकर देखें · ${item.title}`,
        `✦ کھرچ کر دیکھیں · ${item.title}`,
      ),
      W / 2,
      H / 2 - 8,
      W - 36,
    );
    ctx.fillStyle = 'rgba(24,16,8,0.62)';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(
      localizeHint(
        lang,
        'Rub foil off with finger or mouse',
        'उंगली या माउस से फॉइल हटाएँ',
        'انگلی سے فوائل ہٹائیں',
      ),
      W / 2,
      H / 2 + 16,
      W - 36,
    );
  }, [index, item.title, lang, revealed, resetTick, theme.palette.foilA, theme.palette.foilB, theme.palette.head]);

  const finishReveal = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    setBurst(true);
    window.setTimeout(() => setBurst(false), 1000);
  };

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * canvas.width) / rect.width;
    const y = ((clientY - rect.top) * canvas.height) / rect.height;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
  };

  const checkProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let samples = 0;
    for (let i = 3; i < data.length; i += 64) {
      samples++;
      if (data[i] < 120) cleared++;
    }
    if (samples > 0 && cleared / samples > 0.32) finishReveal();
  };

  return (
    <div className="flex flex-col items-center w-full min-w-0">
      {/* Crisp bright cream coupon underneath the metallic foil */}
      <article
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`relative w-full overflow-hidden rounded-xl border-2 border-dashed bg-[#fcf8ee] text-[#241d12] shadow-[0_14px_34px_rgba(0,0,0,0.34)] ${
          compact ? 'min-h-[138px]' : 'min-h-[154px]'
        }`}
        style={{ borderColor: theme.palette.btn }}
      >
        <div
          className={`flex flex-col items-center justify-center text-center h-full ${
            compact ? 'px-5 py-4 min-h-[138px]' : 'px-6 py-5 min-h-[154px]'
          }`}
        >
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-playfair font-bold uppercase tracking-[0.2em] mb-1"
            style={{ color: theme.palette.btn }}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>
              {total > 1
                ? `${String(index + 1).padStart(2, '0')} · ${item.kicker || 'Secret Note'}`
                : item.kicker || 'Unlocked'}
            </span>
          </span>
          <h3
            className={`${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${
              compact ? 'text-base' : 'text-xl'
            } text-[#1d170e]`}
          >
            {item.title}
          </h3>
          <p className={`mt-1.5 leading-relaxed text-[#433725] max-w-xs ${compact ? 'text-xs' : 'text-sm'}`}>
            {item.body}
          </p>
          {item.meta && (
            <p className="mt-1.5 text-[11px] font-playfair font-bold tracking-wider" style={{ color: theme.palette.btn }}>
              {item.meta}
            </p>
          )}
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={420}
            height={176}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              eraseAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (drawingRef.current) eraseAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              if (!drawingRef.current) return;
              drawingRef.current = false;
              checkProgress();
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 z-20 w-full h-full touch-none cursor-crosshair"
            role="img"
            aria-label={`Scratch foil to reveal ${item.title}`}
          />
        )}

        {burst && (
          <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
            {Array.from({ length: 14 }, (_, idx) => {
              const a = (idx / 14) * Math.PI * 2;
              return (
                <span
                  key={idx}
                  className="absolute w-2 h-2 rotate-45 animate-confetti"
                  style={
                    {
                      backgroundColor: idx % 2 === 0 ? theme.palette.btn : theme.palette.head,
                      '--tx': `${Math.cos(a) * 90}px`,
                      '--ty': `${Math.sin(a) * 58}px`,
                      '--rot': `${idx * 40}deg`,
                      '--cf-dur': '0.9s',
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        )}
      </article>

      <div className="mt-1.5">
        {!revealed ? (
          <button
            type="button"
            onClick={finishReveal}
            className="inline-flex items-center gap-1 text-[10px] font-playfair font-bold uppercase tracking-[0.16em] opacity-85 hover:opacity-100 cursor-pointer"
            style={{ color: theme.palette.head }}
          >
            <Eye className="w-3 h-3" />
            <span>{localizeHint(lang, 'Tap to reveal', 'सीधा देखें', 'دیکھیں')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            className="inline-flex items-center gap-1 text-[10px] font-playfair font-bold uppercase tracking-[0.16em] opacity-70 hover:opacity-100 cursor-pointer"
            style={{ color: theme.palette.head }}
          >
            <RotateCcw className="w-3 h-3" />
            <span>{localizeHint(lang, 'Re-scratch', 'फिर ढकें', 'دوبارہ')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

/* ── 2. 3D FLIP CARD (Rich Jewel Cover ↔ Cream Detail Back) ─────────────── */
const FlipCardTile: React.FC<{
  item: AutoSlideItem;
  index: number;
  theme: ThemeMeta;
  isRtl: boolean;
  isSecLang: boolean;
  lang: LangCode;
  compact: boolean;
  autoFlipped?: boolean;
}> = ({ item, index, theme, isRtl, isSecLang, lang, compact, autoFlipped = false }) => {
  const [manualFlip, setManualFlip] = useState<boolean | null>(null);
  const flipped = manualFlip !== null ? manualFlip : autoFlipped;
  const Icon = getItemGlyph(item, index);

  return (
    <button
      type="button"
      onClick={() => setManualFlip((prev) => (prev !== null ? !prev : !autoFlipped))}
      className="group w-full min-w-0 text-left cursor-pointer focus:outline-none"
      style={{ perspective: '1000px' }}
      aria-label={`${item.title} — ${flipped ? 'flip to front' : 'flip to reveal details'}`}
    >
      <div
        className={`relative w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? 'h-[168px]' : 'h-[192px]'
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front Face: Bold solid jewel cover */}
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="absolute inset-0 rounded-2xl border-2 p-5 flex flex-col items-center justify-center text-center shadow-[0_14px_32px_rgba(0,0,0,0.4)]"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: `linear-gradient(145deg, ${theme.palette.btn} 0%, ${theme.palette.wall} 100%)`,
            borderColor: `${theme.palette.head}95`,
          }}
        >
          <span
            className="w-10 h-10 rounded-full border-2 flex items-center justify-center mb-2.5 bg-white/10"
            style={{ borderColor: theme.palette.head, color: '#fffdf8' }}
          >
            <Icon className="w-5 h-5" />
          </span>
          <p className="text-[9px] font-playfair font-bold uppercase tracking-[0.22em] text-white/80">
            {String(index + 1).padStart(2, '0')} · {item.kicker || 'Tap'}
          </p>
          <h3
            className={`mt-1 text-white leading-tight ${
              isSecLang ? 'font-bold' : 'font-playfair font-bold'
            } ${compact ? 'text-lg' : 'text-xl'}`}
          >
            {item.title}
          </h3>
          <span className="mt-3 text-[9px] font-playfair uppercase tracking-[0.2em] text-white/85 border-b border-white/40 pb-0.5">
            {localizeHint(lang, 'Tap to Flip ↻', 'पलटने के लिए टैप करें ↻', 'پلٹنے کے لیے ٹیپ کریں ↻')}
          </span>
        </div>

        {/* Back Face: Bright ivory detail card */}
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="absolute inset-0 rounded-2xl border-2 bg-[#fcf7ec] text-[#231c11] p-5 flex flex-col items-center justify-center text-center shadow-[0_14px_32px_rgba(0,0,0,0.4)]"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            borderColor: theme.palette.head,
          }}
        >
          <p
            className="text-[9px] font-playfair font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.palette.btn }}
          >
            {item.title}
          </p>
          <p className={`mt-2 leading-relaxed text-[#382d1c] line-clamp-4 ${compact ? 'text-xs' : 'text-sm'}`}>
            {item.body}
          </p>
          {item.meta && (
            <p
              className="mt-2 text-[10px] font-playfair font-bold tracking-wider"
              style={{ color: theme.palette.btn }}
            >
              {item.meta}
            </p>
          )}
        </div>
      </div>
    </button>
  );
};

/* ── Main Multi-Design Suite (10 Truly Distinct Looks!) ───────────────────── */
export const AutoSlideCards: React.FC<AutoSlideCardsProps> = ({
  items,
  theme,
  isRtl = false,
  isSecLang = false,
  activeLang = 'en',
  intervalMs = 1000,
  compact = false,
  variant = 'deck',
  labelPrev = 'Previous',
  labelNext = 'Next',
}) => {
  const count = items.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [openAccIdx, setOpenAccIdx] = useState<number>(0);
  const [hovered, setHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const normalizedVariant: CardDesignVariant =
    variant === 'ticket'
      ? 'passport'
      : variant === 'circle'
        ? 'ribbon'
        : variant;

  useEffect(() => {
    setActiveIdx(0);
    setOpenAccIdx(0);
  }, [count, normalizedVariant]);

  useEffect(() => {
    if (normalizedVariant === 'scratch' || hovered || count <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
      if (normalizedVariant === 'accordion') {
        setOpenAccIdx((prev) => (prev + 1) % count);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [normalizedVariant, hovered, count, intervalMs]);

  if (count === 0) return null;

  const safeIdx = Math.min(activeIdx, count - 1);
  const goNext = () => setActiveIdx((p) => (p + 1) % count);
  const goPrev = () => setActiveIdx((p) => (p - 1 + count) % count);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count <= 1) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 38) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  /* ── A. SCRATCH FOIL COUPON ──────────────────────────────────────────────── */
  if (normalizedVariant === 'scratch') {
    return (
      <div
        className={`w-full min-w-0 grid gap-4 ${
          count > 1 && !compact
            ? count === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 max-w-md mx-auto'
        }`}
      >
        {items.map((item, idx) => (
          <ScratchFoilCard
            key={`${item.id}-${idx}`}
            item={item}
            index={idx}
            total={count}
            theme={theme}
            isRtl={isRtl}
            isSecLang={isSecLang}
            lang={activeLang}
            compact={compact}
          />
        ))}
      </div>
    );
  }

  /* ── B. 3D TAP-TO-FLIP CARDS ─────────────────────────────────────────────── */
  if (normalizedVariant === 'flip') {
    return (
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`w-full min-w-0 grid gap-4 ${
          count === 1
            ? 'grid-cols-1 max-w-xs mx-auto'
            : compact
              ? 'grid-cols-1 max-w-[290px] mx-auto'
              : count === 2
                ? 'grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-3xl mx-auto'
        }`}
      >
        {items.map((item, idx) => (
          <FlipCardTile
            key={`${item.id}-${idx}`}
            item={item}
            index={idx}
            theme={theme}
            isRtl={isRtl}
            isSecLang={isSecLang}
            lang={activeLang}
            compact={compact}
            autoFlipped={idx === safeIdx}
          />
        ))}
      </div>
    );
  }

  /* ── C. CREAM AVIATION BOARDING PASS STACK ("ek ke piche ek flight pass") ── */
  if (normalizedVariant === 'passport') {
    const ordered = items.map((item, idx) => ({
      item,
      idx,
      pos: (idx - safeIdx + count) % count,
    }));
    const maxBehind = Math.min(count - 1, 3);
    const peekY = compact ? 22 : 26;
    const topPad = maxBehind * peekY;

    return (
      <div
        dir="ltr"
        className="w-full min-w-0 max-w-md mx-auto select-none"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="relative w-full"
          style={{ paddingTop: `${topPad}px`, minHeight: `${topPad + (compact ? 148 : 164)}px` }}
        >
          {ordered
            .slice()
            .sort((a, b) => b.pos - a.pos)
            .map(({ item, idx, pos }) => {
              const isFront = pos === 0;
              const clamped = Math.min(pos, maxBehind);
              const hidden = pos > maxBehind;
              const Icon = getItemGlyph(item, idx);

              return (
                <div
                  key={item.id}
                  onClick={() => (isFront ? goNext() : setActiveIdx(idx))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isFront) goNext();
                      else setActiveIdx(idx);
                    }
                  }}
                  className="absolute inset-x-0 bottom-0 cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: `translate3d(0, -${clamped * peekY}px, 0) scale(${(1 - clamped * 0.032).toFixed(3)})`,
                    transformOrigin: 'top center',
                    zIndex: count - pos,
                    opacity: hidden ? 0 : isFront ? 1 : 0.94 - clamped * 0.08,
                    pointerEvents: hidden ? 'none' : 'auto',
                  }}
                >
                  {/* Crisp IVORY paper airline boarding pass with colored top band! */}
                  <article
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className="relative flex w-full overflow-hidden rounded-xl bg-[#fcf8ef] text-[#1e1a14] shadow-[0_14px_30px_rgba(0,0,0,0.42)] border border-[#d8cbb0]"
                    style={{ minHeight: compact ? '144px' : '158px' }}
                  >
                    <div className="flex-1 min-w-0 flex flex-col">
                      {/* Colored airline header strip — stays legible on peeking passes behind! */}
                      <div
                        className="flex items-center justify-between gap-2 px-3.5 py-1.5 text-white"
                        style={{
                          backgroundColor: isFront
                            ? theme.palette.btn
                            : idx % 2 === 0
                              ? '#2d3b38'
                              : '#5d3438',
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-playfair font-bold uppercase tracking-[0.14em] truncate">
                          <Plane className="w-3 h-3 shrink-0" />
                          <span className="truncate">{`0${idx + 1} · ${item.title}`}</span>
                        </span>
                        <span className="text-[9px] font-mono uppercase opacity-90 shrink-0">
                          {`GATE ${String.fromCharCode(65 + (idx % 6))}`}
                        </span>
                      </div>

                      {/* Cream pass content */}
                      <div className={`flex-1 flex flex-col justify-center ${isRtl ? 'text-right' : 'text-left'} ${compact ? 'px-3.5 py-2.5' : 'px-4 py-3'}`}>
                        <div className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-widest text-[#7c6a4e] mb-1">
                          <span>{item.kicker || 'BOARDING'}</span>
                          <span className="flex-1 border-b border-dotted border-[#a69270]" />
                          <Plane className="w-2.5 h-2.5" style={{ color: theme.palette.btn }} />
                        </div>
                        <h3 className={`leading-tight text-[#1a150e] ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-base' : 'text-lg'}`}>
                          {item.title}
                        </h3>
                        <p className={`mt-1 leading-snug text-[#463a29] line-clamp-2 ${compact ? 'text-[11px]' : 'text-xs'}`}>
                          {item.body}
                        </p>
                        {item.meta && (
                          <p className="mt-1.5 text-[10px] font-mono font-bold" style={{ color: theme.palette.btn }}>
                            {item.meta}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Perforated tear divider */}
                    <div className="relative w-px border-l-2 border-dashed border-[#c7b899] shrink-0">
                      <span aria-hidden="true" className="absolute -top-2 -left-2 w-4 h-4 rounded-full" style={{ backgroundColor: theme.palette.page }} />
                      <span aria-hidden="true" className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full" style={{ backgroundColor: theme.palette.page }} />
                    </div>

                    {/* Right stub */}
                    <div className={`flex flex-col items-center justify-between bg-[#f2ead8] shrink-0 ${compact ? 'w-[60px] px-1.5 py-2.5' : 'w-[74px] px-2 py-3'}`}>
                      <Icon className="w-4 h-4" style={{ color: theme.palette.btn }} />
                      <div className="text-center">
                        <p className="font-mono font-bold text-base leading-none text-[#1e1a14]">
                          {String(idx + 1).padStart(2, '0')}
                        </p>
                        <p className="text-[7px] font-mono uppercase tracking-widest text-[#706046] mt-0.5">
                          OF 0{count}
                        </p>
                      </div>
                      <div
                        aria-hidden="true"
                        className="w-full h-3.5"
                        style={{
                          backgroundImage: 'repeating-linear-gradient(90deg, #1e1a14 0 2px, transparent 2px 4px, #1e1a14 4px 5px, transparent 5px 7px)',
                        }}
                      />
                    </div>
                  </article>
                </div>
              );
            })}
        </div>

        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label={labelPrev}
              className="w-7 h-7 rounded bg-[#fcf8ef] text-[#231c11] shadow flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-playfair font-bold tracking-[0.14em] uppercase" style={{ color: theme.palette.head }}>
              {localizeHint(activeLang, `Pass ${safeIdx + 1}/${count} · Tap`, `पास ${safeIdx + 1}/${count} · टैप`, `پاس ${safeIdx + 1}/${count}`)}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label={labelNext}
              className="w-7 h-7 rounded bg-[#fcf8ef] text-[#231c11] shadow flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ── D. POLAROID FAN STACK ("tilted cards fanned one behind another") ────── */
  if (normalizedVariant === 'deck') {
    const ordered = items.map((item, idx) => ({
      item,
      idx,
      pos: (idx - safeIdx + count) % count,
    }));
    const maxBehind = Math.min(count - 1, 3);
    const tilts = [0, 4.5, -4.5, 7];

    return (
      <div
        dir="ltr"
        className="w-full min-w-0 max-w-xs mx-auto select-none"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="relative w-full px-3"
          style={{ minHeight: `${(compact ? 196 : 216) + maxBehind * 10}px`, paddingBottom: `${maxBehind * 12}px` }}
        >
          {ordered
            .slice()
            .sort((a, b) => b.pos - a.pos)
            .map(({ item, idx, pos }) => {
              const isFront = pos === 0;
              const clamped = Math.min(pos, maxBehind);
              const hidden = pos > maxBehind;
              const Icon = getItemGlyph(item, idx);

              return (
                <div
                  key={item.id}
                  onClick={() => (isFront ? goNext() : setActiveIdx(idx))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isFront) goNext();
                      else setActiveIdx(idx);
                    }
                  }}
                  className="absolute top-0 left-3 right-3 cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: `translate3d(${clamped === 0 ? 0 : clamped % 2 === 1 ? clamped * 10 : -clamped * 10}px, ${clamped * 9}px, 0) rotate(${tilts[clamped] || 0}deg) scale(${(1 - clamped * 0.045).toFixed(3)})`,
                    zIndex: count - pos,
                    opacity: hidden ? 0 : isFront ? 1 : 0.92 - clamped * 0.1,
                    pointerEvents: hidden ? 'none' : 'auto',
                  }}
                >
                  {/* Thick cream polaroid frame */}
                  <article
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className="rounded-md bg-white p-2.5 pb-4 shadow-[0_18px_36px_rgba(0,0,0,0.45)] border border-[#e3dac6]"
                  >
                    <div
                      className={`rounded-sm flex flex-col items-center justify-center text-center px-4 py-5 ${compact ? 'min-h-[126px]' : 'min-h-[144px]'}`}
                      style={{
                        background:
                          idx % 2 === 0
                            ? `linear-gradient(155deg, ${theme.palette.btn} 0%, ${theme.palette.wall} 100%)`
                            : `linear-gradient(155deg, #2b2434 0%, ${theme.palette.wall} 100%)`,
                      }}
                    >
                      <Icon className="w-5 h-5 text-white/90 mb-1.5" />
                      <h3 className={`text-white leading-tight ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-base' : 'text-lg'}`}>
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-white/90 leading-snug line-clamp-3">{item.body}</p>
                    </div>
                    <div className="mt-2.5 px-1 flex items-center justify-between text-[#3a3022]">
                      <span className="font-script text-lg leading-none">{item.meta || item.kicker || 'Moments'}</span>
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-[#7c694c]">
                        <Layers className="w-3 h-3" />
                        {`${idx + 1}/${count}`}
                      </span>
                    </div>
                  </article>
                </div>
              );
            })}
        </div>
        {count > 1 && (
          <p className="mt-2 text-center text-[10px] font-playfair italic opacity-85" style={{ color: theme.palette.head }}>
            {localizeHint(activeLang, 'Tap Polaroid stack to flip next', 'अगला कार्ड देखने के लिए टैप करें', 'اگلا کارڈ دیکھنے کے لیے ٹیپ کریں')}
          </p>
        )}
      </div>
    );
  }

  /* ── E. EDITORIAL PRINT / MAGAZINE BROADSHEET (Double Rules + Giant Number) ─ */
  if (normalizedVariant === 'ribbon') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`w-full min-w-0 grid gap-3.5 ${
          count === 1 || compact
            ? 'grid-cols-1 max-w-md mx-auto'
            : count === 2
              ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
              : 'grid-cols-1 sm:grid-cols-3 max-w-3xl mx-auto'
        }`}
      >
        {items.map((item, idx) => (
          <article
            key={item.id}
            onClick={() => setActiveIdx(idx)}
            className={`relative bg-[#f5efe0] text-[#221b11] px-5 py-5 shadow-[0_12px_28px_rgba(0,0,0,0.34)] border-y-4 overflow-hidden text-left transition-all duration-300 cursor-pointer ${
              idx === safeIdx ? '-translate-y-1 shadow-[0_18px_36px_rgba(0,0,0,0.45)]' : 'opacity-85'
            }`}
            style={{ borderColor: idx === safeIdx ? theme.palette.head : theme.palette.btn }}
          >
            <div className="border-y border-[#9c8968]/60 py-3">
              {/* Oversized watermark editorial numeral */}
              <span
                aria-hidden="true"
                className="absolute -bottom-3 right-2 font-playfair font-bold text-7xl leading-none opacity-[0.09] select-none pointer-events-none"
                style={{ color: theme.palette.btn }}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <p className="text-[9px] font-mono font-bold uppercase tracking-[0.22em]" style={{ color: theme.palette.btn }}>
                {`NO. 0${idx + 1} — ${item.kicker || 'NOTE'}`}
              </p>
              <h3 className={`mt-1 leading-tight ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-lg' : 'text-xl'} text-[#1b140b]`}>
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#433726] relative z-10">
                {item.body}
              </p>
              {item.meta && (
                <p className="mt-2 text-[10px] font-mono font-bold uppercase tracking-wider text-[#6e5a3b]">
                  {item.meta}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  }

  /* ── F. VINTAGE CINEMA FILM STRIP (Sprocket Holes + Glowing Frames) ──────── */
  if (normalizedVariant === 'film') {
    const active = items[safeIdx];
    const renderSprockets = () => (
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#111010]">
        {Array.from({ length: compact ? 8 : 12 }, (_, i) => (
          <span key={i} className="w-3 h-2 rounded-[2px] bg-[#ebe4d4]/85" />
        ))}
      </div>
    );

    return (
      <div
        dir="ltr"
        className="w-full min-w-0 max-w-lg mx-auto rounded-lg overflow-hidden shadow-[0_18px_42px_rgba(0,0,0,0.52)] bg-[#141313] border border-white/15"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {renderSprockets()}
        <div className="relative px-3 py-3 bg-[#1b1918]">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.2em] text-amber-200/80">
              <Film className="w-3 h-3" />
              <span>{`REEL 0${safeIdx + 1} / 0${count}`}</span>
            </span>
            <span className="text-[9px] font-mono text-amber-200/65">35MM</span>
          </div>

          <article
            dir={isRtl ? 'rtl' : 'ltr'}
            className="rounded border-2 border-amber-200/35 px-5 py-6 text-center transition-all"
            style={{
              background: `linear-gradient(145deg, ${theme.palette.btn}d9 0%, #1c1816 100%)`,
            }}
          >
            {active.kicker && (
              <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-amber-200/85">
                {active.kicker}
              </p>
            )}
            <h3 className={`mt-1 text-amber-50 ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-lg' : 'text-2xl'}`}>
              {active.title}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-amber-50/90 leading-relaxed max-w-sm mx-auto">
              {active.body}
            </p>
            {active.meta && (
              <p className="mt-2.5 text-[10px] font-mono tracking-widest text-amber-200">
                {active.meta}
              </p>
            )}
          </article>

          {count > 1 && (
            <div className="mt-3 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label={labelPrev}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-amber-100 text-[10px] font-mono cursor-pointer"
              >
                ◀ PREV
              </button>
              <div className="flex gap-1">
                {items.map((it, idx) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={it.title}
                    className={`w-6 h-5 rounded-[2px] text-[9px] font-mono font-bold cursor-pointer transition-colors ${
                      idx === safeIdx ? 'bg-amber-300 text-[#1b1610]' : 'bg-white/12 text-amber-100/75 hover:bg-white/25'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={goNext}
                aria-label={labelNext}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-amber-100 text-[10px] font-mono cursor-pointer"
              >
                NEXT ▶
              </button>
            </div>
          )}
        </div>
        {renderSprockets()}
      </div>
    );
  }

  /* ── G. EXPANDABLE WAX-RIBBON ACCORDION (Tap bar to smoothly unfold!) ────── */
  if (normalizedVariant === 'accordion') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="w-full min-w-0 max-w-md mx-auto space-y-2.5"
      >
        {items.map((item, idx) => {
          const isOpen = openAccIdx === idx;
          const Icon = getItemGlyph(item, idx);
          return (
            <div
              key={item.id}
              className="rounded-xl overflow-hidden border shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition-all"
              style={{ borderColor: isOpen ? theme.palette.head : `${theme.palette.head}50` }}
            >
              <button
                type="button"
                onClick={() => setOpenAccIdx(isOpen ? -1 : idx)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                style={{
                  backgroundColor: isOpen ? theme.palette.btn : 'rgba(18,16,14,0.72)',
                  color: '#fffdf8',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[11px] font-mono font-bold opacity-80 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
                  <span className={`truncate ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} text-sm sm:text-base`}>
                    {item.title}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="bg-[#faf5e9] text-[#261f14] px-5 py-4 text-left space-y-1.5 border-t border-[#d8cbb0]">
                  {item.kicker && (
                    <p className="text-[9px] font-mono font-bold uppercase tracking-[0.2em]" style={{ color: theme.palette.btn }}>
                      {item.kicker}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm leading-relaxed text-[#3d3221]">{item.body}</p>
                  {item.meta && (
                    <p className="text-[11px] font-playfair font-bold" style={{ color: theme.palette.btn }}>
                      {item.meta}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  /* ── H. PROTRUDING FOLDER TABS + VELLUM ENVELOPE LETTER ──────────────────── */
  if (normalizedVariant === 'envelope') {
    const activeItem = items[safeIdx];
    const ActiveIcon = getItemGlyph(activeItem, safeIdx);
    const tabColors = ['#7c2d36', '#1f4b43', '#6b4f26', '#2e3a59'];

    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="w-full min-w-0 max-w-md mx-auto"
      >
        {count > 1 && (
          <div className="flex items-end justify-center gap-1 px-2 -mb-[2px] relative z-10 flex-wrap">
            {items.map((item, idx) => {
              const isAct = idx === safeIdx;
              return (
                <button
                  key={`${item.id}-tab`}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-t-lg font-playfair font-bold tracking-wider transition-all cursor-pointer border-2 border-b-0 ${
                    compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-3.5 py-2 text-[11px]'
                  } ${isAct ? 'translate-y-0 pb-2.5 text-white shadow' : 'translate-y-1 text-white/80 opacity-85 hover:opacity-100'}`}
                  style={{
                    backgroundColor: tabColors[idx % tabColors.length],
                    borderColor: isAct ? '#fcf6e8' : 'rgba(255,255,255,0.2)',
                  }}
                >
                  <span className="truncate max-w-[100px] sm:max-w-[130px] block">{item.title}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="relative pb-3.5">
          {count > 1 && (
            <div aria-hidden="true" className="absolute inset-x-3 bottom-1 h-8 rounded-b-xl bg-[#d6c9ae] shadow" />
          )}
          {count > 2 && (
            <div aria-hidden="true" className="absolute inset-x-6 bottom-0 h-6 rounded-b-xl bg-[#b9aa8c]" />
          )}

          <article className={`relative z-10 rounded-xl bg-[#fdf8ed] text-[#241c11] border-2 border-[#e4d5b6] shadow-[0_16px_38px_rgba(0,0,0,0.4)] overflow-hidden text-center ${compact ? 'px-5 py-6' : 'px-6 py-7'}`}>
            <svg viewBox="0 0 400 50" preserveAspectRatio="none" aria-hidden="true" className="absolute top-0 inset-x-0 w-full h-11 opacity-30">
              <path d="M0 0 L200 46 L400 0" fill="none" stroke="#8a6d3b" strokeWidth="2" />
            </svg>
            <div
              className="relative z-10 mx-auto w-10 h-10 rounded-full flex items-center justify-center shadow-md mb-3 text-white border-2 border-[#fcf6e8]"
              style={{ backgroundColor: tabColors[safeIdx % tabColors.length] }}
            >
              <ActiveIcon className="w-4 h-4" />
            </div>
            <p className="text-[9px] font-mono uppercase tracking-[0.22em] text-[#8a6d3b]">
              {activeItem.kicker || 'Letter'}
            </p>
            <h3 className={`mt-1 text-[#1c150c] ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-lg' : 'text-2xl'}`}>
              {activeItem.title}
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#433725] max-w-sm mx-auto">
              {activeItem.body}
            </p>
            {activeItem.meta && (
              <p className="mt-2.5 text-[11px] font-playfair font-bold" style={{ color: tabColors[safeIdx % tabColors.length] }}>
                {activeItem.meta}
              </p>
            )}
          </article>
        </div>
      </div>
    );
  }

  /* ── I. MUGHAL JHAROKHA ARCHES (Scalloped Lattice Cutout) ─────────────────── */
  if (normalizedVariant === 'arch') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`w-full min-w-0 grid gap-4 ${
          count === 1
            ? 'grid-cols-1 max-w-xs mx-auto'
            : compact
              ? 'grid-cols-2'
              : count === 2
                ? 'grid-cols-1 sm:grid-cols-2 max-w-lg mx-auto'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {items.map((item, idx) => {
          const Icon = getItemGlyph(item, idx);
          return (
            <article
              key={item.id}
              onClick={() => setActiveIdx(idx)}
              className={`relative rounded-t-[130px] rounded-b-md border-2 flex flex-col items-center justify-center text-center shadow-[0_14px_34px_rgba(0,0,0,0.4)] overflow-hidden transition-all duration-300 cursor-pointer ${
                compact ? 'px-3.5 pt-10 pb-5 min-h-[195px]' : 'px-5 pt-12 pb-6 min-h-[218px]'
              } ${idx === safeIdx ? '-translate-y-1.5 scale-[1.02] shadow-[0_20px_42px_rgba(0,0,0,0.5)]' : 'opacity-85'}`}
              style={{
                background:
                  idx % 2 === 0
                    ? `linear-gradient(180deg, ${theme.palette.wall} 0%, ${theme.palette.page} 100%)`
                    : `linear-gradient(180deg, ${theme.palette.btn} 0%, ${theme.palette.wall} 100%)`,
                borderColor: idx === safeIdx ? '#fff6dc' : theme.palette.head,
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-14 opacity-20 pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(${theme.palette.head} 1.5px, transparent 1.5px)`,
                  backgroundSize: '10px 10px',
                }}
              />
              <span
                className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center border mb-2 bg-black/20"
                style={{ borderColor: theme.palette.head, color: theme.palette.head }}
              >
                <Icon className="w-4 h-4" />
              </span>
              <h3 className={`relative z-10 leading-tight ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-sm' : 'text-base sm:text-lg'}`} style={{ color: '#fffaf0' }}>
                {item.title}
              </h3>
              <p className={`relative z-10 mt-1.5 leading-snug text-white/90 line-clamp-4 ${compact ? 'text-[11px]' : 'text-xs'}`}>
                {item.body}
              </p>
              {item.meta && (
                <p className="relative z-10 mt-2 text-[10px] font-playfair font-semibold" style={{ color: theme.palette.head }}>
                  {item.meta}
                </p>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  /* ── J. FROSTED GLASS ZIGZAG TIMELINE ────────────────────────────────────── */
  if (normalizedVariant === 'timeline') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`relative w-full min-w-0 max-w-lg mx-auto ${isRtl ? 'pr-6' : 'pl-6'}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-2 bottom-2 w-[2px] ${isRtl ? 'right-2' : 'left-2'}`}
          style={{ background: `linear-gradient(180deg, transparent, ${theme.palette.head}, transparent)` }}
        />
        <div className="space-y-3">
          {items.map((item, idx) => {
            const Icon = getItemGlyph(item, idx);
            const isAct = idx === safeIdx;
            return (
              <div key={item.id} onClick={() => setActiveIdx(idx)} className="relative cursor-pointer">
                <span
                  aria-hidden="true"
                  className={`absolute top-4 w-3 h-3 rotate-45 transition-transform duration-300 ${isRtl ? '-right-[21px]' : '-left-[21px]'} ${isAct ? 'scale-125' : 'opacity-65'}`}
                  style={{ backgroundColor: theme.palette.head }}
                />
                <article
                  className={`rounded-r-xl backdrop-blur-md border px-4 py-3 text-left transition-all duration-300 ${
                    isRtl ? 'border-r-4 rounded-r-none rounded-l-xl text-right' : 'border-l-4'
                  } ${isAct ? 'bg-white/20 border-white/50 translate-x-1 shadow-lg' : 'bg-white/10 border-white/20 opacity-80'}`}
                  style={{
                    borderLeftColor: isRtl ? undefined : isAct ? theme.palette.head : theme.palette.accent,
                    borderRightColor: isRtl ? (isAct ? theme.palette.head : theme.palette.accent) : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-white/75">
                        {item.meta || item.kicker}
                      </p>
                      <h3 className={`text-white leading-snug ${isSecLang ? 'font-bold' : 'font-playfair font-bold'} ${compact ? 'text-sm' : 'text-base'}`}>
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-white/85 leading-snug">{item.body}</p>
                    </div>
                    <Icon className="w-4 h-4 shrink-0 mt-1" style={{ color: theme.palette.head }} />
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ── FALLBACK SLIDE ──────────────────────────────────────────────────────── */
  return (
    <div
      className="w-full min-w-0 overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        dir="ltr"
        className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translate3d(-${safeIdx * 100}%, 0, 0)` }}
      >
        {items.map((item) => (
          <div key={item.id} className="w-full shrink-0 px-1">
            <article dir={isRtl ? 'rtl' : 'ltr'} className="rounded-xl bg-[#faf5ea] text-[#241c11] px-5 py-5 text-center shadow-lg">
              <h3 className="font-playfair font-bold text-lg">{item.title}</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#433725]">{item.body}</p>
            </article>
          </div>
        ))}
      </div>
    </div>
  );
};
