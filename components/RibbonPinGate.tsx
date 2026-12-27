import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { DOOR_ARTWORK } from '../lib/cinematicAssets';

export type RibbonDoorVariant =
  | 'ivory-palace'
  | 'emerald-diamond'
  | 'french-glass'
  | 'crimson-rose'
  | 'sage-lace'
  | 'blush-palace'
  | 'blush-scallop'
  | 'sage-linen'
  | 'obsidian-filigree'
  | 'velvet-drapes';

interface RibbonPinGateProps {
  variant: RibbonDoorVariant;
  cityLabel: string;
  coupleLabel: string;
  monogram: string;
  ribbonColor: string;
  ribbonEdge: string;
  pinColor: string;
  accentHex: string;
  previewInsideImage: string;
  onStartMusic: () => void;
  onOpened: () => void;
}

const DOOR_IMAGE_MAP: Record<RibbonDoorVariant, string> = {
  'ivory-palace': DOOR_ARTWORK.frenchGlass,
  'blush-palace': DOOR_ARTWORK.blushPalace,
  'crimson-rose': DOOR_ARTWORK.crimsonRose,
  'french-glass': DOOR_ARTWORK.ivoryBlackBow,
  'emerald-diamond': DOOR_ARTWORK.emeraldDiamond,
  'obsidian-filigree': DOOR_ARTWORK.blushArch,
  'blush-scallop': DOOR_ARTWORK.blushScallop,
  'sage-lace': DOOR_ARTWORK.sageLace,
  'sage-linen': DOOR_ARTWORK.sageLinen,
  'velvet-drapes': DOOR_ARTWORK.emeraldVelvet,
};

// Slight clean zoom / framing per door image to avoid any edge handles or watermark labels
const DOOR_BG_SIZE_MAP: Partial<Record<RibbonDoorVariant, string>> = {
  'obsidian-filigree': '208% 108%',
  'emerald-diamond': '104% 104%',
};

