import React, { useEffect, useRef, useState } from 'react';
import { DOOR_ARTWORK } from '../lib/cinematicAssets';
import {
  HINDU_MANTRA_SANSKRIT,
  type GreetingStyle,
  type LangCode,
  type OpeningStyle,
  type ThemeMeta,
  type TraditionType,
} from '../types/invite';

interface OpeningGateProps {
  theme: ThemeMeta;
  tradition: TraditionType;
  greetingStyle?: GreetingStyle;
  headerLabel?: string;
  backgroundArtwork?: string;
  usesCustomBackground?: boolean;
  brideName: string;
  groomName: string;
  formattedDate: string;
  activeLang: LangCode;
  contained?: boolean;
  forceStyle?: OpeningStyle;
  onStartMusic: () => void;
  onComplete: () => void;
}

type GatePhase = 'idle' | 'opening' | 'zooming' | 'done';

export const OpeningGate: React.FC<OpeningGateProps> = ({
  theme,
  tradition,
  greetingStyle,
  headerLabel,
  backgroundArtwork,
  usesCustomBackground = false,
  brideName,
  groomName,
  formattedDate,
  activeLang,
  contained = false,
  forceStyle,
  onStartMusic,
  onComplete,
}) => {
  const style: OpeningStyle = forceStyle || theme.openingStyle;
  const isHindu = tradition === 'hindu';
  const isUniversal = greetingStyle === 'universal';
  const coverArtwork = backgroundArtwork || theme.artwork;
  const isHindi = activeLang === 'hi';
  const isUrdu = activeLang === 'ur';
  const [phase, setPhase] = useState<GatePhase>('idle');
  const [dragY, setDragY] = useState(0);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const triggeredRef = useRef(false);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerOpen = () => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    onStartMusic();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('done');
      onComplete();
      return;
    }

    setPhase('opening');

    const zoomDelay =
      style === 'heart-join'
        ? 900
        : style === 'envelope'
          ? 700
          : style === 'ribbon-gate'
            ? 850
            : style === 'auditorium'
              ? 1050
              : style === 'emerald-diamond-fold'
                ? 1100
                : style === 'sage-ribbon-lace' || style === 'blush-scallop-bow'
                  ? 1080
                  : style === 'blush-palace-arch' || style === 'crimson-rose-leather'
                    ? 1020
                    : style === 'linen-monogram-plaque'
                      ? 950
                      : 920;

    const finishDelay =
      style === 'heart-join'
        ? 1850
        : style === 'envelope'
          ? 1850
          : style === 'ribbon-gate'
            ? 1900
            : style === 'auditorium'
              ? 2050
              : style === 'emerald-diamond-fold'
                ? 2150
                : style === 'sage-ribbon-lace' || style === 'blush-scallop-bow'
                  ? 2100
                  : 2020;

    timersRef.current.push(
      window.setTimeout(() => setPhase('zooming'), zoomDelay),
      window.setTimeout(() => {
        setPhase('done');
        onComplete();
      }, finishDelay),
    );
  };

  if (phase === 'done') return null;

  const brideInitial = (brideName || 'A').trim().charAt(0).toUpperCase() || 'A';
  const groomInitial = (groomName || '').trim().charAt(0).toUpperCase();
  const monogramLabel = groomInitial ? `${brideInitial} & ${groomInitial}` : brideInitial;
  const displayCouple = groomName ? `${brideName} & ${groomName}` : brideName;

  const posClass = contained ? 'absolute inset-0' : 'fixed inset-0';
  const tapText = isHindi
    ? 'खोलने के लिए टैप करें'
    : isUrdu
      ? 'کھولنے کے لیے ٹیپ کریں'
      : 'Tap to Open';
  const joinText = isHindi
    ? 'हृदय जोड़ने के लिए टैप करें'
    : isUrdu
      ? 'دل ملانے کے لیے ٹیپ کریں'
      : 'Tap to Join & Open';
  const pullText = isHindi
    ? 'रिबन नीचे खींचें या टैप करें'
    : isUrdu
      ? 'ربن نیچے کھینچیں یا ٹیپ کریں'
      : 'Pull Ribbon Down';

  const handleRibbonPointerDown = (e: React.PointerEvent) => {
    if (triggeredRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    startYRef.current = e.clientY;
  };

  const handleRibbonPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || triggeredRef.current) return;
    const delta = Math.max(0, Math.min(110, e.clientY - startYRef.current));
    setDragY(delta);
    if (delta >= 52) {
      draggingRef.current = false;
      triggerOpen();
    }
  };

  const handleRibbonPointerUp = () => {
    if (!draggingRef.current || triggeredRef.current) return;
    draggingRef.current = false;
    if (dragY < 10 || dragY >= 36) {
      triggerOpen();
    } else {
      setDragY(0);
    }
  };

  const isOpening = phase === 'opening' || phase === 'zooming';
  const isZooming = phase === 'zooming';

  const bgFilter = usesCustomBackground
    ? isOpening
      ? 'brightness(0.95)'
      : 'brightness(0.72)'
    : theme.artFilter
      ? `${theme.artFilter} ${isOpening ? 'brightness(0.95)' : 'brightness(0.55) blur(3px)'}`
      : isOpening
        ? 'brightness(0.95)'
        : 'brightness(0.55) blur(3px)';

  return (
    <div
      className={`${posClass} z-[60] w-full h-full overflow-hidden touch-none overscroll-none select-none transition-opacity duration-500 ${
        isZooming ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        perspective: '1400px',
        backgroundColor: theme.palette.page,
        transitionDelay: isZooming ? '550ms' : '0ms',
      }}
      aria-label="Invitation opening cover"
    >
      {/* Background artwork preview behind every opening gate */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[1400ms] ease-out"
        style={{
          backgroundImage: `url("${coverArtwork}")`,
          transform: isZooming
            ? 'scale(1.18)'
            : isOpening
              ? 'scale(1.05)'
              : 'scale(1)',
          filter: bgFilter,
        }}
      />

      {/* ============================================================
          1. WAX-SEALED ENVELOPE WITH NAMES ON ENVELOPE
         ============================================================ */}
      {style === 'envelope' && (
        <div
          className="relative w-full h-full flex items-center justify-center p-4 sm:p-8"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${theme.palette.wall}dd, ${theme.palette.page}fa)`,
          }}
        >
          <div
            className="relative w-full max-w-[340px] sm:max-w-[390px] max-h-[78dvh] aspect-[3/4.1] transition-transform duration-[1100ms] ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: isZooming
                ? 'scale(1.55) translateY(-4%)'
                : 'scale(1) translateY(0)',
            }}
          >
            {/* Inner rising card */}
            <div
              className="absolute inset-x-4 top-6 bottom-6 rounded-xl shadow-2xl flex flex-col items-center justify-center text-center px-6 border transition-all duration-[950ms] ease-out"
              style={{
                background: 'linear-gradient(160deg, #fbf7ec, #efe3ca)',
                borderColor: theme.palette.accent,
                color: '#233422',
                transform: isZooming
                  ? 'translateY(-14%) scale(1.06)'
                  : isOpening
                    ? 'translateY(-26%)'
                    : 'translateY(8%)',
                opacity: isOpening ? 1 : 0,
                zIndex: 2,
              }}
            >
              <span
                className="text-[11px] uppercase tracking-[0.22em] font-playfair font-semibold"
                style={{ color: '#8a6b35' }}
              >
                {headerLabel
                  ? headerLabel
                  : isUniversal
                    ? 'Cordially Invites You'
                    : isHindu
                      ? HINDU_MANTRA_SANSKRIT
                      : 'Bismillah-ir-Rahman-ir-Rahim'}
              </span>
              <div
                className="w-24 h-px my-3"
                style={{ backgroundColor: theme.palette.accent }}
              />
              <p className="font-script text-4xl sm:text-5xl leading-tight">
                {brideName}
              </p>
              <p
                className="font-script text-2xl my-1"
                style={{ color: '#8a6b35' }}
              >
                &amp;
              </p>
              <p className="font-script text-4xl sm:text-5xl leading-tight">
                {groomName}
              </p>
              <p className="mt-3 text-xs tracking-[0.16em] uppercase font-playfair text-[#5b533e]">
                {formattedDate}
              </p>
            </div>

            {/* Envelope back & pocket */}
            <div
              className="absolute inset-0 rounded-2xl overflow-hidden shadow-[0_28px_65px_rgba(0,0,0,0.65)] border"
              style={{
                background: `linear-gradient(165deg, ${theme.palette.wall} 0%, ${theme.palette.page} 100%)`,
                borderColor: `${theme.palette.head}75`,
                zIndex: 3,
              }}
            >
              <div
                className="absolute inset-3 rounded-xl border pointer-events-none"
                style={{ borderColor: `${theme.palette.head}4d` }}
              />

              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 400 540"
                preserveAspectRatio="none"
              >
                <polygon
                  points="0,150 200,320 0,540"
                  fill={theme.palette.page}
                  opacity="0.58"
                />
                <polygon
                  points="400,150 200,320 400,540"
                  fill={theme.palette.page}
                  opacity="0.72"
                />
                <polygon
                  points="0,540 200,305 400,540"
                  fill={theme.palette.wall}
                  stroke={theme.palette.accent}
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Couple's exact names printed cleanly on the front of the envelope */}
              <div className="absolute inset-x-6 bottom-8 flex flex-col items-center text-center pointer-events-none z-10">
                <span
                  className="text-[10px] uppercase tracking-[0.24em] font-playfair"
                  style={{ color: theme.palette.head }}
                >
                  {headerLabel
                    ? headerLabel
                    : isUniversal
                      ? 'Royal Invitation'
                      : isHindi
                        ? isHindu
                          ? '🙏 नमस्ते · शुभ विवाह निमंत्रण'
                          : 'दावत-ए-निकाह व वलीमा'
                        : isUrdu
                          ? isHindu
                            ? 'نمسکار · شبھ ویواہ'
                            : 'دعوتِ ولیمہ و نکاح'
                          : isHindu
                            ? '🙏 Namaste · Shubh Vivah'
                            : 'Wedding Invitation'}
                </span>
                <h2
                  className="mt-2 font-script text-4xl sm:text-5xl leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                  style={{ color: '#fbf5e4' }}
                >
                  {brideName}{' '}
                  <span style={{ color: theme.palette.head }}>&amp;</span>{' '}
                  {groomName}
                </h2>
                <p
                  className="mt-2 text-xs tracking-[0.18em] uppercase font-playfair"
                  style={{ color: 'rgba(244, 239, 220, 0.85)' }}
                >
                  {formattedDate}
                </p>
              </div>
            </div>

            {/* Top triangular envelope flap (rotates open in 3D) */}
            <div
              className="absolute inset-x-0 top-0 h-[55%] origin-top transition-transform duration-[950ms] ease-in-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: isOpening ? 'rotateX(175deg)' : 'rotateX(0deg)',
                zIndex: isOpening ? 1 : 4,
              }}
            >
              <svg
                className="w-full h-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)]"
                viewBox="0 0 400 300"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="envFlapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={theme.palette.wall} />
                    <stop offset="100%" stopColor={theme.palette.page} />
                  </linearGradient>
                </defs>
                <path
                  d="M 0,16 Q 0,0 16,0 L 384,0 Q 400,0 400,16 L 200,285 Z"
                  fill="url(#envFlapGrad)"
                  stroke={theme.palette.accent}
                  strokeWidth="1.6"
                  strokeOpacity="0.7"
                />
              </svg>

              <div className="absolute inset-x-4 top-8 text-center pointer-events-none">
                <p
                  className="text-[10px] tracking-[0.28em] uppercase font-playfair"
                  style={{ color: theme.palette.head }}
                >
                  {headerLabel
                    ? headerLabel
                    : isUniversal
                      ? 'Cordially Invites You'
                      : isHindu
                        ? HINDU_MANTRA_SANSKRIT
                        : 'Cordially Invites You'}
                </p>
                <p
                  className="mt-1 font-display italic text-lg"
                  style={{ color: '#f7f0dc' }}
                >
                  {brideName} &amp; {groomName}
                </p>
              </div>
            </div>

            {/* Wax Seal Button on the Envelope Tip */}
            <button
              type="button"
              onClick={triggerOpen}
              className={`absolute left-1/2 top-[51%] -translate-x-1/2 -translate-y-1/2 z-20 w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-[0_12px_28px_rgba(0,0,0,0.55)] transition-all duration-500 cursor-pointer animate-seal-glow focus-visible:outline-2 focus-visible:outline-amber-200 ${
                isOpening ? 'scale-125 opacity-0 pointer-events-none' : 'hover:scale-105'
              }`}
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #f7e3a8 0%, #c89f50 55%, #8f6b29 100%)',
                border: '3px solid #fdf2cf',
                color: '#2a1d0b',
              }}
              aria-label="Open wedding envelope"
            >
              <span className="font-script text-2xl leading-none">
                {brideName.charAt(0)}&amp;{groomName.charAt(0)}
              </span>
              <span className="mt-1 text-[9px] font-playfair font-bold uppercase tracking-[0.12em]">
                {tapText}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          2. SPLIT-HEART JOIN & FULL-SCREEN ZOOM
         ============================================================ */}
      {style === 'heart-join' && (
        <div
          className="relative w-full h-full flex flex-col items-center justify-center p-6"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${theme.palette.wall}e6, ${theme.palette.page}fa)`,
          }}
        >
          <div
            className="absolute w-80 h-80 rounded-full blur-3xl transition-opacity duration-700 pointer-events-none"
            style={{
              background: `${theme.palette.head}44`,
              opacity: isOpening ? 0.95 : 0.45,
            }}
          />

          <p
            className={`mb-6 font-playfair text-xs tracking-[0.24em] uppercase transition-opacity duration-500 ${
              isOpening ? 'opacity-0' : 'opacity-90'
            }`}
            style={{ color: theme.palette.head }}
          >
            {headerLabel
              ? headerLabel
              : isUniversal
                ? 'Warm Invitation'
                : isHindu
                  ? isHindi
                    ? '🙏 नमस्ते · ' + HINDU_MANTRA_SANSKRIT
                    : '🙏 Namaste · ' + HINDU_MANTRA_SANSKRIT
                  : 'Two Hearts · One Forever'}
          </p>

          <button
            type="button"
            onClick={triggerOpen}
            className="relative w-[min(300px,84vw)] h-[min(270px,74vw)] flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-200"
            style={{
              transform: isZooming ? 'scale(15)' : isOpening ? 'scale(1.12)' : 'scale(1)',
              transition: isZooming
                ? 'transform 950ms cubic-bezier(0.5, 0, 0.2, 1)'
                : 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            aria-label="Join the two heart halves and open invitation"
          >
            <svg
              viewBox="0 0 150 260"
              className="w-[140px] h-[242px] overflow-visible transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-[0_14px_26px_rgba(0,0,0,0.45)]"
              style={{
                transform: isOpening
                  ? 'translateX(1px) rotate(0deg)'
                  : 'translateX(-30px) rotate(-5deg)',
              }}
            >
              <defs>
                <linearGradient id="leftHeartGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={theme.palette.head} />
                  <stop offset="55%" stopColor={theme.palette.accent} />
                  <stop offset="100%" stopColor={theme.palette.btn} />
                </linearGradient>
              </defs>
              <path
                d="M150,248 C150,248 16,158 16,74 C16,28 52,2 86,2 C115,2 138,18 150,42 Z"
                fill="url(#leftHeartGrad)"
                stroke="#fde7d4"
                strokeWidth="2.5"
              />
              <text
                x="84"
                y="112"
                textAnchor="middle"
                fill="#fffaf4"
                className="font-script"
                style={{ fontSize: '30px' }}
              >
                {brideName}
              </text>
            </svg>

            <svg
              viewBox="0 0 150 260"
              className="w-[140px] h-[242px] overflow-visible transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-[0_14px_26px_rgba(0,0,0,0.45)]"
              style={{
                transform: isOpening
                  ? 'translateX(-1px) rotate(0deg)'
                  : 'translateX(30px) rotate(5deg)',
              }}
            >
              <defs>
                <linearGradient id="rightHeartGrad" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.palette.head} />
                  <stop offset="55%" stopColor={theme.palette.accent} />
                  <stop offset="100%" stopColor={theme.palette.btn} />
                </linearGradient>
              </defs>
              <path
                d="M0,42 C12,18 35,2 64,2 C98,2 134,28 134,74 C134,158 0,248 0,248 Z"
                fill="url(#rightHeartGrad)"
                stroke="#fde7d4"
                strokeWidth="2.5"
              />
              <text
                x="66"
                y="112"
                textAnchor="middle"
                fill="#fffaf4"
                className="font-script"
                style={{ fontSize: '30px' }}
              >
                {groomName}
              </text>
            </svg>

            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-500"
              style={{ opacity: isOpening ? 1 : 0 }}
            >
              <div className="w-24 h-24 rounded-full bg-amber-100/35 blur-xl" />
            </div>
          </button>

          <button
            type="button"
            onClick={triggerOpen}
            className={`mt-6 px-7 py-3 rounded-full border text-xs font-playfair font-bold uppercase tracking-[0.2em] transition-all duration-500 cursor-pointer ${
              isOpening
                ? 'opacity-0 scale-90 pointer-events-none'
                : 'opacity-100 hover:scale-105'
            }`}
            style={{
              borderColor: `${theme.palette.head}b0`,
              backgroundColor: 'rgba(255, 245, 240, 0.14)',
              color: '#fdf3ea',
            }}
          >
            {joinText}
          </button>
        </div>
      )}

      {/* ============================================================
          3. LASER-CUT FILIGREE DOUBLE GATE & ZOOM IN
         ============================================================ */}
      {style === 'laser-gate' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            transform: isZooming ? 'scale(1.48)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: theme.palette.page,
          }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000"
            style={{
              backgroundImage: `url("${coverArtwork}")`,
              filter: usesCustomBackground
                ? isOpening
                  ? 'brightness(1.02)'
                  : 'brightness(0.88)'
                : theme.artFilter
                  ? `${theme.artFilter} ${isOpening ? 'brightness(1.05)' : 'brightness(0.85)'}`
                  : isOpening
                    ? 'brightness(1.05)'
                    : 'brightness(0.85)',
            }}
          />
          <div
            className="absolute inset-0 transition-opacity duration-700 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255,244,218,0.42), rgba(16,24,40,0.4))',
              opacity: isOpening ? 0.15 : 0.75,
            }}
          />

          <div
            className="absolute top-0 bottom-0 left-0 w-1/2 origin-left transition-transform duration-[1100ms] ease-[cubic-bezier(0.55,0.05,0.2,1)]"
            style={{
              transform: isOpening ? 'rotateY(-108deg)' : 'rotateY(0deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            <LaserCutGateHalf side="left" gateColor={theme.palette.wall} accentColor={theme.palette.accent} />
          </div>

          <div
            className="absolute top-0 bottom-0 right-0 w-1/2 origin-right transition-transform duration-[1100ms] ease-[cubic-bezier(0.55,0.05,0.2,1)]"
            style={{
              transform: isOpening ? 'rotateY(108deg)' : 'rotateY(0deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            <LaserCutGateHalf side="right" gateColor={theme.palette.wall} accentColor={theme.palette.accent} />
          </div>

          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-20 px-7 py-6 rounded-[48px] flex flex-col items-center text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-all duration-500 cursor-pointer animate-seal-glow ${
              isOpening
                ? 'scale-125 opacity-0 pointer-events-none'
                : 'hover:scale-105'
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 25%, #fdf7e6 0%, #eadbb8 78%, #d6c090 100%)',
              border: `2px solid ${theme.palette.accent}`,
              boxShadow: `inset 0 0 0 5px #f9f2df, inset 0 0 0 6px ${theme.palette.accent}, 0 24px 60px rgba(0,0,0,0.6)`,
              color: '#18243d',
            }}
            aria-label="Open laser-cut gate"
          >
            <span className="text-[10px] font-playfair font-bold uppercase tracking-[0.2em] text-[#7a5d22]">
              {headerLabel
                ? headerLabel
                : isUniversal
                  ? theme.name
                  : isHindu
                    ? '🙏 Namaste · शुभ विवाह'
                    : theme.name}
            </span>
            <span className="mt-1 font-script text-3xl leading-none">
              {groomName ? `${brideName} & ${groomName}` : brideName}
            </span>
            <span
              className="mt-2.5 px-4 py-1.5 rounded-full text-[10px] font-playfair font-bold uppercase tracking-[0.16em] text-[#f4e5be]"
              style={{ backgroundColor: theme.palette.page }}
            >
              {tapText}
            </span>
          </button>
        </div>
      )}

      {/* ============================================================
          4. GRAND AUDITORIUM / MANDIR DARSHAN VELVET CURTAINS + TOP PELMET
         ============================================================ */}
      {style === 'auditorium' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            transform: isZooming ? 'scale(1.24)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: theme.palette.page,
          }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url("${coverArtwork}")`,
              filter: usesCustomBackground ? 'none' : theme.artFilter,
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255,232,175,0.22) 0%, rgba(25,8,6,0.58) 72%)',
              opacity: isOpening ? 0.5 : 0.85,
            }}
          />

          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[85%] h-[75%] pointer-events-none"
            style={{
              background:
                'conic-gradient(from 165deg at 50% 0%, transparent 0deg, rgba(255, 224, 150, 0.22) 15deg, transparent 32deg)',
            }}
          />

          <div
            className="absolute top-0 bottom-0 left-0 w-[52%] origin-left transition-transform duration-[1300ms] ease-[cubic-bezier(0.6,0,0.2,1)] shadow-[12px_0_38px_rgba(0,0,0,0.7)]"
            style={{
              transform: isOpening
                ? 'translateX(-88%) scaleX(0.58)'
                : 'translateX(0%) scaleX(1)',
              background: `repeating-linear-gradient(90deg, ${theme.palette.page} 0px, ${theme.palette.wall} 18px, ${theme.palette.btn} 34px, ${theme.palette.page} 48px)`,
              borderRight: `4px solid ${theme.palette.head}`,
            }}
          >
            <div
              className="absolute top-0 bottom-0 right-1.5 w-3 opacity-85"
              style={{
                background:
                  'repeating-linear-gradient(180deg, #f3d78a 0 8px, #9d6f29 8px 16px)',
              }}
            />
          </div>

          <div
            className="absolute top-0 bottom-0 right-0 w-[52%] origin-right transition-transform duration-[1300ms] ease-[cubic-bezier(0.6,0,0.2,1)] shadow-[-12px_0_38px_rgba(0,0,0,0.7)]"
            style={{
              transform: isOpening
                ? 'translateX(88%) scaleX(0.58)'
                : 'translateX(0%) scaleX(1)',
              background: `repeating-linear-gradient(90deg, ${theme.palette.page} 0px, ${theme.palette.btn} 14px, ${theme.palette.wall} 30px, ${theme.palette.page} 48px)`,
              borderLeft: `4px solid ${theme.palette.head}`,
            }}
          >
            <div
              className="absolute top-0 bottom-0 left-1.5 w-3 opacity-85"
              style={{
                background:
                  'repeating-linear-gradient(180deg, #f3d78a 0 8px, #9d6f29 8px 16px)',
              }}
            />
          </div>

          {/* Top Auditorium Pelmet / Valance */}
          <div
            className="absolute top-0 inset-x-0 z-20 pointer-events-none transition-transform duration-[1000ms] ease-in-out"
            style={{
              transform: isZooming ? 'translateY(-100%)' : 'translateY(0)',
            }}
          >
            <svg
              viewBox="0 0 800 128"
              preserveAspectRatio="none"
              className="w-full h-24 sm:h-28 drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)]"
            >
              <defs>
                <linearGradient id="valanceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.palette.page} />
                  <stop offset="70%" stopColor={theme.palette.wall} />
                  <stop offset="100%" stopColor={theme.palette.page} />
                </linearGradient>
              </defs>
              <path
                d="M0,0 L800,0 L800,72 Q700,118 600,72 Q500,118 400,72 Q300,118 200,72 Q100,118 0,72 Z"
                fill="url(#valanceGrad)"
                stroke="#e2bc6b"
                strokeWidth="3"
              />
              {[50, 150, 250, 350, 450, 550, 650, 750].map((cx) => (
                <circle key={cx} cx={cx} cy={95} r="5" fill="#f1d385" />
              ))}
              <path
                d="M350,0 L450,0 L432,48 Q400,66 368,48 Z"
                fill={theme.palette.page}
                stroke="#f1d385"
                strokeWidth="2"
              />
            </svg>
          </div>

          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-30 w-48 h-48 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center text-center px-4 sm:px-5 shadow-[0_24px_55px_rgba(0,0,0,0.68)] transition-all duration-500 cursor-pointer animate-seal-glow ${
              isOpening
                ? 'scale-125 opacity-0 pointer-events-none'
                : 'hover:scale-105'
            }`}
            style={{
              background:
                'radial-gradient(circle at 40% 30%, #fcf4df, #ead5a7 72%, #d0b273 100%)',
              border: `3px solid ${theme.palette.accent}`,
              boxShadow: `inset 0 0 0 7px #f7ecd2, inset 0 0 0 8px ${theme.palette.accent}, 0 24px 55px rgba(0,0,0,0.65)`,
              color: '#3a1811',
            }}
            aria-label="Open auditorium wedding curtains"
          >
            <span className="text-[10px] font-playfair font-bold uppercase tracking-[0.18em] text-[#8a4b2b]">
              {headerLabel
                ? headerLabel
                : isUniversal
                  ? theme.name
                  : isHindu
                    ? '🙏 Namaste · ' + HINDU_MANTRA_SANSKRIT
                    : theme.name}
            </span>
            <span className="mt-1 font-script text-3xl leading-tight">
              {brideName} &amp; {groomName}
            </span>
            <span
              className="mt-3 px-4 py-1.5 rounded-full text-[10px] font-playfair font-bold uppercase tracking-[0.16em] text-[#fbe9c1]"
              style={{ backgroundColor: theme.palette.btn }}
            >
              {tapText}
            </span>
          </button>
        </div>
      )}

      {/* ============================================================
          5. RIBBON-PULL GATEFOLD ENVELOPE DROP & ZOOM
         ============================================================ */}
      {style === 'ribbon-gate' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            transform: isZooming ? 'scale(1.42)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: theme.palette.page,
          }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url("${coverArtwork}")`,
              filter: usesCustomBackground ? 'none' : theme.artFilter,
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-700"
            style={{
              background: 'rgba(28, 42, 29, 0.25)',
              opacity: isOpening ? 0 : 0.75,
            }}
          />

          <div
            className="absolute top-0 bottom-0 left-0 w-1/2 origin-left transition-transform duration-[1000ms] ease-[cubic-bezier(0.55,0.05,0.2,1)] shadow-[8px_0_30px_rgba(0,0,0,0.3)]"
            style={{
              transform: isOpening ? 'rotateY(-104deg)' : 'rotateY(0deg)',
              transitionDelay: isOpening ? '260ms' : '0ms',
              background:
                'linear-gradient(135deg, #f7f3e7 0%, #ebe3cd 60%, #dfd4b8 100%)',
              borderRight: `2px solid ${theme.palette.accent}`,
            }}
          >
            <div className="absolute inset-4 border border-[#c8b27c]/45 pointer-events-none" />
          </div>

          <div
            className="absolute top-0 bottom-0 right-0 w-1/2 origin-right transition-transform duration-[1000ms] ease-[cubic-bezier(0.55,0.05,0.2,1)] shadow-[-8px_0_30px_rgba(0,0,0,0.3)]"
            style={{
              transform: isOpening ? 'rotateY(104deg)' : 'rotateY(0deg)',
              transitionDelay: isOpening ? '260ms' : '0ms',
              background:
                'linear-gradient(225deg, #f7f3e7 0%, #ebe3cd 60%, #dfd4b8 100%)',
              borderLeft: `2px solid ${theme.palette.accent}`,
            }}
          >
            <div className="absolute inset-4 border border-[#c8b27c]/45 pointer-events-none" />
          </div>

          <div
            className={`absolute top-[22%] inset-x-6 text-center pointer-events-none transition-all duration-500 z-10 ${
              isOpening ? 'opacity-0 -translate-y-4' : 'opacity-100'
            }`}
            style={{ color: '#2b3e2d' }}
          >
            <p className="text-[10px] font-playfair font-bold uppercase tracking-[0.22em] text-[#7a6b45]">
              {headerLabel
                ? headerLabel
                : isUniversal
                  ? theme.name
                  : isHindu
                    ? '🙏 Namaste · ' + HINDU_MANTRA_SANSKRIT
                    : theme.name}
            </p>
            <h2 className="mt-2 font-script text-4xl sm:text-5xl">
              {brideName} &amp; {groomName}
            </h2>
          </div>

          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
            style={{
              transform: isOpening
                ? 'translateY(115vh) rotate(10deg)'
                : `translateY(calc(-50% + ${dragY}px))`,
              opacity: isOpening ? 0 : 1,
              transition: isOpening
                ? 'transform 900ms cubic-bezier(0.55, 0, 0.85, 0.6), opacity 750ms ease 200ms'
                : dragY > 0
                  ? 'none'
                  : 'transform 250ms ease-out',
            }}
          >
            <div
              className="w-full h-11 shadow-[0_6px_18px_rgba(30,45,30,0.3)] flex items-center justify-center relative"
              style={{
                background: `linear-gradient(180deg, ${theme.palette.btn} 0%, ${theme.palette.wall} 100%)`,
                borderTop: '1px solid rgba(242, 224, 173, 0.7)',
                borderBottom: '1px solid rgba(242, 224, 173, 0.7)',
              }}
            >
              <div className="relative flex items-center justify-center">
                <div
                  className="w-16 h-9 rounded-full -mr-3 border border-amber-200/50 shadow-inner"
                  style={{
                    backgroundColor: theme.palette.btn,
                    transform: 'rotate(-14deg)',
                  }}
                />
                <div
                  className="w-8 h-8 rounded-full z-10 border-2 border-amber-200/80 shadow-md"
                  style={{ backgroundColor: theme.palette.wall }}
                />
                <div
                  className="w-16 h-9 rounded-full -ml-3 border border-amber-200/50 shadow-inner"
                  style={{
                    backgroundColor: theme.palette.btn,
                    transform: 'rotate(14deg)',
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              onPointerDown={handleRibbonPointerDown}
              onPointerMove={handleRibbonPointerMove}
              onPointerUp={handleRibbonPointerUp}
              onPointerCancel={() => {
                draggingRef.current = false;
                setDragY(0);
              }}
              className="group relative flex flex-col items-center cursor-grab active:cursor-grabbing touch-none focus-visible:outline-2 focus-visible:outline-emerald-700"
              aria-label="Pull ribbon down to open invitation"
            >
              <div
                className="w-7 h-20 shadow-md transition-all"
                style={{
                  height: `${80 + dragY * 0.45}px`,
                  background: `linear-gradient(90deg, ${theme.palette.wall}, ${theme.palette.btn}, ${theme.palette.wall})`,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)',
                }}
              />
              <div
                className="mt-2 px-5 py-2.5 rounded-full shadow-[0_10px_24px_rgba(0,0,0,0.28)] border flex items-center gap-2 animate-soft-float"
                style={{
                  background:
                    'linear-gradient(135deg, #fbf7ec, #eadec1)',
                  borderColor: theme.palette.accent,
                  color: '#253827',
                }}
              >
                <span className="text-[11px] font-playfair font-bold uppercase tracking-[0.16em]">
                  {pullText}
                </span>
                <span aria-hidden="true" className="text-sm font-bold">
                  ↓
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          6. GRAND IVORY FLORAL PALACE DOORS — 3D Outward Swing + Gold Light Burst
         ============================================================ */}
      {style === 'palace-ivory-doors' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1600px',
            transform: isZooming ? 'scale(1.42)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#1f1812',
          }}
        >
          {/* Radiant golden palace glow pouring from center seam on open */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-[900ms]"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(255,244,200,0.88) 0%, rgba(242,205,130,0.42) 32%, rgba(30,20,12,0.12) 72%)',
              opacity: isOpening ? 0.92 : 0.08,
            }}
          />

          {/* Left carved ivory palace door (swings outward left in 3D) */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 origin-left will-change-transform shadow-[10px_0_40px_rgba(0,0,0,0.48)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.ivoryPalace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(-112deg)' : 'rotateY(0deg)',
              transition: 'transform 1180ms cubic-bezier(0.42, 0.04, 0.2, 1)',
              borderRight: '1px solid rgba(236, 200, 128, 0.7)',
            }}
          />

          {/* Right carved ivory palace door (swings outward right in 3D) */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 origin-right will-change-transform shadow-[-10px_0_40px_rgba(0,0,0,0.48)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.ivoryPalace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(112deg)' : 'rotateY(0deg)',
              transition: 'transform 1180ms cubic-bezier(0.42, 0.04, 0.2, 1)',
              borderLeft: '1px solid rgba(236, 200, 128, 0.7)',
            }}
          />

          {/* Subtle golden floating petal specks emerging on open */}
          {isOpening && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-56 h-56 rounded-full bg-amber-100/55 blur-3xl animate-ping" />
            </div>
          )}

          {/* Circular Gold Palace Medallion */}
          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-30 w-44 h-44 sm:w-52 sm:h-52 rounded-full flex flex-col items-center justify-center text-center px-5 cursor-pointer transition-all duration-500 animate-seal-glow focus-visible:outline-2 focus-visible:outline-amber-200 ${
              isOpening ? 'scale-125 opacity-0 pointer-events-none' : 'hover:scale-105'
            }`}
            style={{
              background:
                'radial-gradient(circle at 38% 28%, #fffaf0 0%, #f1dfb7 70%, #d4b068 100%)',
              border: '3px solid #d4af5f',
              boxShadow:
                'inset 0 0 0 5px #fcf6e8, inset 0 0 0 6px #c89d46, 0 24px 60px rgba(32,18,6,0.58)',
              color: '#3b2814',
            }}
            aria-label="Open grand ivory palace doors"
          >
            <span className="text-[9px] font-playfair font-bold uppercase tracking-[0.22em] text-[#8d6728]">
              {headerLabel || (isUniversal ? 'Royal Invitation' : isHindu ? 'Shubh Vivah' : 'Wedding Invitation')}
            </span>
            <span className="mt-1 font-script text-3xl leading-tight">{displayCouple}</span>
            <span className="mt-2.5 px-4 py-1 rounded-full bg-[#3b2814] text-[#fae7bd] text-[9px] font-playfair font-bold uppercase tracking-[0.18em]">
              {tapText}
            </span>
          </button>
        </div>
      )}

      {/* ============================================================
          7. CRIMSON EMBOSSED ROSE LEATHER — Heavy Slide + Depth Tilt + Rose Wax Seal
         ============================================================ */}
      {style === 'crimson-rose-leather' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1400px',
            transform: isZooming ? 'scale(1.36)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#22060c',
          }}
        >
          {/* Warm ruby inner light behind heavy leather seam */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255,212,135,0.45) 0%, rgba(120,18,34,0.28) 45%, rgba(22,4,8,0.12) 85%)',
              opacity: isOpening ? 0.85 : 0.18,
            }}
          />

          {/* Left embossed crimson rose leather door — slides left with slight heavy tilt */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 will-change-transform shadow-[14px_0_45px_rgba(0,0,0,0.72)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.crimsonRose}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening
                ? 'translateX(-104%) rotateY(-14deg)'
                : 'translateX(0%) rotateY(0deg)',
              transition: 'transform 1120ms cubic-bezier(0.62, 0.02, 0.2, 1) 180ms',
              borderRight: '2px solid #d5ab5a',
            }}
          />

          {/* Right embossed crimson rose leather door — slides right with slight heavy tilt */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 will-change-transform shadow-[-14px_0_45px_rgba(0,0,0,0.72)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.crimsonRose}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening
                ? 'translateX(104%) rotateY(14deg)'
                : 'translateX(0%) rotateY(0deg)',
              transition: 'transform 1120ms cubic-bezier(0.62, 0.02, 0.2, 1) 180ms',
              borderLeft: '2px solid #d5ab5a',
            }}
          />

          {/* Antique Gold Rose Wax Seal Button */}
          <div
            className={`relative z-30 flex flex-col items-center transition-all duration-500 ${
              isOpening ? 'opacity-0 scale-125 rotate-12 pointer-events-none' : 'opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={triggerOpen}
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center cursor-pointer animate-seal-glow hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-amber-200"
              style={{
                background:
                  'radial-gradient(circle at 32% 28%, #f7e09f 0%, #c99d45 55%, #7c5617 100%)',
                border: '3px solid #f7e3ab',
                boxShadow:
                  'inset 0 2px 8px rgba(255,250,225,0.6), inset 0 -4px 10px rgba(66,38,8,0.65), 0 18px 42px rgba(0,0,0,0.72)',
                color: '#2d1a07',
              }}
              aria-label="Break wax seal and open crimson rose doors"
            >
              <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none" stroke="#3c2308" strokeWidth="1.6" aria-hidden="true">
                <circle cx="20" cy="14" r="5" />
                <path d="M16 14c1-3 7-3 8 0M14 13c0 5 4 8 6 8s6-3 6-8M20 21v12M20 27l-5-3M20 27l5-3" strokeLinecap="round" />
              </svg>
              <span className="text-[9px] font-playfair font-bold uppercase tracking-[0.14em] mt-0.5">
                {monogramLabel}
              </span>
            </button>
            <p className="mt-4 px-4 py-1.5 rounded-full bg-black/55 border border-[#e3be6f]/60 text-[10px] font-playfair font-bold uppercase tracking-[0.2em] text-[#f8e1a6]">
              {tapText}
            </p>
          </div>
        </div>
      )}

      {/* ============================================================
          8. SAGE LACE RIBBON FOLIO — Satin Ribbon Unties + Outward Lace Book Fold
         ============================================================ */}
      {style === 'sage-ribbon-lace' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1500px',
            transform: isZooming ? 'scale(1.38)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#1d281f',
          }}
        >
          {/* Left sage embossed lace folio panel */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 origin-left will-change-transform shadow-[10px_0_32px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.sageLace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(-108deg)' : 'rotateY(0deg)',
              transition: 'transform 1080ms cubic-bezier(0.5, 0.04, 0.2, 1) 280ms',
              borderRight: '1.5px solid #c9b27c',
            }}
          />

          {/* Right sage embossed lace folio panel */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 origin-right will-change-transform shadow-[-10px_0_32px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.sageLace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(108deg)' : 'rotateY(0deg)',
              transition: 'transform 1080ms cubic-bezier(0.5, 0.04, 0.2, 1) 280ms',
              borderLeft: '1.5px solid #c9b27c',
            }}
          />

          {/* Left horizontal sage satin ribbon (unties & slides left) */}
          <div
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 h-11 w-[51%] z-10 pointer-events-none shadow-[0_6px_18px_rgba(24,38,24,0.32)]"
            style={{
              background:
                'linear-gradient(180deg, #c2cfa9 0%, #8fa37c 42%, #6e835c 70%, #a5b791 100%)',
              borderTop: '1px solid rgba(255,250,235,0.65)',
              borderBottom: '1px solid rgba(64,82,52,0.4)',
              transform: isOpening ? 'translate(-105%, -50%)' : 'translate(0%, -50%)',
              transition: 'transform 680ms cubic-bezier(0.55, 0, 0.25, 1)',
            }}
          />

          {/* Right horizontal sage satin ribbon (unties & slides right) */}
          <div
            aria-hidden="true"
            className="absolute right-0 top-1/2 -translate-y-1/2 h-11 w-[51%] z-10 pointer-events-none shadow-[0_6px_18px_rgba(24,38,24,0.32)]"
            style={{
              background:
                'linear-gradient(180deg, #c2cfa9 0%, #8fa37c 42%, #6e835c 70%, #a5b791 100%)',
              borderTop: '1px solid rgba(255,250,235,0.65)',
              borderBottom: '1px solid rgba(64,82,52,0.4)',
              transform: isOpening ? 'translate(105%, -50%)' : 'translate(0%, -50%)',
              transition: 'transform 680ms cubic-bezier(0.55, 0, 0.25, 1)',
            }}
          />

          {/* Center Sage Botanical Wax Seal Button */}
          <div
            className={`relative z-20 flex flex-col items-center transition-all duration-500 ${
              isOpening ? 'opacity-0 scale-125 pointer-events-none' : 'opacity-100'
            }`}
          >
            <p className="mb-3 px-3.5 py-1 rounded-full bg-[#243222]/75 text-[#f4eedc] text-[10px] font-playfair font-bold uppercase tracking-[0.2em] backdrop-blur-sm">
              {displayCouple}
            </p>
            <button
              type="button"
              onClick={triggerOpen}
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center cursor-pointer animate-seal-glow hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-amber-200"
              style={{
                background:
                  'radial-gradient(circle at 35% 28%, #ced8ba 0%, #8a9c72 58%, #5b6d47 100%)',
                border: '3px solid #f0ead4',
                boxShadow:
                  'inset 0 2px 8px rgba(255,255,245,0.45), inset 0 -4px 10px rgba(34,46,24,0.6), 0 18px 36px rgba(18,28,16,0.48)',
                color: '#faf6e8',
              }}
              aria-label="Untie sage ribbon and open lace doors"
            >
              <span className="font-script text-3xl leading-none drop-shadow-sm">{monogramLabel}</span>
              <span className="mt-1 text-[8px] font-playfair font-bold uppercase tracking-[0.14em]">
                {tapText}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          9. BLUSH SCALLOPED WAVY GATEFOLD — Curved Seam + Burgundy Velvet Bow Drop
         ============================================================ */}
      {style === 'blush-scallop-bow' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1500px',
            transform: isZooming ? 'scale(1.4)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#2d141c',
          }}
        >
          {/* Left blush floral panel with scalloped wavy inner edge */}
          <div
            className="absolute inset-y-0 left-0 w-[56%] origin-left will-change-transform drop-shadow-[8px_0_24px_rgba(62,22,30,0.28)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.blushScallop}")`,
              backgroundSize: '178.5% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              clipPath:
                'polygon(0 0, 88% 0, 96% 8%, 88% 16%, 98% 25%, 88% 34%, 97% 43%, 88% 50%, 97% 57%, 88% 66%, 98% 75%, 88% 84%, 96% 92%, 88% 100%, 0 100%)',
              transform: isOpening ? 'rotateY(-106deg)' : 'rotateY(0deg)',
              transition: 'transform 1080ms cubic-bezier(0.52, 0.04, 0.2, 1) 240ms',
            }}
          />

          {/* Right blush floral panel with matching wavy scalloped inner edge */}
          <div
            className="absolute inset-y-0 right-0 w-[56%] origin-right will-change-transform drop-shadow-[-8px_0_24px_rgba(62,22,30,0.28)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.blushScallop}")`,
              backgroundSize: '178.5% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              clipPath:
                'polygon(100% 0, 12% 0, 4% 8%, 12% 16%, 2% 25%, 12% 34%, 3% 43%, 12% 50%, 3% 57%, 12% 66%, 2% 75%, 12% 84%, 4% 92%, 12% 100%, 100% 100%)',
              transform: isOpening ? 'rotateY(106deg)' : 'rotateY(0deg)',
              transition: 'transform 1080ms cubic-bezier(0.52, 0.04, 0.2, 1) 360ms',
            }}
          />

          {/* Deep Burgundy Satin Ribbon & Bow (drops downward when opened) */}
          <div
            className="absolute inset-x-0 top-1/2 z-20 flex flex-col items-center pointer-events-none"
            style={{
              transform: isOpening
                ? 'translateY(88vh) rotate(6deg)'
                : 'translateY(-50%)',
              opacity: isOpening ? 0 : 1,
              transition: isOpening
                ? 'transform 880ms cubic-bezier(0.55, 0, 0.85, 0.6), opacity 600ms ease 240ms'
                : 'transform 260ms ease',
            }}
          >
            <div
              className="w-full h-11 shadow-[0_8px_22px_rgba(48,12,20,0.42)]"
              style={{
                background:
                  'linear-gradient(180deg, #8e2438 0%, #5c1020 48%, #3c0813 100%)',
                borderTop: '1px solid rgba(255,220,215,0.45)',
                borderBottom: '1px solid rgba(28,4,10,0.6)',
              }}
            />
            {/* Sculpted burgundy bow tails */}
            <div className="flex items-start justify-center -mt-3 gap-6">
              <div
                className="w-9 h-24 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #7d1b2d, #480b18)',
                  transform: 'rotate(20deg)',
                  clipPath: 'polygon(0 0, 100% 0, 82% 100%, 42% 86%, 0 100%)',
                }}
              />
              <div
                className="w-9 h-24 shadow-lg"
                style={{
                  background: 'linear-gradient(225deg, #7d1b2d, #480b18)',
                  transform: 'rotate(-20deg)',
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 58% 86%, 18% 100%)',
                }}
              />
            </div>
          </div>

          {/* Center Burgundy Wax Seal Interactive Button */}
          <div
            className={`relative z-30 flex flex-col items-center transition-all duration-500 ${
              isOpening ? 'opacity-0 translate-y-24 pointer-events-none' : 'opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={triggerOpen}
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center cursor-pointer animate-seal-glow hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-rose-200"
              style={{
                background:
                  'radial-gradient(circle at 35% 28%, #9b263d 0%, #611222 60%, #3b0812 100%)',
                border: '3px solid #f0cfd4',
                boxShadow:
                  'inset 0 2px 8px rgba(255,210,220,0.35), inset 0 -4px 10px rgba(22,2,8,0.7), 0 18px 40px rgba(32,6,14,0.55)',
                color: '#fbeee8',
              }}
              aria-label="Release burgundy bow and open scalloped doors"
            >
              <span className="font-script text-3xl leading-none">{monogramLabel}</span>
              <span className="mt-1 text-[8px] font-playfair font-bold uppercase tracking-[0.14em] text-[#f4d4da]">
                {tapText}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          10. PARISIAN FRENCH GLASS ARCH DOORS — Frosted Light Flare + 3D Swing
         ============================================================ */}
      {style === 'french-glass-arch' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1700px',
            transform: isZooming ? 'scale(1.45)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#2a2622',
          }}
        >
          {/* Ethereal sunlit morning bloom behind French glass */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255,250,235,0.85) 0%, rgba(242,222,188,0.4) 40%, rgba(36,28,22,0.12) 82%)',
              opacity: isOpening ? 0.9 : 0.15,
            }}
          />

          {/* Left French glass arched door */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 origin-left will-change-transform shadow-[12px_0_38px_rgba(0,0,0,0.42)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.frenchGlass}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(108deg)' : 'rotateY(0deg)',
              transition: 'transform 1160ms cubic-bezier(0.42, 0.04, 0.22, 1)',
              borderRight: '1.5px solid #d4b46c',
            }}
          />

          {/* Right French glass arched door */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 origin-right will-change-transform shadow-[-12px_0_38px_rgba(0,0,0,0.42)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.frenchGlass}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'rotateY(-108deg)' : 'rotateY(0deg)',
              transition: 'transform 1160ms cubic-bezier(0.42, 0.04, 0.22, 1)',
              borderLeft: '1.5px solid #d4b46c',
            }}
          />

          {/* Frosted Oval Ivory-Gold Plaque */}
          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-30 px-8 py-6 rounded-[999px] flex flex-col items-center text-center cursor-pointer transition-all duration-500 backdrop-blur-md animate-seal-glow focus-visible:outline-2 focus-visible:outline-amber-200 ${
              isOpening ? 'scale-115 opacity-0 pointer-events-none' : 'hover:scale-105'
            }`}
            style={{
              background: 'rgba(255, 252, 245, 0.86)',
              border: '2px solid #c9a75c',
              boxShadow: 'inset 0 0 0 4px rgba(201,167,92,0.35), 0 22px 52px rgba(42,32,18,0.4)',
              color: '#3c2e1c',
            }}
            aria-label="Swing open French glass double doors"
          >
            <span className="text-[9px] font-playfair font-bold uppercase tracking-[0.22em] text-[#8d6d31]">
              {headerLabel || (isUniversal ? 'Cordially Invited' : theme.name)}
            </span>
            <span className="mt-1 font-script text-3xl sm:text-4xl leading-none">{displayCouple}</span>
            <span className="mt-3 px-4 py-1 rounded-full bg-[#3c2e1c] text-[#f9ebc8] text-[9px] font-playfair font-bold uppercase tracking-[0.18em]">
              {tapText}
            </span>
          </button>
        </div>
      )}

      {/* ============================================================
          11. EMERALD 4-FLAP DIAMOND GATEFOLD ENVELOPE — Top/Bottom + Side Wings Unfold
         ============================================================ */}
      {style === 'emerald-diamond-fold' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            perspective: '1600px',
            transform: isZooming ? 'scale(1.42)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#0e241b',
          }}
        >
          {/* Left diamond wing */}
          <div
            className="absolute inset-0 origin-left will-change-transform drop-shadow-[4px_0_16px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.emeraldDiamond}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 0, 50% 50%, 0 100%)',
              transform: isOpening ? 'rotateY(-122deg)' : 'rotateY(0deg)',
              transition: 'transform 980ms cubic-bezier(0.5, 0.04, 0.2, 1) 260ms',
              filter: 'brightness(0.94)',
            }}
          />

          {/* Right diamond wing */}
          <div
            className="absolute inset-0 origin-right will-change-transform drop-shadow-[-4px_0_16px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.emeraldDiamond}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(100% 0, 50% 50%, 100% 100%)',
              transform: isOpening ? 'rotateY(122deg)' : 'rotateY(0deg)',
              transition: 'transform 980ms cubic-bezier(0.5, 0.04, 0.2, 1) 260ms',
              filter: 'brightness(0.9)',
            }}
          />

          {/* Bottom diamond flap (drops down first) */}
          <div
            className="absolute inset-0 origin-bottom will-change-transform drop-shadow-[0_-6px_18px_rgba(0,0,0,0.42)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.emeraldDiamond}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
              transform: isOpening ? 'rotateX(-162deg)' : 'rotateX(0deg)',
              transition: 'transform 900ms cubic-bezier(0.52, 0.04, 0.2, 1) 90ms',
            }}
          />

          {/* Top diamond flap (lifts up first) */}
          <div
            className="absolute inset-0 origin-top will-change-transform drop-shadow-[0_8px_22px_rgba(0,0,0,0.48)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.emeraldDiamond}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 0, 100% 0, 50% 52%)',
              transform: isOpening ? 'rotateX(162deg)' : 'rotateX(0deg)',
              transition: 'transform 900ms cubic-bezier(0.52, 0.04, 0.2, 1)',
            }}
          />

          {/* Crisp Gold Diagonal Fold Seams Overlay (fades on open) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-400 ${
              isOpening ? 'opacity-0' : 'opacity-80'
            }`}
          >
            <line x1="0" y1="0" x2="100" y2="100" stroke="#c8a252" strokeWidth="0.45" />
            <line x1="100" y1="0" x2="0" y2="100" stroke="#c8a252" strokeWidth="0.45" />
          </svg>

          {/* Deep Emerald Satin Ribbon Belt */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-11 z-10 pointer-events-none shadow-[0_8px_22px_rgba(6,28,20,0.52)]"
            style={{
              background:
                'linear-gradient(180deg, #1d5c45 0%, #103d2c 52%, #0a2a1e 100%)',
              borderTop: '1px solid rgba(235,204,132,0.68)',
              borderBottom: '1px solid rgba(235,204,132,0.68)',
              opacity: isOpening ? 0 : 1,
              transform: isOpening ? 'translateY(-50%) scaleX(1.25)' : 'translateY(-50%) scaleX(1)',
              transition: 'all 480ms ease-out',
            }}
          />

          {/* Emerald Botanical Wax Seal Button */}
          <div
            className={`relative z-30 flex flex-col items-center transition-all duration-400 ${
              isOpening ? 'opacity-0 scale-125 pointer-events-none' : 'opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={triggerOpen}
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center cursor-pointer animate-seal-glow hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-amber-200"
              style={{
                background:
                  'radial-gradient(circle at 34% 28%, #2e7c5d 0%, #144d38 58%, #0a2c1f 100%)',
                border: '3px solid #e6c67c',
                boxShadow:
                  'inset 0 2px 8px rgba(200,255,225,0.28), inset 0 -4px 10px rgba(4,18,12,0.72), 0 18px 40px rgba(0,0,0,0.6)',
                color: '#f8eed0',
              }}
              aria-label="Unfold emerald diamond invitation"
            >
              <span className="font-script text-3xl leading-none">{monogramLabel}</span>
              <span className="mt-1 text-[8px] font-playfair font-bold uppercase tracking-[0.14em] text-[#ebd08c]">
                {tapText}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          12. SAGE LINEN POCKET DOORS — Minimalist Horizontal Glide + Dynamic Monogram Plaque
         ============================================================ */}
      {style === 'linen-monogram-plaque' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            transform: isZooming ? 'scale(1.26)' : 'scale(1)',
            transition: 'transform 1000ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#1f261e',
          }}
        >
          {/* Left textured sage linen pocket door — pure horizontal slide */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 will-change-transform shadow-[8px_0_32px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.sageLinen}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'translateX(-101%)' : 'translateX(0%)',
              transition: 'transform 1020ms cubic-bezier(0.65, 0, 0.25, 1) 140ms',
              borderRight: '1px solid rgba(40, 48, 36, 0.65)',
            }}
          />

          {/* Right textured sage linen pocket door — pure horizontal slide */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 will-change-transform shadow-[-8px_0_32px_rgba(0,0,0,0.45)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.sageLinen}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'translateX(101%)' : 'translateX(0%)',
              transition: 'transform 1020ms cubic-bezier(0.65, 0, 0.25, 1) 140ms',
              borderLeft: '1px solid rgba(40, 48, 36, 0.65)',
            }}
          />

          {/* Scalloped Cream Gold-Trimmed Dynamic Monogram Crest Plaque */}
          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-30 w-44 h-52 flex flex-col items-center justify-center cursor-pointer transition-all duration-500 hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-200 ${
              isOpening ? 'opacity-0 -translate-y-12 scale-95 pointer-events-none' : 'opacity-100'
            }`}
            aria-label="Slide open linen invitation doors"
          >
            <svg viewBox="0 0 180 212" className="absolute inset-0 w-full h-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.42)]" aria-hidden="true">
              <path
                d="M90 6 C112 6 122 22 142 26 C160 30 168 48 164 68 C162 84 176 94 176 106 C176 118 162 128 164 144 C168 164 160 182 142 186 C122 190 112 206 90 206 C68 206 58 190 38 186 C20 182 12 164 16 144 C18 128 4 118 4 106 C4 94 18 84 16 68 C12 48 20 30 38 26 C58 22 68 6 90 6 Z"
                fill="#faf4e8"
                stroke="#bfa05c"
                strokeWidth="2.5"
              />
              <path
                d="M90 16 C108 16 117 30 134 34 C149 38 156 52 153 69 C151 83 163 93 163 106 C163 119 151 129 153 143 C156 160 149 174 134 178 C117 182 108 196 90 196 C72 196 63 182 46 178 C31 174 24 160 27 143 C29 129 17 119 17 106 C17 93 29 83 27 69 C24 52 31 38 46 34 C63 30 72 16 90 16 Z"
                fill="none"
                stroke="#bfa05c"
                strokeWidth="1"
                strokeOpacity="0.65"
              />
            </svg>
            <div className="relative z-10 flex flex-col items-center text-center px-3">
              <span className="text-[9px] font-playfair font-bold uppercase tracking-[0.2em] text-[#8f7236]">
                {headerLabel || 'Invitation'}
              </span>
              <span className="mt-1 font-display text-4xl font-semibold tracking-wide text-[#9a7833]">
                {monogramLabel}
              </span>
              <span className="mt-2.5 px-3.5 py-1 rounded-full bg-[#3f4d3b] text-[#f5eedc] text-[9px] font-playfair font-bold uppercase tracking-[0.18em]">
                {tapText}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* ============================================================
          13. BLUSH PINK & GOLD MUGHAL PALACE ARCH — Glowing Center Slit Parting
         ============================================================ */}
      {style === 'blush-palace-arch' && (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            transform: isZooming ? 'scale(1.38)' : 'scale(1)',
            transition: 'transform 1050ms cubic-bezier(0.32, 0, 0.15, 1)',
            backgroundColor: '#2d181e',
          }}
        >
          {/* Radiant pink-gold chandelier light shaft expanding down center */}
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-[1100ms]"
            style={{
              width: isOpening ? '110%' : '18%',
              background:
                'linear-gradient(180deg, rgba(255,232,216,0.92) 0%, rgba(255,244,228,0.85) 50%, rgba(242,196,204,0.72) 100%)',
              opacity: isOpening ? 0.8 : 0.35,
              filter: 'blur(12px)',
            }}
          />

          {/* Left blush-pink carved Mughal palace door */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 will-change-transform shadow-[10px_0_38px_rgba(68,26,38,0.48)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.blushPalace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'translateX(-103%)' : 'translateX(-1.5%)',
              transition: 'transform 1220ms cubic-bezier(0.55, 0.04, 0.18, 1)',
              borderRight: '2px solid #e2be76',
            }}
          />

          {/* Right blush-pink carved Mughal palace door */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 will-change-transform shadow-[-10px_0_38px_rgba(68,26,38,0.48)]"
            style={{
              backgroundImage: `url("${DOOR_ARTWORK.blushPalace}")`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              transform: isOpening ? 'translateX(103%)' : 'translateX(1.5%)',
              transition: 'transform 1220ms cubic-bezier(0.55, 0.04, 0.18, 1)',
              borderLeft: '2px solid #e2be76',
            }}
          />

          {/* Floating Blush & Gold Medallion on the glowing slit */}
          <button
            type="button"
            onClick={triggerOpen}
            className={`relative z-30 px-7 py-6 rounded-[44px] flex flex-col items-center text-center cursor-pointer transition-all duration-500 animate-seal-glow focus-visible:outline-2 focus-visible:outline-rose-200 ${
              isOpening ? 'scale-120 opacity-0 pointer-events-none' : 'hover:scale-105'
            }`}
            style={{
              background: 'linear-gradient(155deg, rgba(255,244,244,0.94), rgba(244,214,216,0.9))',
              border: '2px solid #d4a65a',
              boxShadow: 'inset 0 0 0 4px rgba(212,166,90,0.32), 0 22px 52px rgba(68,22,34,0.45)',
              color: '#521e2b',
            }}
            aria-label="Part blush palace doors"
          >
            <span className="text-[9px] font-playfair font-bold uppercase tracking-[0.22em] text-[#9b6c30]">
              {headerLabel || (isUniversal ? 'Royal Celebration' : theme.name)}
            </span>
            <span className="mt-1 font-script text-3xl sm:text-4xl leading-none">{displayCouple}</span>
            <span className="mt-3 px-4 py-1.5 rounded-full bg-[#6d2236] text-[#fcebd8] text-[9px] font-playfair font-bold uppercase tracking-[0.18em]">
              {tapText}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

/* Ornate Laser-Cut Filigree Gate SVG matching user's uploaded photo (image_31b8daa8.png) */
const LaserCutGateHalf: React.FC<{
  side: 'left' | 'right';
  gateColor: string;
  accentColor: string;
}> = ({ side, gateColor, accentColor }) => {
  const isRight = side === 'right';
  return (
    <svg
      viewBox="0 0 250 640"
      preserveAspectRatio="none"
      className="w-full h-full"
      style={{
        transform: isRight ? 'scaleX(-1)' : undefined,
      }}
    >
      <defs>
        <mask id={`gateMask-${side}`}>
          <rect x="0" y="0" width="250" height="640" fill="white" />
          <path
            d="M 28,280 L 28,200 A 222,222 0 0,1 250,40 L 250,280 Z"
            fill="black"
          />
          {[42, 72, 102, 132, 162, 192, 222].map((x) => (
            <rect key={x} x={x} y="292" width="16" height="146" rx="3" fill="black" />
          ))}
          <rect x="34" y="458" width="198" height="138" rx="8" fill="black" />
        </mask>
      </defs>

      <rect
        x="0"
        y="0"
        width="250"
        height="640"
        fill={gateColor}
        mask={`url(#gateMask-${side})`}
      />

      <g stroke={gateColor} fill="none" strokeLinecap="round">
        <path d="M 58,280 L 58,205 A 192,192 0 0,1 250,70" strokeWidth="6" />
        <path d="M 96,280 L 96,210 A 154,154 0 0,1 250,108" strokeWidth="6" />
        <path d="M 142,280 L 142,225 A 108,108 0 0,1 250,162" strokeWidth="6" />
        <path d="M 192,280 A 58,58 0 0,1 250,222" strokeWidth="6" />

        <line x1="250" y1="280" x2="250" y2="40" strokeWidth="5" />
        <line x1="250" y1="280" x2="178" y2="62" strokeWidth="5" />
        <line x1="250" y1="280" x2="112" y2="108" strokeWidth="5" />
        <line x1="250" y1="280" x2="62" y2="168" strokeWidth="5" />
        <line x1="250" y1="280" x2="32" y2="232" strokeWidth="5" />

        <circle cx="145" cy="145" r="14" strokeWidth="4.5" />
        <circle cx="195" cy="108" r="13" strokeWidth="4.5" />
        <circle cx="105" cy="195" r="13" strokeWidth="4.5" />
        <circle cx="215" cy="175" r="11" strokeWidth="4.5" />
        <circle cx="165" cy="210" r="11" strokeWidth="4.5" />
      </g>

      <g stroke={gateColor} fill="none" strokeWidth="6" strokeLinecap="round">
        <path d="M 134,548 C 134,548 100,522 100,502 C 100,489 112,482 122,486 C 128,488 132,494 134,499 C 136,494 140,488 146,486 C 156,482 168,489 168,502 C 168,522 134,548 134,548 Z" />
        <path d="M 42,578 C 68,568 78,546 66,528 C 56,515 40,528 50,540" />
        <path d="M 224,578 C 198,568 188,546 200,528 C 210,515 226,528 216,540" />
        <path d="M 52,475 C 76,472 90,488 80,505" />
        <path d="M 216,475 C 192,472 178,488 188,505" />
        <circle cx="134" cy="575" r="10" />
      </g>

      <line
        x1="248"
        y1="0"
        x2="248"
        y2="640"
        stroke={accentColor}
        strokeOpacity="0.65"
        strokeWidth="2"
      />
    </svg>
  );
};
