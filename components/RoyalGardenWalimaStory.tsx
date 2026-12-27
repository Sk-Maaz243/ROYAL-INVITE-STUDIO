import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { ROYAL_PALACE_SCENES } from '../lib/cinematicAssets';
import { BUILTIN_SONGS, type InviteData } from '../types/invite';
import { HeartDateScratchSection } from './HeartDateScratchSection';
import { RibbonPinGate } from './RibbonPinGate';
import {
  FullBleedSceneStage,
  StoryScrollCue,
  StorySideDots,
  StoryTopChrome,
  useSnapSlideTracker,
  type SlideMeta,
} from './StorySlideShell';

interface RoyalGardenWalimaStoryProps {
  invite: InviteData;
  isDemo?: boolean;
  fullscreenModal?: boolean;
  onBack?: () => void;
  onUseThisDesign?: () => void;
}

const SLIDES: SlideMeta[] = [
  { id: 'golden-gates', label: 'Gates' },
  { id: 'floral-swing', label: 'Garden' },
  { id: 'parchment-scroll', label: 'Scroll' },
  { id: 'mehfil-nikah', label: 'Nikah' },
  { id: 'walima-night', label: 'Walima' },
  { id: 'family-closing', label: 'Family' },
  { id: 'scratch-calendar', label: 'Save Date' },
  { id: 'schedule-map', label: 'Venue QR' },
  { id: 'rsvp', label: 'RSVP' },
];

