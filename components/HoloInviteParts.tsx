import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MailOpen,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';

export interface HoloIntroOverlayProps {
  title: string;
  subtitle?: string;
  monogram: string;
  imageUrl: string;
  accentHex?: string;
  durationMs?: number;
  contained?: boolean;
  onFinish: () => void;
}

/**
 * Sleek ~3-second holographic opening preview showing a soft zoom-in,
 * iridescent pearl-gold light sweep, and floating light motes before revealing
 * the interactive physical card/door/envelope cover.
 */
export const HoloIntroOverlay: React.FC<HoloIntroOverlayProps> = ({
  title,
  subtitle,
  monogram,
  imageUrl,
  accentHex = '#e6c37a',
  durationMs = 2850,
  contained = false,
  onFinish,
}) => {
  const [fading, setFading] = useState(false);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFading(true);
    window.setTimeout(() => onFinish(), 380);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onFinish();
      return;
    }
    const timer = window.setTimeout(finish, durationMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  return (
    <div
      onClick={finish}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') finish();
      }}
      aria-label="Skip opening preview"
      className={`${
        contained ? 'absolute' : 'fixed'
      } inset-0 z-[150] flex items-center justify-center overflow-hidden bg-[#120d16] transition-opacity duration-500 cursor-pointer select-none ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Slowly zooming background visual */}
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover animate-holo-intro opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-[#1a111f]/40 to-black/75" />

      {/* Subtle holographic diagonal light sweep */}
      <div className="absolute inset-0 holo-shimmer-line pointer-events-none" />

      {/* Center holographic monogram + preview title */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-4">
        <div
          className="relative w-24 h-24 rounded-full flex items-center justify-center border border-[#f6dfa8]/70 shadow-[0_0_50px_rgba(235,204,142,0.45)]"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgba(255,248,232,0.28), rgba(40,22,48,0.55))',
            backdropFilter: 'blur(8px)',
          }}
        >
          <span
            className="absolute -inset-2 rounded-full border border-dashed border-[#f5d88b]/65 animate-[spin_10s_linear_infinite]"
            aria-hidden="true"
          />
          <span className="font-signature text-3xl text-[#fff7e2] tracking-wide">
            {monogram}
          </span>
        </div>

        <div className="space-y-1.5 max-w-xs">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f2d692]">
            {subtitle || 'Interactive 3D Invitation'}
          </p>
          <h2 className="font-signature text-4xl sm:text-5xl text-[#fff7e8] leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]">
            {title}
          </h2>
        </div>

        {/* Minimal progress bar */}
        <div className="w-36 h-0.5 bg-white/20 rounded-full overflow-hidden mt-2">
          <div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, #e8d5f5, #d2efe6, ${accentHex})`,
              animation: `holoIntroBar ${durationMs}ms linear forwards`,
            }}
          />
        </div>
        <style>{`@keyframes holoIntroBar { from { width: 0%; } to { width: 100%; } }`}</style>
        <p className="text-[10px] tracking-[0.2em] uppercase text-white/60">
          Tap to skip
        </p>
      </div>
    </div>
  );
};

export interface ScratchFoilCardProps {
  revealLabel: string;
  revealValue: string;
  revealSub?: string;
  foilVariant?: 'gold' | 'silver' | 'rose';
  darkSurface?: boolean;
}

/**
 * Interactive metallic foil scratch-off card (mouse + touch canvas erase)
 * directly inspired by the scratch-to-reveal date cards in videos 3d_5 & 3d_6.
 */
