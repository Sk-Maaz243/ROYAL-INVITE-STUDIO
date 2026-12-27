import React, { useMemo } from 'react';
import type { Dream3DAmbientKind } from './designThemes';

interface Dream3DParticlesProps {
  kind: Dream3DAmbientKind;
  accentHex?: string;
}

interface SeedItem {
  id: number;
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
}

function makeSeeds(count: number, seedBase: number): SeedItem[] {
  const items: SeedItem[] = [];
  for (let i = 0; i < count; i++) {
    const r = (n: number) => {
      const x = Math.sin((i + 1) * seedBase * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    items.push({
      id: i,
      left: r(1) * 96 + 2,
      top: r(2) * 92 + 4,
      size: 0.65 + r(3) * 0.75,
      delay: r(4) * 14,
      // Authentic 0.25x slow-motion float speeds (~24s–54s cycles)
      duration: 24 + r(5) * 30,
      drift: (r(6) - 0.5) * 52,
    });
  }
  return items;
}

/**
 * Distinct lightweight GPU-accelerated 0.25x slow-motion ambient depth layer
 * for each of the 10 3D invitations.
 */
export const Dream3DParticles: React.FC<Dream3DParticlesProps> = ({ kind, accentHex = '#f5d484' }) => {
  const items = useMemo(() => {
    const count =
      kind === 'doves' ? 7 : kind === 'butterflies' ? 9 : kind === 'lanterns' ? 12 : 18;
    return makeSeeds(count, kind.length + 7);
  }, [kind]);

  return (
    <div
      className="fixed inset-0 z-[15] overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <style>{`
        @keyframes d3dPetalFall {
          0% { transform: translate3d(0, -12vh, 0) rotate(0deg); opacity: 0; }
          14% { opacity: 0.88; }
          88% { opacity: 0.82; }
          100% { transform: translate3d(var(--drift), 112vh, 0) rotate(220deg); opacity: 0; }
        }
        @keyframes d3dRise {
          0% { transform: translate3d(0, 108vh, 0) scale(0.75); opacity: 0; }
          18% { opacity: 0.86; }
          84% { opacity: 0.78; }
          100% { transform: translate3d(var(--drift), -14vh, 0) scale(1.08); opacity: 0; }
        }
        @keyframes d3dDoveGlide {
          0% { transform: translate3d(-18vw, 18vh, 0) scale(0.65); opacity: 0; }
          15% { opacity: 0.92; }
          85% { opacity: 0.86; }
          100% { transform: translate3d(118vw, -22vh, 0) scale(1.05); opacity: 0; }
        }
        @keyframes d3dButterflyFlutter {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-5deg); }
          25% { transform: translate3d(14px, -16px, 0) rotate(6deg); }
          50% { transform: translate3d(-12px, -30px, 0) rotate(-7deg); }
          75% { transform: translate3d(10px, -14px, 0) rotate(4deg); }
        }
        @keyframes d3dWingBeat {
          0%, 100% { transform: scaleX(1); }
          50% { transform: scaleX(0.32); }
        }
        @keyframes d3dFirefly {
          0%, 100% { transform: translate3d(0, 0, 0) scale(0.72); opacity: 0.16; }
          50% { transform: translate3d(var(--drift), -26px, 0) scale(1.18); opacity: 0.94; }
        }
        @keyframes d3dCrystalFloat {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0.34; }
          50% { transform: translate3d(var(--drift), -22px, 0) rotate(90deg); opacity: 0.82; }
        }
      `}</style>

      {kind === 'doves' &&
        items.map((it) => (
          <div
            key={it.id}
            style={{
              position: 'absolute',
              left: 0,
              top: `${10 + (it.top % 46)}%`,
              animation: `d3dDoveGlide ${34 + it.duration * 0.8}s linear ${it.delay}s infinite`,
            }}
          >
            <svg
              width={28 * it.size}
              height={18 * it.size}
              viewBox="0 0 36 22"
              fill="none"
              style={{
                filter: 'drop-shadow(0 0 8px rgba(255,244,210,0.85))',
                animation: `d3dWingBeat ${2.6 + (it.id % 3) * 0.45}s ease-in-out infinite`,
              }}
            >
              <path
                d="M18 13 C12 4, 4 2, 1 5 C6 9, 10 12, 15 15 L18 19 L21 15 C26 12, 30 9, 35 5 C32 2, 24 4, 18 13 Z"
                fill="rgba(255,252,245,0.92)"
              />
            </svg>
          </div>
        ))}

      {(kind === 'petals' || kind === 'wisteria') &&
        items.map((it) => {
          const fill =
            kind === 'wisteria'
              ? it.id % 2 === 0
                ? 'rgba(220, 184, 255, 0.82)'
                : 'rgba(250, 212, 240, 0.78)'
              : it.id % 3 === 0
                ? 'rgba(214, 42, 74, 0.85)'
                : it.id % 3 === 1
                  ? 'rgba(248, 178, 192, 0.82)'
                  : 'rgba(255, 224, 186, 0.78)';
          return (
            <span
              key={it.id}
              style={
                {
                  position: 'absolute',
                  left: `${it.left}%`,
                  top: '-6vh',
                  width: `${10 * it.size}px`,
                  height: `${14 * it.size}px`,
                  borderRadius: '60% 40% 65% 35% / 55% 45% 55% 45%',
                  background: fill,
                  boxShadow: '0 0 8px rgba(255,205,215,0.45)',
                  '--drift': `${it.drift}px`,
                  animation: `d3dPetalFall ${it.duration + 6}s linear ${it.delay}s infinite`,
                } as React.CSSProperties
              }
            />
          );
        })}

      {kind === 'lanterns' &&
        items.map((it) => (
          <div
            key={it.id}
            style={
              {
                position: 'absolute',
                left: `${it.left}%`,
                top: 0,
                '--drift': `${it.drift * 0.7}px`,
                animation: `d3dRise ${it.duration + 12}s ease-in-out ${it.delay}s infinite`,
              } as React.CSSProperties
            }
          >
            <div
              style={{
                width: `${12 * it.size}px`,
                height: `${16 * it.size}px`,
                borderRadius: '5px 5px 3px 3px',
                background:
                  'radial-gradient(circle at 50% 60%, #fff6d4 0%, #f5b952 60%, #b86614 100%)',
                boxShadow: '0 0 18px rgba(255, 196, 98, 0.85)',
              }}
            />
          </div>
        ))}

      {kind === 'butterflies' &&
        items.map((it) => (
          <div
            key={it.id}
            style={{
              position: 'absolute',
              left: `${it.left}%`,
              top: `${it.top}%`,
              animation: `d3dButterflyFlutter ${18 + (it.id % 4) * 4}s ease-in-out ${it.delay * 0.5}s infinite`,
            }}
          >
            <svg
              width={22 * it.size}
              height={18 * it.size}
              viewBox="0 0 28 22"
              style={{
                filter: 'drop-shadow(0 0 8px rgba(255,220,210,0.85))',
                animation: `d3dWingBeat ${1.4 + (it.id % 3) * 0.3}s ease-in-out infinite`,
              }}
            >
              <path
                d="M14 11 C9 2, 1 3, 2 10 C3 14, 9 14, 14 12 C19 14, 25 14, 26 10 C27 3, 19 2, 14 11 Z"
                fill={it.id % 2 === 0 ? 'rgba(255,244,232,0.9)' : 'rgba(252,196,210,0.88)'}
              />
              <path
                d="M14 12 C10 14, 6 19, 10 20 C12 20, 14 16, 14 13 C14 16, 16 20, 18 20 C22 19, 18 14, 14 12 Z"
                fill="rgba(255,232,216,0.8)"
              />
            </svg>
          </div>
        ))}

      {kind === 'hearts' &&
        items.map((it) => (
          <div
            key={it.id}
            style={
              {
                position: 'absolute',
                left: `${it.left}%`,
                top: 0,
                '--drift': `${it.drift * 0.6}px`,
                animation: `d3dRise ${it.duration + 6}s ease-in ${it.delay}s infinite`,
              } as React.CSSProperties
            }
          >
            <svg
              width={16 * it.size}
              height={15 * it.size}
              viewBox="0 0 24 22"
              style={{ filter: 'drop-shadow(0 0 10px rgba(255, 130, 160, 0.72))' }}
            >
              <path
                d="M12 20 C12 20 2 13.6 2 6.8 C2 3.5 4.7 1 7.8 1 C9.8 1 11.4 2.1 12 3.6 C12.6 2.1 14.2 1 16.2 1 C19.3 1 22 3.5 22 6.8 C22 13.6 12 20 12 20 Z"
                fill={it.id % 2 === 0 ? 'rgba(244, 114, 148, 0.78)' : 'rgba(248, 208, 128, 0.75)'}
              />
            </svg>
          </div>
        ))}

      {kind === 'crystals' &&
        items.map((it) => (
          <span
            key={it.id}
            style={
              {
                position: 'absolute',
                left: `${it.left}%`,
                top: `${it.top}%`,
                width: `${8 * it.size}px`,
                height: `${8 * it.size}px`,
                border: `1px solid ${it.id % 2 === 0 ? accentHex : '#7dd3fc'}`,
                background:
                  it.id % 2 === 0
                    ? 'rgba(255, 224, 152, 0.25)'
                    : 'rgba(125, 211, 252, 0.28)',
                boxShadow: `0 0 14px ${it.id % 2 === 0 ? 'rgba(255,214,120,0.65)' : 'rgba(56,189,248,0.65)'}`,
                '--drift': `${it.drift * 0.45}px`,
                animation: `d3dCrystalFloat ${it.duration}s ease-in-out ${it.delay}s infinite`,
              } as React.CSSProperties
            }
          />
        ))}

      {(kind === 'fireflies' || kind === 'sparkles' || kind === 'lotus-lights') &&
        items.map((it) => {
          const dotColor =
            kind === 'fireflies'
              ? it.id % 2 === 0
                ? '#ffe484'
                : '#8cf0d2'
              : kind === 'lotus-lights'
                ? it.id % 2 === 0
                  ? '#ffd49c'
                  : '#f9a8d4'
                : accentHex;
          return (
            <span
              key={it.id}
              style={
                {
                  position: 'absolute',
                  left: `${it.left}%`,
                  top: `${it.top}%`,
                  width: `${(kind === 'lotus-lights' ? 6.5 : 5) * it.size}px`,
                  height: `${(kind === 'lotus-lights' ? 6.5 : 5) * it.size}px`,
                  borderRadius: '9999px',
                  backgroundColor: dotColor,
                  boxShadow: `0 0 14px ${dotColor}, 0 0 28px ${dotColor}80`,
                  '--drift': `${it.drift * 0.4}px`,
                  animation: `d3dFirefly ${14 + (it.id % 5) * 4}s ease-in-out ${it.delay * 0.6}s infinite`,
                } as React.CSSProperties
              }
            />
          );
        })}
    </div>
  );
};
