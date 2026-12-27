import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';

export interface SlideMeta {
  id: string;
  label: string;
}

export function useSnapSlideTracker(
  containerRef: React.RefObject<HTMLDivElement | null>,
  slideCount: number,
  enabled: boolean,
) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || !enabled) return;

    const handleScroll = () => {
      const h = root.clientHeight || window.innerHeight || 1;
      const idx = Math.round(root.scrollTop / h);
      setActiveIdx(Math.max(0, Math.min(slideCount - 1, idx)));
    };

    root.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => root.removeEventListener('scroll', handleScroll);
  }, [containerRef, slideCount, enabled]);

  const scrollToSlide = (idx: number) => {
    const root = containerRef.current;
    if (!root) return;
    const clamped = Math.max(0, Math.min(slideCount - 1, idx));
    root.scrollTo({
      top: clamped * root.clientHeight,
      behavior: 'smooth',
    });
    setActiveIdx(clamped);
  };

  return { activeIdx, setActiveIdx, scrollToSlide };
}

interface StoryTopChromeProps {
  title: string;
  subtitle: string;
  accentHex: string;
  pillBg?: string;
  pillText?: string;
  ctaGradient?: string;
  ctaText?: string;
  isDemo?: boolean;
  musicOn: boolean;
  hasMusic: boolean;
  onToggleMusic: () => void;
  onReplayGate: () => void;
  onBack?: () => void;
  onUseThisDesign?: () => void;
}

export const StoryTopChrome: React.FC<StoryTopChromeProps> = ({
  title,
  subtitle,
  accentHex,
  pillBg = 'rgba(20, 14, 12, 0.54)',
  pillText = '#fff6e8',
  ctaGradient = 'linear-gradient(135deg, #5e1824 0%, #812333 100%)',
  ctaText = '#fff7e5',
  isDemo = false,
  musicOn,
  hasMusic,
  onToggleMusic,
  onReplayGate,
  onBack,
  onUseThisDesign,
}) => (
  <header className="fixed top-0 inset-x-0 z-[140] px-3 sm:px-5 pt-safe py-2.5 flex items-center justify-between gap-2 pointer-events-none">
    <div className="flex items-center gap-2 min-w-0 pointer-events-auto">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-full backdrop-blur-md border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-lg hover:scale-[1.03] transition"
          style={{
            backgroundColor: pillBg,
            borderColor: `${accentHex}70`,
            color: pillText,
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" style={{ color: accentHex }} />
          <span className="hidden sm:inline">Back</span>
        </button>
      )}
      <div
        className="hidden sm:flex flex-col px-3.5 py-1 rounded-full backdrop-blur-md border min-w-0 shadow-lg"
        style={{
          backgroundColor: pillBg,
          borderColor: `${accentHex}55`,
          color: pillText,
        }}
      >
        <span
          className="text-[9px] font-bold uppercase tracking-[0.2em] leading-none truncate"
          style={{ color: accentHex }}
        >
          {subtitle}
        </span>
        <span className="font-script text-lg leading-tight truncate">{title}</span>
      </div>
    </div>

    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pointer-events-auto">
      <button
        type="button"
        onClick={onReplayGate}
        className="h-9 px-2.5 sm:px-3 rounded-full backdrop-blur-md border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow-lg hover:scale-[1.03] transition"
        style={{
          backgroundColor: pillBg,
          borderColor: `${accentHex}70`,
          color: pillText,
        }}
        title="Replay 3D Gate Opening"
      >
        <RotateCcw className="w-3.5 h-3.5" style={{ color: accentHex }} />
        <span className="hidden sm:inline">Gate</span>
      </button>

      {hasMusic && (
        <button
          type="button"
          onClick={onToggleMusic}
          className="h-9 w-9 rounded-full backdrop-blur-md border inline-flex items-center justify-center cursor-pointer shadow-lg hover:scale-[1.03] transition"
          style={{
            backgroundColor: pillBg,
            borderColor: `${accentHex}70`,
            color: accentHex,
          }}
          aria-label={musicOn ? 'Mute music' : 'Play music'}
        >
          {musicOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      )}

      {onUseThisDesign && (
        <button
          type="button"
          onClick={onUseThisDesign}
          className="h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-lg whitespace-nowrap hover:scale-[1.03] transition"
          style={{
            background: ctaGradient,
            borderColor: `${accentHex}bb`,
            color: ctaText,
          }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: accentHex }} />
          <span className="hidden sm:inline">{isDemo ? 'Use This Design' : 'Customize'}</span>
          <span className="sm:hidden">Use</span>
        </button>
      )}
    </div>
  </header>
);