export const RibbonPinGate: React.FC<RibbonPinGateProps> = ({
  variant,
  cityLabel,
  coupleLabel,
  monogram,
  ribbonColor,
  ribbonEdge,
  pinColor,
  accentHex,
  previewInsideImage,
  onStartMusic,
  onOpened,
}) => {
  const [dragPct, setDragPct] = useState(0); // 0 -> 100
  const [isDragging, setIsDragging] = useState(false);
  const [maxTravel, setMaxTravel] = useState(210);
  const [gateState, setGateState] = useState<'closed' | 'untying' | 'opening' | 'done'>('closed');

  const trackRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef(0);
  const startPctRef = useRef(0);
  const didDragRef = useRef(false);
  const openedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const updateWidth = () => {
      if (trackRef.current) {
        setMaxTravel(Math.max(120, trackRef.current.offsetWidth - 68));
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => {
      window.removeEventListener('resize', updateWidth);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const doorImg = DOOR_IMAGE_MAP[variant] || DOOR_ARTWORK.frenchGlass;
  const customBgSize = DOOR_BG_SIZE_MAP[variant];

  const triggerOpen = () => {
    if (openedRef.current) return;
    openedRef.current = true;
    onStartMusic();
    setDragPct(100);
    setGateState('untying');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setGateState('done');
      onOpened();
      return;
    }

    const t1 = window.setTimeout(() => setGateState('opening'), 320);
    const t2 = window.setTimeout(() => {
      setGateState('done');
      onOpened();
    }, 1720);
    timersRef.current.push(t1, t2);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (openedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    didDragRef.current = false;
    startXRef.current = e.clientX;
    startPctRef.current = dragPct;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || openedRef.current) return;
    const width = Math.max(180, maxTravel);
    const delta = e.clientX - startXRef.current;
    if (Math.abs(delta) > 6) {
      didDragRef.current = true;
    }
    const next = Math.max(0, Math.min(100, startPctRef.current + (delta / width) * 100));
    setDragPct(next);
    if (next >= 76) {
      setIsDragging(false);
      triggerOpen();
    }
  };

  const handlePointerUp = () => {
    if (!isDragging || openedRef.current) return;
    setIsDragging(false);
    if (dragPct >= 54) {
      triggerOpen();
    } else {
      setDragPct(0);
    }
  };

  if (gateState === 'done') return null;

  const isUntying = gateState === 'untying' || gateState === 'opening';
  const isOpening = gateState === 'opening';
  const ribbonPullFraction = Math.min(1, dragPct / 100);

  // 10 DISTINCT physical 3D door opening mechanics — one for each door theme!
  const isDiamondFold = variant === 'emerald-diamond';
  const isScallop = variant === 'blush-scallop';
  const isVerticalReveal = variant === 'obsidian-filigree';

  const getDoorTransform = (side: 'left' | 'right') => {
    if (!isOpening) return 'rotateY(0deg)';
    const dir = side === 'left' ? -1 : 1;
    switch (variant) {
      case 'ivory-palace':
        return `rotateY(${dir * 118}deg)`;
      case 'blush-palace':
        return `translateX(${dir * 104}%)`;
      case 'crimson-rose':
        return `translateX(${dir * 102}%) rotateY(${dir * 18}deg)`;
      case 'french-glass':
        return `perspective(1200px) rotateY(${dir * -78}deg) scale(1.06)`;
      case 'sage-lace':
        return `rotateY(${dir * 126}deg)`;
      case 'blush-scallop':
        return `translateX(${dir * 96}%) rotateY(${dir * 12}deg)`;
      case 'sage-linen':
        return `translateX(${dir * 105}%)`;
      case 'obsidian-filigree':
        return `translateX(${dir * 106}%) scale(1.12)`;
      case 'velvet-drapes':
        return `translateX(${dir * 94}%) rotateY(${dir * 34}deg) skewY(${dir * -2.5}deg)`;
      default:
        return `rotateY(${dir * 114}deg)`;
    }
  };

  const leftTransform = getDoorTransform('left');
  const rightTransform = getDoorTransform('right');
  const doorFilter = undefined;

  return (
    <div
      className={`fixed inset-0 z-[150] overflow-hidden select-none touch-none transition-opacity duration-500 ${
        isOpening ? 'pointer-events-none' : 'opacity-100'
      }`}
      style={{ perspective: '1650px', backgroundColor: '#120d0a' }}
      aria-label="Drag ribbon pin to open wedding gate"
    >
      {/* Interior Masjid / Mandir peek right behind the opening door */}
      <div
        className="absolute inset-0 bg-cover bg-center will-change-transform"
        style={{
          backgroundImage: `url("${previewInsideImage}")`,
          transform: isOpening ? 'scale(1.38)' : 'scale(1.52)',
          transition: 'transform 1400ms cubic-bezier(0.32, 0.04, 0.16, 1)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isOpening
            ? 'radial-gradient(circle at 50% 45%, rgba(255,235,180,0.34), rgba(14,10,8,0.18) 72%)'
            : 'rgba(14,10,8,0.45)',
          transition: 'all 800ms ease',
        }}
      />

      {/* ================== DOOR PANELS ================== */}
      {isDiamondFold ? (
        <>
          <div
            className="absolute inset-0 origin-left will-change-transform drop-shadow-[4px_0_18px_rgba(0,0,0,0.5)]"
            style={{
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 0, 50% 50%, 0 100%)',
              transform: isOpening ? 'rotateY(-122deg)' : 'rotateY(0deg)',
              transition: 'transform 1050ms cubic-bezier(0.45, 0.04, 0.18, 1) 180ms',
              filter: doorFilter,
            }}
          />
          <div
            className="absolute inset-0 origin-right will-change-transform drop-shadow-[-4px_0_18px_rgba(0,0,0,0.5)]"
            style={{
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(100% 0, 50% 50%, 100% 100%)',
              transform: isOpening ? 'rotateY(122deg)' : 'rotateY(0deg)',
              transition: 'transform 1050ms cubic-bezier(0.45, 0.04, 0.18, 1) 180ms',
              filter: doorFilter,
            }}
          />
          <div
            className="absolute inset-0 origin-bottom will-change-transform"
            style={{
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
              transform: isOpening ? 'rotateX(-165deg)' : 'rotateX(0deg)',
              transition: 'transform 950ms cubic-bezier(0.45, 0.04, 0.18, 1) 60ms',
              filter: doorFilter,
            }}
          />
          <div
            className="absolute inset-0 origin-top will-change-transform"
            style={{
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              clipPath: 'polygon(0 0, 100% 0, 50% 52%)',
              transform: isOpening ? 'rotateX(165deg)' : 'rotateX(0deg)',
              transition: 'transform 950ms cubic-bezier(0.45, 0.04, 0.18, 1)',
              filter: doorFilter,
            }}
          />
        </>
      ) : (
        <>
          {/* Left door panel */}
          <div
            className="absolute inset-y-0 left-0 origin-left will-change-transform shadow-[12px_0_44px_rgba(0,0,0,0.58)]"
            style={{
              width: isScallop ? '56%' : '50%',
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: customBgSize || (isScallop ? '178.5% 100%' : '200% 100%'),
              backgroundPosition: isVerticalReveal ? '0% 60%' : '0% center',
              backgroundRepeat: 'no-repeat',
              clipPath: isScallop
                ? 'polygon(0 0, 88% 0, 96% 8%, 88% 16%, 98% 25%, 88% 34%, 97% 43%, 88% 50%, 97% 57%, 88% 66%, 98% 75%, 88% 84%, 96% 92%, 88% 100%, 0 100%)'
                : undefined,
              transform: leftTransform,
              transition: 'transform 1240ms cubic-bezier(0.44, 0.04, 0.18, 1)',
              borderRight: isScallop ? undefined : `1.5px solid ${ribbonEdge}`,
              filter: doorFilter,
            }}
          />

          {/* Right door panel */}
          <div
            className="absolute inset-y-0 right-0 origin-right will-change-transform shadow-[-12px_0_44px_rgba(0,0,0,0.58)]"
            style={{
              width: isScallop ? '56%' : '50%',
              backgroundImage: `url("${doorImg}")`,
              backgroundSize: customBgSize || (isScallop ? '178.5% 100%' : '200% 100%'),
              backgroundPosition: isVerticalReveal ? '100% 60%' : '100% center',
              backgroundRepeat: 'no-repeat',
              clipPath: isScallop
                ? 'polygon(100% 0, 12% 0, 4% 8%, 12% 16%, 2% 25%, 12% 34%, 3% 43%, 12% 50%, 3% 57%, 12% 66%, 2% 75%, 12% 84%, 4% 92%, 12% 100%, 100% 100%)'
                : undefined,
              transform: rightTransform,
              transition: `transform 1240ms cubic-bezier(0.44, 0.04, 0.18, 1) ${isScallop ? '110ms' : '0ms'}`,
              borderLeft: isScallop ? undefined : `1.5px solid ${ribbonEdge}`,
              filter: doorFilter,
            }}
          />
        </>
      )}

      {/* Subtle clean vignette scrims so zero corner marks distract & typography pops */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-44 pointer-events-none transition-opacity duration-500 ${
          isOpening ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background: `linear-gradient(180deg, rgba(16,10,8,0.68) 0%, rgba(16,10,8,0.22) 65%, transparent 100%)`,
        }}
      />
      {(variant === 'emerald-diamond' || variant === 'sage-linen' || variant === 'velvet-drapes') && (
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-[56%] -translate-y-1/2 flex justify-center pointer-events-none transition-opacity duration-400 ${
            isUntying ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="w-40 h-28 rounded-full blur-xl opacity-80"
            style={{ backgroundColor: ribbonColor }}
          />
        </div>
      )}

      {/* Subtle top scrim + city & couple header */}
      <div
        className={`relative z-20 pt-10 sm:pt-14 px-6 flex flex-col items-center text-center pointer-events-none transition-all duration-500 ${
          isUntying ? 'opacity-0 -translate-y-4' : 'opacity-100'
        }`}
      >
        <div
          className="px-4 py-1.5 rounded-full backdrop-blur-md border text-[10px] font-semibold tracking-[0.24em] uppercase shadow-lg"
          style={{
            backgroundColor: 'rgba(18, 12, 10, 0.72)',
            borderColor: `${accentHex}95`,
            color: accentHex,
          }}
        >
          {cityLabel}
        </div>
        <h1
          className="mt-4 font-script text-5xl sm:text-6xl leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
          style={{ color: '#fff8ea' }}
        >
          {coupleLabel}
        </h1>
      </div>

      {/* ================== SATIN RIBBON + DRAGGABLE PIN SLIDER ================== */}
      <div
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center transition-all duration-500 ${
          isOpening ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Left parting satin ribbon wing */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-1/2 -translate-y-1/2 h-14 w-[52%] shadow-[0_8px_28px_rgba(0,0,0,0.52)] pointer-events-none"
          style={{
            background: `linear-gradient(180deg, ${ribbonEdge} 0%, ${ribbonColor} 45%, #160c0a 120%)`,
            borderTop: `1px solid ${accentHex}aa`,
            borderBottom: `1px solid ${accentHex}66`,
            transform: isUntying
              ? 'translate(-110%, -50%) rotate(-4deg)'
              : `translate(${-ribbonPullFraction * 46}%, -50%)`,
            transition: isDragging ? 'none' : 'transform 620ms cubic-bezier(0.55, 0, 0.25, 1)',
          }}
        />
        {/* Right parting satin ribbon wing */}
        <div
          aria-hidden="true"
          className="absolute right-0 top-1/2 -translate-y-1/2 h-14 w-[52%] shadow-[0_8px_28px_rgba(0,0,0,0.52)] pointer-events-none"
          style={{
            background: `linear-gradient(180deg, ${ribbonEdge} 0%, ${ribbonColor} 45%, #160c0a 120%)`,
            borderTop: `1px solid ${accentHex}aa`,
            borderBottom: `1px solid ${accentHex}66`,
            transform: isUntying
              ? 'translate(110%, -50%) rotate(4deg)'
              : `translate(${ribbonPullFraction * 46}%, -50%)`,
            transition: isDragging ? 'none' : 'transform 620ms cubic-bezier(0.55, 0, 0.25, 1)',
          }}
        />

        {/* Ornate Monogram Crest floating above ribbon */}
        <div
          className={`mb-5 w-16 h-16 rounded-full flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.58)] border-2 backdrop-blur-sm transition-all duration-400 pointer-events-none ${
            isUntying ? 'opacity-0 scale-125' : 'opacity-100'
          }`}
          style={{
            background: `radial-gradient(circle at 35% 28%, ${pinColor}, ${ribbonColor})`,
            borderColor: accentHex,
            color: '#fff8ea',
          }}
        >
          <span className="font-script text-2xl leading-none">{monogram}</span>
        </div>

        {/* Interactive DRAGGABLE PIN Track */}
        <div
          ref={trackRef}
          className="relative z-40 w-[min(320px,84vw)] h-16 rounded-full p-1.5 backdrop-blur-md border-2 shadow-[0_16px_42px_rgba(0,0,0,0.65)] flex items-center"
          style={{
            backgroundColor: 'rgba(18, 12, 10, 0.68)',
            borderColor: `${accentHex}bb`,
          }}
        >
          {/* Progress shimmer track fill */}
          <div
            aria-hidden="true"
            className="absolute inset-y-1.5 left-1.5 rounded-full pointer-events-none"
            style={{
              width: `calc(${Math.max(18, dragPct)}% - 6px)`,
              maxWidth: 'calc(100% - 12px)',
              background: `linear-gradient(90deg, ${ribbonColor}, ${accentHex}aa)`,
              opacity: 0.72,
              transition: isDragging ? 'none' : 'width 260ms ease-out',
            }}
          />

          {/* Track Hint Text */}
          <div className="absolute inset-0 flex items-center justify-center pl-12 pr-4 pointer-events-none">
            <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#fff5dc]/90 flex items-center gap-1">
              {dragPct >= 55 ? 'Release to Open Gate' : 'Slide Pin to Open Ribbon'}
              <ChevronRight className="w-3.5 h-3.5 animate-pulse" />
            </span>
          </div>

          {/* Draggable Ornate Jewel Pin Handle */}
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              setIsDragging(false);
              setDragPct(0);
            }}
            onClick={() => {
              // Single tap / keyboard Enter also opens cleanly for accessibility
              if (didDragRef.current) {
                didDragRef.current = false;
                return;
              }
              if (dragPct < 10) triggerOpen();
            }}
            className="relative z-10 w-13 h-13 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing shadow-[0_8px_22px_rgba(0,0,0,0.65)] border-2 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-200"
            style={{
              background: `radial-gradient(circle at 32% 26%, #fff8e2 0%, ${pinColor} 58%, ${ribbonColor} 100%)`,
              borderColor: '#fff4cf',
              transform: `translateX(${(dragPct / 100) * maxTravel}px) rotate(${dragPct * 1.4}deg)`,
              transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            aria-label="Slide pin to untie ribbon and open door"
          >
            <Sparkles className="w-5 h-5 text-[#341f0b]" />
          </button>
        </div>

        <p className="mt-4 px-4 py-1 rounded-full bg-black/50 text-[10px] font-medium tracking-[0.16em] uppercase text-[#f6e4bc]/88 pointer-events-none">
          पिन खींचकर रिबन खोलें · Drag Pin or Tap
        </p>
      </div>
    </div>
  );
};
