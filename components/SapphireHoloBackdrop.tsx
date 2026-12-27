import React from 'react';
import sapphireBgImg from '../assets/images/sapphire_crystal_bg_1798059807450.jpg';
import sapphireCoupleImg from '../assets/images/sapphire_couple_jodi_1798059810286.jpg';

const CRYSTAL_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7 + 4) % 96}%`,
  size: i % 4 === 0 ? 6 : i % 3 === 0 ? 4 : 3,
  dur: `${11 + (i % 6) * 2.4}s`,
  delay: `-${(i * 1.7) % 12}s`,
}));

export const SapphireHoloBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#02081a]"
    >
      {/* Layer 1: Midnight Sapphire Crystal Palace Architecture */}
      <img
        src={sapphireBgImg}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover opacity-55 animate-sapphire-pan scale-[1.06]"
      />

      {/* Deep royal sapphire contrast gradient so foreground glass pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% 34%, rgba(28, 92, 224, 0.28) 0%, rgba(5, 16, 48, 0.62) 55%, rgba(2, 7, 24, 0.92) 100%)',
        }}
      />

      {/* Layer 2: Floating Glowing Bluish AI Couple Jodi — Left Orbit */}
      <div className="hidden md:block absolute -left-[6%] lg:left-[0%] top-[10%] w-[44vw] max-w-[560px] aspect-[16/10] animate-couple-orbit-left opacity-72">
        <div
          className="relative w-full h-full"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 68% 68% at 50% 52%, #000 32%, rgba(0,0,0,0.65) 56%, transparent 82%)',
            maskImage:
              'radial-gradient(ellipse 68% 68% at 50% 52%, #000 32%, rgba(0,0,0,0.65) 56%, transparent 82%)',
          }}
        >
          <img
            src={sapphireCoupleImg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center mix-blend-screen brightness-110 contrast-115 saturate-125"
          />
        </div>
      </div>

      {/* Layer 2B: Mirror Glowing Bluish AI Couple Jodi — Right Orbit */}
      <div className="hidden md:block absolute -right-[6%] lg:right-[0%] top-[14%] w-[40vw] max-w-[510px] aspect-[16/10] animate-couple-orbit-right opacity-55">
        <div
          className="relative w-full h-full -scale-x-100"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 65% 65% at 50% 52%, #000 28%, rgba(0,0,0,0.55) 54%, transparent 80%)',
            maskImage:
              'radial-gradient(ellipse 65% 65% at 50% 52%, #000 28%, rgba(0,0,0,0.55) 54%, transparent 80%)',
          }}
        >
          <img
            src={sapphireCoupleImg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center mix-blend-screen brightness-105 contrast-115 saturate-130 hue-rotate-[8deg]"
          />
        </div>
      </div>

      {/* Mobile Center Ambient Couple Jodi */}
      <div className="md:hidden absolute left-1/2 -translate-x-1/2 top-[12%] w-[132vw] aspect-[16/10] opacity-55 animate-couple-orbit-left">
        <div
          className="relative w-full h-full"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 66% 62% at 50% 50%, #000 25%, rgba(0,0,0,0.45) 55%, transparent 82%)',
            maskImage:
              'radial-gradient(ellipse 66% 62% at 50% 50%, #000 25%, rgba(0,0,0,0.45) 55%, transparent 82%)',
          }}
        >
          <img
            src={sapphireCoupleImg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center mix-blend-screen brightness-110 contrast-115"
          />
        </div>
      </div>

      {/* Layer 3: Subtle Rotating 3D Crystal SK Orbital Rings in Depth */}
      <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[560px] sm:w-[760px] h-[560px] sm:h-[760px] opacity-35 [perspective:1200px]">
        <div className="w-full h-full relative [transform-style:preserve-3d]">
          <div className="absolute inset-[10%] rounded-full border border-[#7dd3fc]/40 shadow-[0_0_40px_rgba(56,189,248,0.22),inset_0_0_32px_rgba(59,130,246,0.18)] animate-orbit-3d" />
          <div className="absolute inset-[20%] rounded-full border border-[#bfdbfe]/30 shadow-[0_0_30px_rgba(96,165,250,0.2)] animate-orbit-3d-reverse" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-script text-[130px] sm:text-[180px] leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#e0f2fe]/30 via-[#38bdf8]/18 to-transparent animate-sk-bg-float drop-shadow-[0_0_32px_rgba(56,189,248,0.3)]">
              SK
            </span>
          </div>
        </div>
      </div>

      {/* Layer 4: Drifting Diamond Light Dust */}
      {CRYSTAL_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="absolute bottom-[-16px] rounded-[2px] rotate-45 bg-gradient-to-br from-white via-[#bae6fd] to-[#3b82f6] shadow-[0_0_12px_rgba(125,211,252,0.85)] animate-diamond-rise"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            ['--dur' as string]: p.dur,
            ['--delay' as string]: p.delay,
          }}
        />
      ))}

      {/* Subtle top & bottom horizon scrims for crisp readability */}
      <div
        className="absolute inset-x-0 top-0 h-44"
        style={{
          background:
            'linear-gradient(180deg, rgba(2, 8, 26, 0.78) 0%, rgba(2, 8, 26, 0) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-52"
        style={{
          background:
            'linear-gradient(0deg, rgba(2, 8, 26, 0.9) 0%, rgba(2, 8, 26, 0) 100%)',
        }}
      />
    </div>
  );
};