interface StorySideDotsProps {
  slides: SlideMeta[];
  activeIdx: number;
  accentHex: string;
  onSelect: (idx: number) => void;
}

export const StorySideDots: React.FC<StorySideDotsProps> = ({
  slides,
  activeIdx,
  accentHex,
  onSelect,
}) => (
  <nav
    aria-label="Invitation slides"
    className="fixed right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-[135] flex flex-col items-center gap-2 py-2.5 px-1.5 rounded-full bg-black/28 backdrop-blur-md border border-white/15"
  >
    {slides.map((slide, idx) => {
      const active = idx === activeIdx;
      return (
        <button
          key={slide.id}
          type="button"
          onClick={() => onSelect(idx)}
          title={slide.label}
          aria-label={`Slide ${idx + 1}: ${slide.label}`}
          className="group relative flex items-center justify-center cursor-pointer"
        >
          <span
            className={`block rounded-full transition-all duration-300 ${
              active ? 'w-2 h-5 shadow-md' : 'w-1.5 h-1.5 bg-white/45 group-hover:bg-white/85'
            }`}
            style={active ? { backgroundColor: accentHex } : undefined}
          />
          <span className="hidden md:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-5 whitespace-nowrap px-2 py-0.5 rounded bg-black/75 text-[10px] font-semibold uppercase tracking-wider text-white">
            {slide.label}
          </span>
        </button>
      );
    })}
  </nav>
);

interface StoryScrollCueProps {
  label?: string;
  accentHex: string;
  pillBg?: string;
  textColor?: string;
  onClick: () => void;
}

export const StoryScrollCue: React.FC<StoryScrollCueProps> = ({
  label = 'Scroll',
  accentHex,
  pillBg = 'rgba(18, 12, 10, 0.5)',
  textColor = '#fff6e6',
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full backdrop-blur-md border text-[10.5px] font-semibold uppercase tracking-[0.2em] inline-flex items-center gap-1.5 cursor-pointer shadow-lg hover:scale-105 transition"
    style={{
      backgroundColor: pillBg,
      borderColor: `${accentHex}80`,
      color: textColor,
    }}
  >
    <span>{label}</span>
    <ChevronDown className="w-3.5 h-3.5 animate-bounce" style={{ color: accentHex }} />
  </button>
);

/**
 * Full-screen edge-to-edge art stage:
 * - On mobile/tablet portrait: fills 100vw × 100dvh directly edge-to-edge.
 * - On widescreen laptops: renders a lush blurred ambient extension behind the crisp
 *   centered artwork frame so overlaid text inside scrolls/ovals/frames stays 100% aligned
 *   while filling the entire laptop screen seamlessly with zero ugly white margins!
 */
interface FullBleedSceneStageProps {
  imageSrc: string;
  alt: string;
  isActive?: boolean;
  /** Keep exact 9:16 coordinate alignment on desktop (for scenes with text inside scroll/oval/arch) */
  preservePortraitCoords?: boolean;
  bgTint?: string;
  children?: React.ReactNode;
}

export const FullBleedSceneStage: React.FC<FullBleedSceneStageProps> = ({
  imageSrc,
  alt,
  isActive = false,
  preservePortraitCoords = false,
  bgTint = '#1d1412',
  children,
}) => {
  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: bgTint }}
    >
      {/* Full-bleed ambient backdrop (fills widescreen laptop seamlessly) */}
      <img
        src={imageSrc}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover scale-110 transition-transform duration-[4500ms] ease-out ${
          preservePortraitCoords ? 'blur-2xl brightness-[0.82] md:block hidden' : ''
        }`}
        style={{
          transform: !preservePortraitCoords && isActive ? 'scale(1.06)' : 'scale(1.1)',
        }}
      />

      {preservePortraitCoords ? (
        <div className="relative h-full w-full md:w-auto md:aspect-[9/16] md:max-w-[100vw] overflow-hidden md:shadow-[0_0_90px_rgba(0,0,0,0.45)]">
          <img
            src={imageSrc}
            alt={alt}
            className="w-full h-full object-cover transition-transform duration-[4500ms] ease-out"
            style={{
              transform: isActive ? 'scale(1.03)' : 'scale(1.0)',
            }}
          />
          {children}
        </div>
      ) : (
        <>
          <img
            src={imageSrc}
            alt={alt}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-[4500ms] ease-out"
            style={{
              transform: isActive ? 'scale(1.05)' : 'scale(1.0)',
            }}
          />
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
            {children}
          </div>
        </>
      )}
    </div>
  );
};