export const ScratchFoilCard: React.FC<ScratchFoilCardProps> = ({
  revealLabel,
  revealValue,
  revealSub,
  foilVariant = 'gold',
  darkSurface = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (foilVariant === 'silver') {
      grad.addColorStop(0, '#c7ccd4');
      grad.addColorStop(0.28, '#f0f2f7');
      grad.addColorStop(0.54, '#a6aeb8');
      grad.addColorStop(0.78, '#e3d8ee');
      grad.addColorStop(1, '#b6bcc6');
    } else if (foilVariant === 'rose') {
      grad.addColorStop(0, '#c89298');
      grad.addColorStop(0.3, '#f3d4d6');
      grad.addColorStop(0.55, '#b67d85');
      grad.addColorStop(0.8, '#e9c8c4');
      grad.addColorStop(1, '#a97078');
    } else {
      grad.addColorStop(0, '#b98e40');
      grad.addColorStop(0.25, '#f4dda0');
      grad.addColorStop(0.5, '#c49849');
      grad.addColorStop(0.75, '#e8d7f0');
      grad.addColorStop(1, '#b6893a');
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer speckle across foil
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(90,60,25,0.1)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
    }

    ctx.fillStyle = foilVariant === 'silver' ? '#3a3c44' : '#3a2410';
    ctx.font = '600 13px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 - 8);
    ctx.font = '400 11px "DM Sans", sans-serif';
    ctx.fillText('Swipe finger or cursor here', w / 2, h / 2 + 12);
  }, [foilVariant, revealed, resetKey]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    // Check scratched percentage cheaply on sparse sample
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total += 1;
      if (data[i] < 100) cleared += 1;
    }
    if (total > 0 && cleared / total > 0.42) {
      setRevealed(true);
    }
  };

  return (
    <div className="space-y-2.5 text-center">
      <div
        className={`relative mx-auto w-full max-w-[300px] h-[118px] rounded-2xl overflow-hidden border shadow-xl select-none touch-none ${
          darkSurface
            ? 'border-[#e8c882]/45 bg-[#201724] text-[#fff6e5]'
            : 'border-[#c8a35c]/55 bg-[#fbf6ec] text-[#2c2116]'
        }`}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#b48a3e]">
            {revealLabel}
          </p>
          <p className="font-display text-2xl sm:text-3xl font-semibold mt-0.5 tabular-nums">
            {revealValue}
          </p>
          {revealSub && (
            <p className={`text-[11px] mt-0.5 ${darkSurface ? 'text-[#d9cebe]' : 'text-[#5c4a35]'}`}>
              {revealSub}
            </p>
          )}
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={300}
            height={118}
            onPointerDown={(e) => {
              scratchingRef.current = true;
              (e.currentTarget as HTMLCanvasElement).setPointerCapture?.(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!scratchingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              scratchingRef.current = false;
            }}
            onPointerCancel={() => {
              scratchingRef.current = false;
            }}
            className="absolute inset-0 w-full h-full cursor-pointer"
          />
        )}
      </div>

      <div className="flex items-center justify-center gap-3 text-[11px]">
        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className={`inline-flex items-center gap-1 underline-offset-4 hover:underline cursor-pointer ${
              darkSurface ? 'text-[#f2d692]' : 'text-[#7a5822]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            Tap to reveal instantly
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setRevealed(false);
              setResetKey((k) => k + 1);
            }}
            className={`inline-flex items-center gap-1 cursor-pointer ${
              darkSurface ? 'text-[#e3d2b0]' : 'text-[#6c573c]'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            Scratch again
          </button>
        )}
      </div>
    </div>
  );
};

export interface GlitterRevealLayerProps {
  onCleared: () => void;
  title: string;
}

/**
 * Interactive crimson glitter curtain veil (mirrors reference video 3d_2).
 * Tap or swipe to scatter sparkling ruby-gold dust and open the stage curtains.
 */
