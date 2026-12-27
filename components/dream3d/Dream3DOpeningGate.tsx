import React, { useEffect, useState } from 'react';
import type { Dream3DDesignTheme } from './designThemes';
import { playDoorSwing, playLockClick } from '../../lib/soundEffects';

interface Dream3DOpeningGateProps {
  theme: Dream3DDesignTheme;
  brideName: string;
  groomName: string;
  monogram: string;
  readableDate: string;
  guestName?: string;
  muted?: boolean;
  /** 'open' waits for user tap then swings open at 0.25x cinema slow-motion; 'close' smoothly shuts the exact same 3D doors! */
  mode?: 'open' | 'close';
  onStartMusic?: () => void;
  onOpened?: () => void;
  onClosed?: () => void;
}

/**
 * Authentic 0.25x slow-motion 3D architectural double-door gate:
 * - True solid beveled side jamb thickness (`rotateY(±90deg)` extruded gold-wood edges)
 * - Seamlessly split photorealistic carved double-door image (`200% 100%`)
 * - 4.4s silky cinema slow-motion swing + volumetric light god-rays pouring through the parting seam
 * - Matching 4.2s reverse zoom-out door close from Stage 5
 */
export const Dream3DOpeningGate: React.FC<Dream3DOpeningGateProps> = ({
  theme,
  brideName,
  groomName,
  monogram,
  guestName,
  muted = false,
  mode = 'open',
  onStartMusic,
  onOpened,
  onClosed,
}) => {
  const [swungOpen, setSwungOpen] = useState(mode === 'close');
  const [animating, setAnimating] = useState(mode === 'close');
  const [sheen, setSheen] = useState({ x: 0, y: 0 });

  // Phone gyroscope / mouse parallax for embossed 3D metallic wax-seal light reflection
  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      const gx = Math.max(-18, Math.min(18, (e.gamma || 0) * 0.6));
      const gy = Math.max(-18, Math.min(18, ((e.beta || 45) - 45) * 0.5));
      setSheen({ x: gx, y: gy });
    };
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrient);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientation', onOrient);
      }
    };
  }, []);

  useEffect(() => {
    if (mode !== 'close') return;
    playDoorSwing(muted);
    const t1 = window.setTimeout(() => {
      setSwungOpen(false);
    }, 80);
    const t2 = window.setTimeout(() => {
      setAnimating(false);
      onClosed?.();
    }, 4350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [mode, muted, onClosed]);

  const handleOpen = () => {
    if (animating || mode === 'close') return;
    playLockClick(muted);
    window.setTimeout(() => playDoorSwing(muted), 180);
    setAnimating(true);
    setSwungOpen(true);
    onStartMusic?.();
    window.setTimeout(() => {
      onOpened?.();
    }, 4450);
  };

  const coupleTitle = groomName ? `${groomName} & ${brideName}` : brideName;

  return (
    <div
      className="fixed inset-0 z-[160] flex items-center justify-center overflow-hidden select-none"
      style={{
        perspective: '2100px',
        backgroundColor: theme.bgBase,
      }}
    >
      <style>{`
        @keyframes doorSheenSlow {
          0%, 100% { transform: translateX(-140%) skewX(-18deg); opacity: 0; }
          45% { opacity: 0.28; }
          75% { transform: translateX(260%) skewX(-18deg); opacity: 0; }
        }
        .door-gold-sheen {
          animation: doorSheenSlow 9s ease-in-out infinite;
        }
      `}</style>

      {/* Stage 1 interior slowly emerges into crisp focus as doors part in 0.25x slow-motion (no whiteout flare) */}
      <img
        src={theme.stage1PardaImage}
        alt={theme.title}
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          transition: 'transform 4600ms cubic-bezier(0.16, 1, 0.3, 1), filter 4200ms ease-out, opacity 3800ms ease-out',
          transform: swungOpen ? 'scale(1.03)' : 'scale(1.24)',
          opacity: swungOpen ? 1 : 0.72,
          filter: `${theme.interiorFilter} ${swungOpen ? 'brightness(1) blur(0px)' : 'brightness(0.42) blur(3px)'}`,
        }}
      />

      {/* Subtle warm doorway depth halo — fades away quickly so the inner scene reveals clearly */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transition: 'opacity 2600ms ease-out',
          opacity: swungOpen ? 0.14 : 0,
          background: `radial-gradient(ellipse 42% 68% at 50% 50%, ${theme.accentHex}38 0%, transparent 68%)`,
        }}
      />

      {/* ==================== 3D BEVELED SPLIT DOUBLE DOORS (0.25x SLOW-MO) ==================== */}
      <div
        className="absolute inset-0 flex"
        style={{
          transformStyle: 'preserve-3d',
          perspective: '2000px',
          transition: 'transform 4500ms cubic-bezier(0.16, 1, 0.3, 1)',
          transform: swungOpen ? 'scale(1.36) translateZ(180px)' : 'scale(1) translateZ(0px)',
        }}
      >
        {/* LEFT 3D CARVED DOOR WING + SOLID EXTRUDED SIDE EDGE */}
        <div
          className="relative w-1/2 h-full"
          style={{
            transformStyle: 'preserve-3d',
            transformOrigin: 'left center',
            transition: 'transform 4300ms cubic-bezier(0.16, 1, 0.3, 1)',
            transform: swungOpen ? 'rotateY(-106deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front carved face */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              backgroundImage: `url(${theme.doorImage})`,
              backgroundSize: '200% 100%',
              backgroundPosition: '0% center',
              backgroundRepeat: 'no-repeat',
              boxShadow: swungOpen
                ? 'inset -38px 0 85px rgba(0,0,0,0.72), 20px 0 58px rgba(0,0,0,0.68)'
                : 'inset -6px 0 18px rgba(0,0,0,0.45)',
              borderRight: `1px solid ${theme.doorBorder}aa`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-black/14 via-transparent to-black/38 pointer-events-none" />
            {!swungOpen && (
              <div
                className="door-gold-sheen absolute inset-y-0 w-24 pointer-events-none"
                style={{
                  background: `linear-gradient(90deg, transparent, ${theme.lightBeamColor}55, transparent)`,
                }}
              />
            )}
          </div>
          {/* Solid 3D right jamb thickness slab */}
          <div
            className="absolute inset-y-0 right-0 w-[18px] pointer-events-none"
            style={{
              transformOrigin: 'right center',
              transform: 'rotateY(90deg)',
              background: `linear-gradient(180deg, ${theme.bgBase} 0%, ${theme.doorBorder}cc 50%, ${theme.bgBase} 100%)`,
              boxShadow: `inset 0 0 14px rgba(0,0,0,0.65)`,
            }}
          />
        </div>

        {/* RIGHT 3D CARVED DOOR WING + SOLID EXTRUDED SIDE EDGE */}
        <div
          className="relative w-1/2 h-full"
          style={{
            transformStyle: 'preserve-3d',
            transformOrigin: 'right center',
            transition: 'transform 4300ms cubic-bezier(0.16, 1, 0.3, 1)',
            transform: swungOpen ? 'rotateY(106deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front carved face */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              backgroundImage: `url(${theme.doorImage})`,
              backgroundSize: '200% 100%',
              backgroundPosition: '100% center',
              backgroundRepeat: 'no-repeat',
              boxShadow: swungOpen
                ? 'inset 38px 0 85px rgba(0,0,0,0.72), -20px 0 58px rgba(0,0,0,0.68)'
                : 'inset 6px 0 18px rgba(0,0,0,0.45)',
              borderLeft: `1px solid ${theme.doorBorder}aa`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-black/14 via-transparent to-black/38 pointer-events-none" />
            {!swungOpen && (
              <div
                className="door-gold-sheen absolute inset-y-0 w-24 pointer-events-none"
                style={{
                  animationDelay: '4.5s',
                  background: `linear-gradient(90deg, transparent, ${theme.lightBeamColor}55, transparent)`,
                }}
              />
            )}
          </div>
          {/* Solid 3D left jamb thickness slab */}
          <div
            className="absolute inset-y-0 left-0 w-[18px] pointer-events-none"
            style={{
              transformOrigin: 'left center',
              transform: 'rotateY(-90deg)',
              background: `linear-gradient(180deg, ${theme.bgBase} 0%, ${theme.doorBorder}cc 50%, ${theme.bgBase} 100%)`,
              boxShadow: `inset 0 0 14px rgba(0,0,0,0.65)`,
            }}
          />
        </div>

        {/* Subtle warm center seam highlight when doors are closed */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px]"
          style={{
            transition: 'opacity 1400ms ease-out',
            opacity: swungOpen ? 0 : 0.65,
            background: `linear-gradient(180deg, transparent 10%, ${theme.accentSoft}bb 50%, transparent 90%)`,
            boxShadow: `0 0 14px 2px ${theme.accentHex}66`,
          }}
        />
      </div>

      {/* ==================== MINIMAL CIRCULAR MONOGRAM DOOR LOCK SEAL ==================== */}
      <style>{`
        @keyframes sealHaloPulse {
          0%, 100% { transform: scale(1); opacity: 0.45; }
          50% { transform: scale(1.14); opacity: 0.85; }
        }
        .seal-halo-ring {
          animation: sealHaloPulse 3.2s ease-in-out infinite;
        }
      `}</style>
      <div
        className="relative z-30 flex flex-col items-center justify-center gap-4"
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          setSheen({
            x: (e.clientX / window.innerWidth - 0.5) * 26,
            y: (e.clientY / window.innerHeight - 0.5) * 26,
          });
        }}
        style={{
          transition: 'opacity 1200ms ease-out, transform 1600ms cubic-bezier(0.16, 1, 0.3, 1)',
          opacity: swungOpen ? 0 : 1,
          transform: swungOpen
            ? 'scale(0.65) rotate(12deg)'
            : `perspective(900px) rotateY(${(sheen.x * 0.45).toFixed(2)}deg) rotateX(${(-sheen.y * 0.45).toFixed(2)}deg) scale(1)`,
          pointerEvents: swungOpen || mode === 'close' ? 'none' : 'auto',
        }}
      >
        {/* Personalized guest name greeting (only when ?guest=... is present in link!) */}
        {guestName && (
          <div
            className="px-4 py-1.5 rounded-full border backdrop-blur-md text-[11px] font-semibold tracking-[0.14em] uppercase shadow-xl"
            style={{
              backgroundColor: 'rgba(10, 8, 6, 0.58)',
              borderColor: `${theme.accentSoft}88`,
              color: theme.accentSoft,
            }}
          >
            Dear {guestName}
          </div>
        )}

        <button
          type="button"
          onClick={handleOpen}
          aria-label={`Open invitation gate for ${coupleTitle}`}
          className="group relative w-[108px] h-[108px] sm:w-[120px] sm:h-[120px] rounded-full flex items-center justify-center cursor-pointer transition-transform duration-500 hover:scale-105 active:scale-95 focus:outline-none overflow-visible"
        >
          {/* Breathing metallic outer aura ring */}
          <span
            className="seal-halo-ring pointer-events-none absolute -inset-2 rounded-full border"
            style={{
              borderColor: `${theme.accentSoft}aa`,
              boxShadow: `0 0 26px ${theme.accentHex}66`,
            }}
          />

          {/* Heavy royal door-lock brass bezel with reactive 3D metallic sheen */}
          <span
            className="absolute inset-0 rounded-full border-[3px] shadow-[0_14px_40px_rgba(0,0,0,0.68),inset_0_2px_10px_rgba(255,255,255,0.34)]"
            style={{
              background: `radial-gradient(circle at ${(34 + sheen.x).toFixed(0)}% ${(28 + sheen.y).toFixed(0)}%, rgba(255,244,206,0.42) 0%, rgba(48,36,24,0.88) 38%, ${theme.bgBase}ee 72%, #090605 100%)`,
              borderColor: theme.accentSoft,
            }}
          />

          {/* Engraved inner lock ring */}
          <span
            className="absolute inset-[8px] rounded-full border border-dashed opacity-75"
            style={{ borderColor: theme.accentSoft }}
          />

          {/* Brass latch prongs extending left & right onto the door seam like a real lock */}
          <span
            className="pointer-events-none absolute -left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-5 rounded-l-md border-y border-l shadow-md"
            style={{
              borderColor: theme.accentSoft,
              background: `linear-gradient(180deg, ${theme.accentSoft}, ${theme.accentHex})`,
            }}
          />
          <span
            className="pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-5 rounded-r-md border-y border-r shadow-md"
            style={{
              borderColor: theme.accentSoft,
              background: `linear-gradient(180deg, ${theme.accentSoft}, ${theme.accentHex})`,
            }}
          />

          {/* Couple Initials ONLY inside the lock circle */}
          <span
            className={`relative z-10 ${theme.headingFontClass} text-[28px] sm:text-[32px] font-bold tracking-[0.06em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-105`}
            style={{ color: theme.accentSoft }}
          >
            {monogram}
          </span>

          {/* Subtle engraved keyhole notch at bottom of the circular lock */}
          <span
            className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center opacity-70"
            aria-hidden="true"
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: theme.accentSoft }}
            />
            <span
              className="w-[3px] h-2 -mt-0.5 rounded-b-sm"
              style={{ backgroundColor: theme.accentSoft }}
            />
          </span>
        </button>
      </div>
    </div>
  );
};