function formatSplitDate(isoDate?: string, fallback?: string): {
  weekday: string;
  month: string;
  day: string;
  year: string;
  full: string;
} {
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date(fallback || '2026-12-29T12:00:00');
  if (Number.isNaN(d.getTime())) {
    return {
      weekday: 'TUESDAY',
      month: 'DECEMBER',
      day: '29',
      year: '2026',
      full: '29 December 2026',
    };
  }
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
    month: d.toLocaleDateString('en-US', { month: 'long' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    year: String(d.getFullYear()),
    full: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

export const RoyalGardenWalimaStory: React.FC<RoyalGardenWalimaStoryProps> = ({
  invite,
  isDemo = false,
  onBack,
  onUseThisDesign,
}) => {
  const [doorOpened, setDoorOpened] = useState(false);
  const [gateKey, setGateKey] = useState(0);
  const [musicOn, setMusicOn] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const [rsvpName, setRsvpName] = useState('');
  const [rsvpGuests, setRsvpGuests] = useState('2');
  const [rsvpStatus, setRsvpStatus] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [rsvpNote, setRsvpNote] = useState('');
  const [rsvpDone, setRsvpDone] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const { activeIdx, scrollToSlide } = useSnapSlideTracker(deckRef, SLIDES.length, doorOpened);

  const groom = invite.groom?.trim() || 'Moyeez';
  const bride = invite.bride?.trim() || 'Niyamat';
  const groomParents =
    invite.groom_of?.trim() ||
    'Grandson of Mrs. & Late Mr. Fariduddin · Son of Mrs. & Mr. Aas Mohammad';
  const brideParents = invite.bride_of?.trim() || 'Daughter of Mrs. & Mr. Israr Rana';
  const venue = invite.venue?.trim() || 'Jaleelpur Farm House';
  const address = invite.address?.trim() || 'Jaleelpur Farm House · Main Lawn';
  const familySignoff =
    invite.familyMessage?.replace(/^with best compliments from\s*/i, '').replace(/\.$/, '').trim() ||
    'The Khan Family';
  const mapsUrl =
    invite.maps?.trim() && /^https:\/\//i.test(invite.maps.trim())
      ? invite.maps.trim()
      : `https://maps.google.com/?q=${encodeURIComponent(`${venue} ${address}`)}`;
  const contactPhone = invite.whatsapp?.trim() || '';

  const nikahDate = useMemo(() => formatSplitDate(invite.date, '2026-12-29T12:00:00'), [invite.date]);
  const walimaDate = useMemo(() => {
    const base = invite.date ? new Date(`${invite.date}T12:00:00`) : new Date('2026-12-29T12:00:00');
    if (Number.isNaN(base.getTime())) {
      return formatSplitDate(undefined, '2026-12-30T12:00:00');
    }
    const next = new Date(base.getTime() + 86400000);
    return formatSplitDate(next.toISOString().slice(0, 10));
  }, [invite.date]);

  const scheduleEvents = useMemo(() => {
    if (Array.isArray(invite.events) && invite.events.length > 0) return invite.events;
    return [
      { name: 'Mehfil-e-Nikah', date: nikahDate.full, time: '08:00 PM', subtitle: venue },
      { name: 'Walima', date: walimaDate.full, time: '08:00 PM', subtitle: venue },
    ];
  }, [invite.events, nikahDate.full, walimaDate.full, venue]);

  const nikahEvent = scheduleEvents.find((e) => /nikah/i.test(e.name)) || scheduleEvents[0];
  const walimaEvent = scheduleEvents.find((e) => /walima|reception/i.test(e.name)) || scheduleEvents[1] || scheduleEvents[0];

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(mapsUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#591822', light: '#fdf8f0' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mapsUrl]);

  const musicUrl = useMemo(() => {
    if (invite.music && invite.musicMode !== 'off') return invite.music;
    return BUILTIN_SONGS[0]?.url || '';
  }, [invite.music, invite.musicMode]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio || !musicUrl) return;
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
    } else {
      audio.volume = 0.48;
      void audio.play().then(() => setMusicOn(true)).catch(() => {});
    }
  };

  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 7.3) % 88)}%`,
        delay: `${(i * 0.55).toFixed(2)}s`,
        dur: `${(7 + (i % 4) * 1.4).toFixed(2)}s`,
        size: 7 + (i % 3) * 3,
      })),
    [],
  );

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-[120] h-[100dvh] w-full overflow-hidden bg-[#2b1216] text-[#3b1c22]">
      {musicUrl && <audio ref={audioRef} src={musicUrl} loop preload="none" />}

      {!doorOpened && (
        <RibbonPinGate
          key={gateKey}
          variant="crimson-rose"
          cityLabel="Royal Crimson · Mughal Garden"
          coupleLabel={`${groom} & ${bride}`}
          monogram={`${(groom[0] || 'M').toUpperCase()}&${(bride[0] || 'N').toUpperCase()}`}
          ribbonColor="#69121a"
          ribbonEdge="#b0303a"
          pinColor="#f5d282"
          accentHex="#e6bc68"
          previewInsideImage={ROYAL_PALACE_SCENES.gatePath}
          onStartMusic={() => {
            const audio = audioRef.current;
            if (audio && musicUrl) {
              audio.volume = 0.48;
              void audio.play().then(() => setMusicOn(true)).catch(() => {});
            }
          }}
          onOpened={() => {
            setDoorOpened(true);
            window.setTimeout(() => scrollToSlide(0), 60);
          }}
        />
      )}

      {/* Drifting Rose Petals (subtle across the whole deck) */}
      <div className="pointer-events-none fixed inset-0 z-[125] overflow-hidden">
        {petals.map((p) => (
          <span
            key={p.id}
            className="animate-petal-fall absolute -top-6 rounded-full"
            style={
              {
                left: p.left,
                width: p.size,
                height: p.size * 0.72,
                background:
                  p.id % 2 === 0
                    ? 'radial-gradient(circle, rgba(247,196,204,0.88), rgba(201,112,128,0.3))'
                    : 'radial-gradient(circle, rgba(255,232,175,0.8), rgba(188,136,52,0.25))',
                animationDelay: p.delay,
                animationDuration: p.dur,
                '--fall-dur': p.dur,
                '--fall-delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <StoryTopChrome
        title={`${groom} & ${bride}`}
        subtitle="Royal Crimson · Mughal Garden"
        accentHex="#f2cf84"
        pillBg="rgba(54, 16, 22, 0.56)"
        ctaGradient="linear-gradient(135deg, #5e1824 0%, #862534 100%)"
        isDemo={isDemo}
        musicOn={musicOn}
        hasMusic={Boolean(musicUrl)}
        onToggleMusic={toggleMusic}
        onReplayGate={() => {
          setDoorOpened(false);
          setGateKey((k) => k + 1);
        }}
        onBack={onBack}
        onUseThisDesign={onUseThisDesign}
      />

      <StorySideDots
        slides={SLIDES}
        activeIdx={activeIdx}
        accentHex="#f2cf84"
        onSelect={scrollToSlide}
      />

      {/* FULL-SCREEN VERTICAL SCROLL-SNAP SLIDES */}
      <div
        ref={deckRef}
        className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory scroll-smooth"
      >
        {/* SLIDE 1: Golden Garden Gates */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.gatePath}
            alt="Ornate golden gates opening into a rose-lined garden path to a white palace"
            isActive={activeIdx === 0}
            preservePortraitCoords
            bgTint="#32181c"
          >
            <div className="absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-[#fffaf0]/90 via-[#fff8ec]/52 to-transparent pointer-events-none" />
            <div className="absolute inset-x-6 top-[12%] text-center space-y-1">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#5e462d]">
                With the Blessings of Allah
              </p>
              <h1 className="font-script text-[52px] sm:text-[60px] leading-none text-[#2f2319] drop-shadow-[0_1px_12px_rgba(255,255,255,0.96)]">
                {groom}
              </h1>
              <p className="font-display text-xl font-semibold text-[#7c2231] leading-none">&amp;</p>
              <h1 className="font-script text-[52px] sm:text-[60px] leading-none text-[#2f2319] drop-shadow-[0_1px_12px_rgba(255,255,255,0.96)]">
                {bride}
              </h1>
              <p className="pt-1.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#5e462d]">
                Begin Their Forever
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue
            label="Swipe Up"
            accentHex="#f2cf84"
            pillBg="rgba(54, 16, 22, 0.56)"
            onClick={() => scrollToSlide(1)}
          />
        </section>

        {/* SLIDE 2: Garden Swing Couple */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.gardenSwing}
            alt="Couple seated on ornate ivory floral swing draped in pink and red roses"
            isActive={activeIdx === 1}
            preservePortraitCoords
            bgTint="#32181c"
          >
            <div className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-[#fffaf0]/90 via-[#fff8ec]/45 to-transparent pointer-events-none" />
            <div className="absolute inset-x-5 top-[11%] text-center space-y-1">
              <p className="font-arabic text-[32px] sm:text-[36px] text-[#4c341d] leading-snug drop-shadow-[0_1px_10px_rgba(255,255,255,0.96)]">
                وَخَلَقْنَاكُمْ أَزْوَاجًا
              </p>
              <p className="font-display italic text-sm font-semibold text-[#5a3b22]">
                And We created you in pairs
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.56)" onClick={() => scrollToSlide(2)} />
        </section>

        {/* SLIDE 3: Parchment Scroll Pedestal */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.scrollPedestal}
            alt="Antique cream parchment scroll with brass finials above a carved marble pedestal"
            isActive={activeIdx === 2}
            preservePortraitCoords
            bgTint="#2f171b"
          >
            <div className="absolute left-[24%] right-[24%] top-[14%] bottom-[44%] flex flex-col items-center justify-center text-center px-1.5 space-y-1">
              <p className="font-arabic text-[18px] sm:text-[20px] text-[#5e3819] leading-tight">
                بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
              </p>
              <p className="text-[7px] font-medium text-[#6e4b2a] leading-tight">
                In the Name of Allah, the Most Merciful, the Most Beneficent
              </p>
              <p className="text-[8.5px] font-bold uppercase tracking-[0.06em] text-[#5a361a] pt-0.5 leading-tight">
                {groomParents.split('·')[0]?.trim()}
              </p>
              <p className="text-[7px] font-semibold uppercase tracking-[0.05em] text-[#6d4b2a] leading-tight">
                Cordially invite you to the wedding of their beloved
              </p>
              <p className="font-script text-[30px] sm:text-[34px] leading-[0.95] text-[#472914] pt-0.5">
                {groom}
              </p>
              {groomParents.includes('·') && (
                <p className="text-[6.8px] font-semibold uppercase tracking-[0.04em] text-[#6e4c2c] leading-tight">
                  {groomParents.split('·')[1]?.trim()}
                </p>
              )}
              <div className="w-[75%] flex items-center justify-center gap-1.5 py-0.5">
                <span className="h-px flex-1 bg-[#7e4f28]/45" />
                <span className="text-[7.5px] font-bold tracking-[0.14em] text-[#5a361a]">WITH</span>
                <span className="h-px flex-1 bg-[#7e4f28]/45" />
              </div>
              <p className="font-script text-[30px] sm:text-[34px] leading-[0.95] text-[#472914]">
                {bride}
              </p>
              <p className="text-[6.8px] font-semibold uppercase tracking-[0.04em] text-[#6e4c2c] leading-tight">
                {brideParents}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.56)" onClick={() => scrollToSlide(3)} />
        </section>

        {/* SLIDE 4: Mughal-Arched Mehfil-e-Nikah (Zero bleed / clean soft backing) */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.mehfilDivans}
            alt="Groom in ivory sherwani and bride in maroon lehenga seated inside Mughal hall"
            isActive={activeIdx === 3}
            preservePortraitCoords
            bgTint="#32181c"
          >
            <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#fffaf0]/92 via-[#fff6ea]/68 to-transparent pointer-events-none" />
            <div className="absolute inset-x-6 top-[11%] text-center space-y-2">
              <p className="font-script text-[44px] sm:text-[48px] leading-none text-[#7a1622] drop-shadow-[0_1px_12px_rgba(255,250,242,0.98)]">
                {nikahEvent?.name || 'Mehfil-e-Nikah'}
              </p>
              <div className="inline-flex items-center justify-center gap-3">
                <span className="border-y border-[#6e3a2d]/60 py-1 px-2 text-[9.5px] font-bold tracking-[0.16em] text-[#45231b]">
                  {nikahDate.weekday}
                </span>
                <div className="flex flex-col items-center leading-none">
                  <span className="text-[9.5px] font-bold tracking-[0.18em] text-[#5e2324]">
                    {nikahDate.month}
                  </span>
                  <span className="font-display text-3xl font-bold text-[#6e1622] tabular-nums">
                    {nikahDate.day}
                  </span>
                </div>
                <span className="border-y border-[#6e3a2d]/60 py-1 px-2 text-[9.5px] font-bold tracking-[0.16em] text-[#45231b] tabular-nums">
                  {nikahDate.year}
                </span>
              </div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#4b251c] tabular-nums">
                {nikahEvent?.time || '08:00 PM'}
              </p>
              <p className="font-script text-[24px] text-[#6e1622] leading-tight drop-shadow-[0_1px_8px_rgba(255,250,242,0.98)]">
                Venue: {venue}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.56)" onClick={() => scrollToSlide(4)} />
        </section>

        {/* SLIDE 5: Starry Night Walima Aisle */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.walimaNight}
            alt="Couple walking hand in hand down white rose aisle under a starry night sky"
            isActive={activeIdx === 4}
            preservePortraitCoords
            bgTint="#090a14"
          >
            <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#04050a]/82 via-[#04050a]/38 to-transparent pointer-events-none" />
            <div className="absolute inset-x-5 top-[11%] text-center space-y-1.5 text-[#f7f2e8]">
              <p className="font-arabic text-[26px] text-[#f0d8a8] leading-none">
                اِنْ شَاءَ اللّٰهُ
              </p>
              <p className="font-script text-[50px] leading-none text-white drop-shadow-[0_2px_14px_rgba(255,235,190,0.45)]">
                {walimaEvent?.name || 'Walima'}
              </p>
              <div className="inline-flex items-center justify-center gap-3 pt-1">
                <span className="border-y border-white/50 py-1 px-2 text-[9.5px] font-semibold tracking-[0.16em]">
                  {walimaDate.weekday}
                </span>
                <div className="flex flex-col items-center leading-none">
                  <span className="text-[9px] font-semibold tracking-[0.18em] text-[#ecd7ae]">
                    {walimaDate.month}
                  </span>
                  <span className="font-display text-3xl font-bold tabular-nums">
                    {walimaDate.day}
                  </span>
                </div>
                <span className="border-y border-white/50 py-1 px-2 text-[9.5px] font-semibold tracking-[0.16em] tabular-nums">
                  {walimaDate.year}
                </span>
              </div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[#f5e6c8] tabular-nums">
                {walimaEvent?.time || '08:00 PM'}
              </p>
              <p className="font-script text-[24px] text-[#fff6e5]">
                Venue: {venue}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f2cf84" pillBg="rgba(12, 14, 24, 0.56)" onClick={() => scrollToSlide(5)} />
        </section>

        {/* SLIDE 6: Family Closing Remarks */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={ROYAL_PALACE_SCENES.hallClosing}
            alt="Sunlit lantern-lit arched palace hallway"
            isActive={activeIdx === 5}
            preservePortraitCoords
            bgTint="#32181c"
          >
            <div className="absolute inset-0 bg-[#fff8ec]/34 pointer-events-none" />
            <div className="absolute inset-x-8 top-[27%] text-center space-y-2.5 text-[#4a1c22]">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7c5c32] drop-shadow-[0_1px_8px_rgba(255,250,242,0.95)]">
                With Love &amp; Warmest Regards
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5c1a23] drop-shadow-[0_1px_8px_rgba(255,250,242,0.95)]">
                With Best Compliments From
              </p>
              <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#5a1620] drop-shadow-[0_1px_10px_rgba(255,250,242,0.95)]">
                {familySignoff}
              </h3>
              <p className="font-display italic text-[16px] leading-relaxed text-[#4f262a] pt-1 drop-shadow-[0_1px_8px_rgba(255,250,242,0.95)]">
                Some moments are beautiful.
                <br />
                The ones shared with you become unforgettable.
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue label="Save The Date" accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.56)" onClick={() => scrollToSlide(6)} />
        </section>

        {/* SLIDE 7: Interactive Scratch Card + Heart Save-The-Date Calendar (INSIDE SLIDE!) */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={ROYAL_PALACE_SCENES.gardenSwing}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.42]"
          />
          <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl">
              <HeartDateScratchSection
                dateStr={invite.date || '2026-12-29'}
                timeStr={nikahEvent?.time || '08:00 PM'}
                coupleLabel={`${groom} & ${bride}`}
                accentHex="#d7ab56"
                heartColor="#9b2236"
                inkHex="#3b1c22"
                surfaceBg="linear-gradient(155deg, rgba(255,250,242,0.93) 0%, rgba(244,230,218,0.92) 100%)"
              />
            </div>
          </div>
          <StoryScrollCue label="Venue & QR" accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.6)" onClick={() => scrollToSlide(7)} />
        </section>

        {/* SLIDE 8: Celebration Schedule + Venue Map QR Code (INSIDE SLIDE!) */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={ROYAL_PALACE_SCENES.mehfilDivans}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.4]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl space-y-3.5"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,250,242,0.92) 0%, rgba(244,230,218,0.9) 100%)',
                  borderColor: 'rgba(215, 171, 86, 0.55)',
                }}
              >
                <h3 className="font-display text-2xl font-semibold text-[#3b1c22] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#8a2334]" />
                  Celebration Schedule
                </h3>
                <div className="space-y-2.5">
                  {scheduleEvents.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-2xl bg-white/75 border border-[#8a2334]/20 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-[#3b1c22] truncate">
                          {ev.name}
                        </p>
                        {ev.subtitle && (
                          <p className="text-[11px] text-[#664c50] truncate">{ev.subtitle}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-[#7c2231] tabular-nums">{ev.time}</p>
                        {ev.date && <p className="text-[10px] text-[#785e62]">{ev.date}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl flex flex-col items-center justify-between text-center space-y-3"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,250,242,0.92) 0%, rgba(244,230,218,0.9) 100%)',
                  borderColor: 'rgba(215, 171, 86, 0.55)',
                }}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7c2231]">
                    Venue &amp; Directions
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#3b1c22] mt-0.5">{venue}</h3>
                  <p className="text-xs text-[#61484c]">{address}</p>
                </div>
                {qrDataUrl && (
                  <div className="p-2.5 rounded-2xl bg-white border border-[#8a2334]/30 shadow-sm">
                    <img src={qrDataUrl} alt="Google Maps QR code" className="w-32 h-32 sm:w-36 sm:h-36" />
                  </div>
                )}
                <div className="w-full flex gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5e1824] to-[#812333] text-[#fff6e5] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4 text-[#f6d992]" />
                    Open Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare()}
                    className="py-2.5 px-3.5 rounded-xl bg-white/85 hover:bg-white border border-[#8a2334]/35 text-xs font-semibold text-[#3b1c22] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#1f8a58]" /> : <Share2 className="w-4 h-4 text-[#7c2231]" />}
                    {copied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <StoryScrollCue label="RSVP" accentHex="#f2cf84" pillBg="rgba(54, 16, 22, 0.6)" onClick={() => scrollToSlide(8)} />
        </section>

        {/* SLIDE 9: Final RSVP Slide (INSIDE SLIDE!) */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={ROYAL_PALACE_SCENES.walimaNight}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.36]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-10 overflow-y-auto">
            <div
              className="w-full max-w-lg rounded-3xl p-5 sm:p-7 border backdrop-blur-xl shadow-2xl space-y-4"
              style={{
                background: 'linear-gradient(155deg, rgba(255,250,242,0.93) 0%, rgba(244,230,218,0.92) 100%)',
                borderColor: 'rgba(215, 171, 86, 0.6)',
              }}
            >
              <div className="text-center space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7c2231]">
                  R.S.V.P. · {familySignoff}
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#3b1c22]">
                  Confirm Your Presence
                </h3>
                <p className="font-script text-2xl text-[#7c2231]">
                  {groom} &amp; {bride}
                </p>
              </div>

              {rsvpDone ? (
                <div className="p-5 rounded-2xl bg-[#f1faf4] border border-[#3aa673]/35 text-center space-y-2">
                  <Check className="w-8 h-8 text-[#1f8a58] mx-auto" />
                  <p className="font-display text-2xl font-semibold text-[#174d35]">
                    JazakAllah Khair, {rsvpName}!
                  </p>
                  <p className="text-xs text-[#2b5e46]">
                    Your RSVP ({rsvpGuests} guest{rsvpGuests === '1' ? '' : 's'}) has been noted.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpDone(false)}
                    className="text-xs font-semibold text-[#7c2231] underline cursor-pointer"
                  >
                    Update Response
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (rsvpName.trim()) setRsvpDone(true);
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Your Full Name *"
                      className="glass-input rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <select
                      value={rsvpGuests}
                      onChange={(e) => setRsvpGuests(e.target.value)}
                      className="glass-input rounded-xl px-3.5 py-2.5 text-sm"
                    >
                      {['1', '2', '3', '4', '5+'].map((n) => (
                        <option key={n} value={n}>
                          {n} Guest{n === '1' ? '' : 's'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'yes' as const, label: 'Attending' },
                      { key: 'maybe' as const, label: 'Maybe' },
                      { key: 'no' as const, label: 'With Duas' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setRsvpStatus(opt.key)}
                        className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                          rsvpStatus === opt.key
                            ? 'bg-[#5e1824] border-[#e0b868] text-[#fff6e5]'
                            : 'bg-white/80 border-[#8a2334]/30 text-[#471c23]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={rsvpNote}
                    onChange={(e) => setRsvpNote(e.target.value)}
                    placeholder="Write a warm blessing / dua (optional)"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="submit"
                      className="flex-1 min-w-[160px] py-3 px-5 rounded-xl bg-gradient-to-r from-[#5e1824] to-[#812333] text-[#fff6e5] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <Send className="w-4 h-4 text-[#f6d992]" />
                      Confirm RSVP
                    </button>
                    {contactPhone && (
                      <a
                        href={`https://wa.me/${contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Assalamu Alaikum! Confirming RSVP for ${groom} & ${bride}'s wedding.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-3 px-4 rounded-xl bg-white/85 hover:bg-white border border-[#8a2334]/35 text-xs font-semibold text-[#5e1824] inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default RoyalGardenWalimaStory;