export const GlitterRevealLayer: React.FC<GlitterRevealLayerProps> = ({
  onCleared,
  title,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scattering, setScattering] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = canvas.offsetWidth || 360);
    const h = (canvas.height = canvas.offsetHeight || 640);

    const particles = Array.from({ length: 210 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      phase: Math.random() * Math.PI * 2,
      color: ['#ffd588', '#d93d54', '#a8182e', '#ffebc2', '#f28fa0'][
        Math.floor(Math.random() * 5)
      ],
    }));

    let raf = 0;
    let scatterAge = 0;

    const render = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      if (scattering) scatterAge += 1;
      for (const p of particles) {
        if (scattering) {
          p.x += (p.x - w / 2) * 0.055 + p.vx * 5;
          p.y += (p.y - h / 2) * 0.05 - 1.2;
        }
        const twinkle = 0.45 + 0.55 * Math.sin(now * 0.006 + p.phase);
        ctx.globalAlpha = scattering
          ? Math.max(0, 1 - scatterAge / 42) * twinkle
          : 0.72 * twinkle;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!scattering || scatterAge < 44) {
        raf = requestAnimationFrame(render);
      }
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [scattering]);

  const triggerScatter = () => {
    if (scattering) return;
    setScattering(true);
    window.setTimeout(() => onCleared(), 620);
  };

  return (
    <div
      onClick={triggerScatter}
      onPointerMove={(e) => {
        if (e.buttons === 1) triggerScatter();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') triggerScatter();
      }}
      aria-label="Tap or swipe to clear glitter and open invitation"
      className={`absolute inset-0 z-40 flex flex-col items-center justify-center cursor-pointer transition-opacity duration-700 ${
        scattering ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="relative z-10 text-center px-6 space-y-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#ffe1a2] drop-shadow">
          Swipe or Tap Glitter
        </p>
        <h3 className="font-signature text-4xl sm:text-5xl text-[#fff6e5] drop-shadow-[0_4px_20px_rgba(0,0,0,0.75)]">
          {title}
        </h3>
        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6d1323]/85 border border-[#f5d282]/70 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ffe8b5] shadow-xl">
          <Sparkles className="w-3.5 h-3.5" />
          Open Curtains
        </span>
      </div>
    </div>
  );
};

export interface GalleryCardItem {
  id: string;
  url: string;
  label: string;
  caption?: string;
}

export interface TiltedPhotoFanGalleryProps {
  items: GalleryCardItem[];
  heading?: string;
  subheading?: string;
  onSelect: (item: GalleryCardItem) => void;
  lightMode?: boolean;
}

/**
 * Interactive 3D tilted photo card-stack gallery (mirrors videos 3d_3 & 3d_4).
 * Prioritizes customer's real uploaded photos; falls back cleanly to scene frames.
 */
export const TiltedPhotoFanGallery: React.FC<TiltedPhotoFanGalleryProps> = ({
  items,
  heading = 'Our Gallery',
  subheading = 'Tap a frame to view closer',
  onSelect,
  lightMode = false,
}) => {
  const [active, setActive] = useState(0);
  if (items.length === 0) return null;

  const safeIdx = active % items.length;
  const go = (delta: number) =>
    setActive((prev) => (prev + delta + items.length) % items.length);

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.24em] ${lightMode ? 'text-[#8c6428]' : 'text-[#e8c67e]'}`}>
          {subheading}
        </p>
        <h2 className={`font-display text-3xl sm:text-4xl font-semibold ${lightMode ? 'text-[#2b2016]' : 'text-[#fff7e6]'}`}>
          {heading}
        </h2>
      </div>

      {/* 3D tilted stacked deck */}
      <div className="relative h-[320px] sm:h-[360px] max-w-[340px] mx-auto flex items-center justify-center">
        {items.map((item, idx) => {
          const rawOffset = idx - safeIdx;
          const offset =
            rawOffset > items.length / 2
              ? rawOffset - items.length
              : rawOffset < -items.length / 2
                ? rawOffset + items.length
                : rawOffset;
          const abs = Math.abs(offset);
          if (abs > 2) return null;

          const translateX = offset * 34;
          const rotate = offset * 6.5;
          const scale = 1 - abs * 0.1;
          const zIndex = 20 - abs * 5;
          const opacity = abs === 0 ? 1 : abs === 1 ? 0.85 : 0.52;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (offset === 0 ? onSelect(item) : setActive(idx))}
              style={{
                transform: `perspective(900px) translate3d(${translateX}px, ${abs * 8}px, 0) rotateZ(${rotate}deg) scale(${scale})`,
                zIndex,
                opacity,
              }}
              className="absolute w-[225px] sm:w-[250px] aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[#f4dfb0]/80 shadow-[0_22px_50px_rgba(0,0,0,0.45)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer bg-[#1a151c]"
            >
              <img
                src={item.url}
                alt={item.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/25 to-transparent text-left">
                <p className="text-xs font-semibold text-[#f8e2a8] truncate">{item.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous photo"
            className={`w-10 h-10 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
              lightMode
                ? 'border-[#b9914c]/45 bg-white/80 text-[#3c2d1d] hover:bg-white'
                : 'border-[#e8c67e]/40 bg-white/10 text-[#f5d88b] hover:bg-white/20'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className={`text-xs font-mono tabular-nums ${lightMode ? 'text-[#5b4730]' : 'text-[#d9cfc0]'}`}>
            {safeIdx + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next photo"
            className={`w-10 h-10 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
              lightMode
                ? 'border-[#b9914c]/45 bg-white/80 text-[#3c2d1d] hover:bg-white'
                : 'border-[#e8c67e]/40 bg-white/10 text-[#f5d88b] hover:bg-white/20'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export interface EnvelopeRsvpCardProps {
  accentHex?: string;
  envelopeColor?: string;
  storageKey: string;
}

/**
 * Interactive sealed envelope that unfolds upward on tap into the RSVP form
 * (directly inspired by reference videos 3d_1 & 3d_4).
 */
export const EnvelopeRsvpCard: React.FC<EnvelopeRsvpCardProps> = ({
  accentHex = '#e2bd72',
  envelopeColor = '#5e1427',
  storageKey,
}) => {
  const [opened, setOpened] = useState(false);
  const [name, setName] = useState('');
  const [guests, setGuests] = useState('2');
  const [attending, setAttending] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const existing = JSON.parse(window.localStorage.getItem(storageKey) || '[]') as unknown[];
      existing.push({
        name: name.trim(),
        guests: Number(guests) || 1,
        attending,
        at: new Date().toISOString(),
      });
      window.localStorage.setItem(storageKey, JSON.stringify(existing));
    } catch {
      // ignore storage errors
    }
    setSaved(true);
    setName('');
  };

  if (saved) {
    return (
      <div className="holo-light-panel rounded-3xl p-7 text-center space-y-2.5">
        <Heart className="w-8 h-8 mx-auto text-[#7d2238] fill-[#7d2238]/20" />
        <p className="font-signature text-4xl text-[#5c1628]">Thank You!</p>
        <p className="text-xs text-[#544233]">
          Your response has been saved on this device. We cannot wait to celebrate with you.
        </p>
        <button
          type="button"
          onClick={() => setSaved(false)}
          className="mt-2 text-xs font-semibold underline underline-offset-4 text-[#7a5420] cursor-pointer"
        >
          Send another response
        </button>
      </div>
    );
  }

  return (
    <div className="relative max-w-md mx-auto [perspective:1200px]">
      {!opened ? (
        <button
          type="button"
          onClick={() => setOpened(true)}
          className="group relative w-full h-[228px] rounded-2xl overflow-hidden shadow-[0_3px_0_rgba(32,10,18,0.85),0_28px_68px_rgba(0,0,0,0.55)] border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 cursor-pointer text-center"
          style={{
            background: `linear-gradient(155deg, ${envelopeColor} 0%, #2d0c16 100%)`,
            borderColor: `${accentHex}99`,
          }}
        >
          {/* Inner cream letter peek sliding upward */}
          <div className="absolute inset-x-5 top-4 bottom-8 rounded-t-xl bg-[#fcf8f0] text-[#2d2118] flex flex-col items-center justify-center p-4 shadow-[0_10px_28px_rgba(0,0,0,0.28)] border border-[#d6b778]/50 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-3">
            <p className="font-signature text-3xl text-[#63192b]">Confirm Attendance</p>
            <p className="text-[11px] text-[#5e4a38] max-w-[215px] mt-1">
              To help us plan a joyful celebration, tap to open the RSVP envelope.
            </p>
          </div>

          {/* Front triangular flap pocket with subtle velvet highlight */}
          <div
            className="absolute inset-x-0 bottom-0 h-[112px] pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${envelopeColor} 0%, #3a0b18 100%)`,
              clipPath: 'polygon(0 0, 50% 42%, 100% 0, 100% 100%, 0 100%)',
              filter: 'drop-shadow(0 -6px 14px rgba(0,0,0,0.38))',
            }}
          />

          {/* Gold Wax Seal */}
          <div
            className="relative z-10 mt-14 w-14 h-14 mx-auto rounded-full flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.45)] border-2 border-[#fff2cf]/85 transition-transform duration-300 group-hover:scale-105"
            style={{
              background: `radial-gradient(circle at 30% 30%, #fae3aa, ${accentHex} 58%, #8d6426 100%)`,
            }}
          >
            <span className="font-display text-xs font-bold tracking-wider text-[#3b2510]">
              RSVP
            </span>
          </div>

          <p className="relative z-10 mt-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f5dfaf] inline-flex items-center gap-1">
            <MailOpen className="w-3 h-3" />
            Tap to Open Envelope
          </p>
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="holo-light-panel rounded-3xl p-5 sm:p-6 space-y-4 animate-[fadeIn_450ms_ease-out]"
        >
          <div className="text-center space-y-0.5">
            <p className="font-signature text-3xl text-[#5c1628]">Kindly RSVP</p>
            <p className="text-[11px] text-[#665341]">
              Share your response with the hosts
            </p>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#5b4732]">Your Full Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-xl border border-[#c8a86b]/55 bg-white/85 px-3.5 py-2.5 text-sm text-[#2b2016] focus:outline-none focus:border-[#8e6322]"
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'yes', label: 'Accepts', icon: Check },
                { id: 'maybe', label: 'Maybe', icon: Heart },
                { id: 'no', label: 'Blessings', icon: Send },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = attending === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAttending(opt.id)}
                  className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#7a2035] bg-[#6d192e] text-[#fff6e5]'
                      : 'border-[#c8a86b]/40 bg-white/65 text-[#4a3928] hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#5b4732]">Number of Guests</span>
            <input
              type="number"
              min={1}
              max={20}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="w-full rounded-xl border border-[#c8a86b]/55 bg-white/85 px-3.5 py-2.5 text-sm text-[#2b2016] tabular-nums focus:outline-none focus:border-[#8e6322]"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.18em] text-[#fff7e6] shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${envelopeColor} 0%, #3b0f1b 100%)` }}
          >
            <Send className="w-3.5 h-3.5" />
            Submit RSVP
          </button>
        </form>
      )}
    </div>
  );
};

export interface VenueQrCardProps {
  url: string;
  label?: string;
}

/**
 * Generates a real scannable QR code client-side for Google Maps venue directions
 * (mirrors reference video 3d_6).
 */
export const VenueQrCard: React.FC<VenueQrCardProps> = ({
  url,
  label = 'Scan for Directions',
}) => {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 180,
      margin: 1,
      color: { dark: '#2b2016', light: '#fbf6ec' },
    })
      .then((res) => {
        if (!cancelled) setDataUrl(res);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!dataUrl) return null;

  return (
    <div className="inline-flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-[#fbf6ec] border border-[#c9a55c]/55 shadow-lg">
      <img src={dataUrl} alt={label} className="w-24 h-24 rounded-lg" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5e4a34]">
        {label}
      </span>
    </div>
  );
};
