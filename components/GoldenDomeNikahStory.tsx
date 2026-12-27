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
import { GOLDEN_DOME_SCENES } from '../lib/cinematicAssets';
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

interface GoldenDomeNikahStoryProps {
  invite: InviteData;
  isDemo?: boolean;
  fullscreenModal?: boolean;
  onBack?: () => void;
  onUseThisDesign?: () => void;
}

const SLIDES: SlideMeta[] = [
  { id: 'courtyard-meet', label: 'Courtyard' },
  { id: 'walk-mosque', label: 'Mosque' },
  { id: 'arch-corridor', label: 'Archway' },
  { id: 'rose-bench', label: 'Chandeliers' },
  { id: 'gold-frame-names', label: 'Invitation' },
  { id: 'gold-frame-schedule', label: 'Timings' },
  { id: 'couple-turn', label: 'Couple' },
  { id: 'scratch-calendar', label: 'Save Date' },
  { id: 'schedule-map', label: 'Venue QR' },
  { id: 'rsvp', label: 'RSVP' },
];

function getInitials(bride: string, groom: string): [string, string] {
  return [(bride.trim()[0] || 'S').toUpperCase(), (groom.trim()[0] || 'F').toUpperCase()];
}

function parseDisplayDate(isoDate?: string): {
  weekday: string;
  day: string;
  month: string;
  year: string;
  full: string;
} {
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date('2026-02-22T12:00:00');
  if (Number.isNaN(d.getTime())) {
    return {
      weekday: 'SUNDAY',
      day: '22',
      month: 'FEBRUARY',
      year: '2026',
      full: '22 February 2026',
    };
  }
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('en-US', { month: 'long' }).toUpperCase(),
    year: String(d.getFullYear()),
    full: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

export const GoldenDomeNikahStory: React.FC<GoldenDomeNikahStoryProps> = ({
  invite,
  isDemo = false,
  onBack,
  onUseThisDesign,
}) => {
  const [doorOpened, setDoorOpened] = useState(false);
  const [gateKey, setGateKey] = useState(0);
  const [turnCouple, setTurnCouple] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const [rsvpName, setRsvpName] = useState('');
  const [rsvpGuests, setRsvpGuests] = useState('2');
  const [rsvpStatus, setRsvpStatus] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [rsvpBlessing, setRsvpBlessing] = useState('');
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const { activeIdx, scrollToSlide } = useSnapSlideTracker(deckRef, SLIDES.length, doorOpened);

  const bride = invite.bride?.trim() || 'Sajida Parveen';
  const groom = invite.groom?.trim() || 'Farhan Nasir';
  const brideParents = invite.bride_of?.trim() || 'Mrs. & Mr. Abdul Gafur';
  const groomParents = invite.groom_of?.trim() || 'S/o Mrs. & Mr. Md Taufiq Alam · R/o New Delhi';
  const venue = invite.venue?.trim() || 'Royal Palace Banquet';
  const address = invite.address?.trim() || '123 Anywhere, Delhi, India';
  const mapsUrl =
    invite.maps?.trim() && /^https:\/\//i.test(invite.maps.trim())
      ? invite.maps.trim()
      : `https://maps.google.com/?q=${encodeURIComponent(`${venue} ${address}`)}`;
  const contactPhone = invite.whatsapp?.trim() || '';
  const [initB, initG] = getInitials(bride, groom);
  const dateMeta = useMemo(() => parseDisplayDate(invite.date), [invite.date]);

  const scheduleEvents = useMemo(() => {
    if (Array.isArray(invite.events) && invite.events.length > 0) return invite.events;
    return [
      { name: 'Arr. of Barat', date: dateMeta.full, time: '07:30 PM', subtitle: venue },
      { name: 'Nikah', date: dateMeta.full, time: '08:30 PM', subtitle: 'Main Chandelier Hall' },
      { name: 'Dinner', date: dateMeta.full, time: '09:00 PM', subtitle: 'Grand Dining Hall' },
      { name: 'Rukhsati', date: dateMeta.full, time: '11:00 PM', subtitle: 'Royal Archway Lawn' },
    ];
  }, [invite.events, dateMeta.full, venue]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(mapsUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#5b4319', light: '#fdf9f0' },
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
      audio.volume = 0.5;
      void audio.play().then(() => setMusicOn(true)).catch(() => {});
    }
  };

  useEffect(() => {
    if (activeIdx !== 6) {
      setTurnCouple(false);
      return;
    }
    const t = window.setTimeout(() => setTurnCouple(true), 1800);
    return () => window.clearTimeout(t);
  }, [activeIdx]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-[120] h-[100dvh] w-full overflow-hidden bg-[#1b2e26] text-[#2c2219]">
      {musicUrl && <audio ref={audioRef} src={musicUrl} loop preload="none" />}

      {!doorOpened && (
        <RibbonPinGate
          key={gateKey}
          variant="ivory-palace"
          cityLabel="Ivory Gold · Golden Dome Nikah"
          coupleLabel={`${bride} & ${groom}`}
          monogram={`${initB}&${initG}`}
          ribbonColor="#1f4d3b"
          ribbonEdge="#c89a45"
          pinColor="#f5d98e"
          accentHex="#e5be6a"
          previewInsideImage={GOLDEN_DOME_SCENES.walkRear}
          onStartMusic={() => {
            const audio = audioRef.current;
            if (audio && musicUrl) {
              audio.volume = 0.5;
              void audio.play().then(() => setMusicOn(true)).catch(() => {});
            }
          }}
          onOpened={() => {
            setDoorOpened(true);
            window.setTimeout(() => scrollToSlide(0), 60);
          }}
        />
      )}

      <StoryTopChrome
        title={`${bride} & ${groom}`}
        subtitle="Ivory Gold · Golden Dome"
        accentHex="#f5d98e"
        pillBg="rgba(22, 46, 36, 0.58)"
        ctaGradient="linear-gradient(135deg, #1f6148 0%, #287558 100%)"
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
        accentHex="#f5d98e"
        onSelect={scrollToSlide}
      />

      <div
        ref={deckRef}
        className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory scroll-smooth"
      >
        {/* SLIDE 1: Courtyard Meet */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.coupleMeet}
            alt="Couple meeting in sunlit golden dome mosque courtyard"
            isActive={activeIdx === 0}
            preservePortraitCoords
            bgTint="#203744"
          >
            <div className="absolute inset-x-0 top-0 h-[38%] bg-gradient-to-b from-[#3d7db4]/52 via-[#70a6cf]/18 to-transparent pointer-events-none" />
            <div className="absolute inset-x-4 top-[11%] text-center">
              <p
                className="font-arabic text-[32px] sm:text-[36px] leading-snug drop-shadow-[0_2px_10px_rgba(32,20,6,0.45)]"
                style={{ color: '#f3cb6c', WebkitTextStroke: '0.4px #785012' }}
              >
                بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
              </p>
              <p className="mt-1 font-display italic text-sm font-semibold text-[#182633] drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)]">
                In the name of Allah, the most Beneficent,
                <br />
                the most Merciful
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue label="Swipe Up" accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(1)} />
        </section>

        {/* SLIDE 2: Rear Walk Toward Golden Dome */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.walkRear}
            alt="Groom and bride walking toward golden dome mosque"
            isActive={activeIdx === 1}
            preservePortraitCoords
            bgTint="#203744"
          >
            <div className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-[#3b7ab0]/48 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-x-4 top-[11%] text-center">
              <p className="font-script text-[48px] sm:text-[54px] leading-none text-white drop-shadow-[0_4px_14px_rgba(20,30,45,0.65)]">
                {bride}
              </p>
              <p className="font-display italic text-lg text-[#f5d98e] drop-shadow">&amp;</p>
              <p className="font-script text-[48px] sm:text-[54px] leading-none text-white drop-shadow-[0_4px_14px_rgba(20,30,45,0.65)]">
                {groom}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(2)} />
        </section>

        {/* SLIDE 3: Gold-Inlaid Mosque Arches */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.archCorridor}
            alt="Couple walking beneath sunlit white and gold marble arches"
            isActive={activeIdx === 2}
            preservePortraitCoords
            bgTint="#2f271a"
          >
            <div className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-[#faf4e8]/82 via-[#faf4e8]/32 to-transparent pointer-events-none" />
            <div className="absolute inset-x-5 top-[13%] text-center">
              <p className="font-arabic text-[32px] sm:text-[36px] text-[#2c2216] drop-shadow-[0_1px_10px_rgba(255,255,255,0.95)]">
                فِي الدُّنْيَا وَالْآخِرَةِ
              </p>
              <p className="mt-1 font-display italic text-sm font-semibold text-[#3f311d] drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)]">
                In this world and the next.
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(3)} />
        </section>

        {/* SLIDE 4: Indoor Chandeliers & White Rose Arch */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.roseBench}
            alt="Groom by white rose arch and bride seated beneath crystal chandeliers"
            isActive={activeIdx === 3}
            preservePortraitCoords
            bgTint="#2c2419"
          >
            <div className="absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-[#fffaf0]/88 via-[#fffaf0]/46 to-transparent pointer-events-none" />
            <div className="absolute inset-x-4 top-[11%] text-center">
              <p className="font-arabic text-[22px] sm:text-[26px] leading-snug text-[#1f1b17] drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)]">
                وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا
              </p>
              <p className="mt-1 font-display italic text-xs font-semibold text-[#2a2117] px-2 drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)]">
                And of His Signs is that He created for you mates that you may find tranquillity in them.
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(4)} />
        </section>

        {/* SLIDE 5: Ornate Gold Frame — Names & Parents */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.hallFrame}
            alt="Sunlit chandelier hall with tall arched greenery window"
            isActive={activeIdx === 4}
            bgTint="#282014"
          >
            <div className="w-[88%] max-w-md px-6 py-8 flex flex-col items-center justify-center text-center shadow-[0_24px_70px_rgba(40,26,8,0.42)]"
              style={{
                background: 'linear-gradient(180deg, rgba(255,253,248,0.96) 0%, rgba(249,241,225,0.95) 55%, rgba(244,232,210,0.95) 100%)',
                border: '2.5px solid #c99a42',
                borderRadius: '44% 44% 22px 22px / 18% 18% 22px 22px',
                boxShadow: 'inset 0 0 0 5px #fcf7ec, inset 0 0 0 6.5px rgba(201,154,66,0.58), 0 24px 60px rgba(48,32,10,0.34)',
              }}
            >
              <div className="mx-auto w-16 h-16 rounded-full border border-[#c89a45]/60 bg-[#fdf8ee] flex items-center justify-center shadow-inner mb-3">
                <span className="font-display text-3xl font-bold tracking-tight text-[#b28228]">
                  {initB}<span className="font-script text-2xl mx-0.5 text-[#8d6116]">&amp;</span>{initG}
                </span>
              </div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#8a611c]">
                {brideParents}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed font-semibold uppercase tracking-[0.06em] text-[#3a2d1e]">
                Cordially invite you to join the auspicious occasion of the Nikah ceremony of our beloved daughter
              </p>
              <div className="py-3 space-y-1">
                <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-[#9f701d] leading-tight">
                  {bride}
                </h2>
                <p className="font-script text-2xl text-[#3c2d1b] leading-none">Weds</p>
                <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-[#9f701d] leading-tight">
                  {groom}
                </h2>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#453624] leading-relaxed">
                {groomParents}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(5)} />
        </section>

        {/* SLIDE 6: Ornate Gold Frame — Timings */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={GOLDEN_DOME_SCENES.hallFrame}
            alt="Sunlit chandelier hall backdrop"
            isActive={activeIdx === 5}
            bgTint="#282014"
          >
            <div className="w-[88%] max-w-md px-6 py-8 flex flex-col items-center justify-center text-center space-y-3"
              style={{
                background: 'linear-gradient(180deg, rgba(255,253,248,0.96) 0%, rgba(249,241,225,0.95) 55%, rgba(244,232,210,0.95) 100%)',
                border: '2.5px solid #c99a42',
                borderRadius: '44% 44% 22px 22px / 18% 18% 22px 22px',
                boxShadow: 'inset 0 0 0 5px #fcf7ec, inset 0 0 0 6.5px rgba(201,154,66,0.58), 0 24px 60px rgba(48,32,10,0.34)',
              }}
            >
              <p className="font-arabic text-3xl leading-none text-[#a37420]">اِنْ شَاءَ اللّٰهُ</p>
              <p className="font-display text-sm font-bold tracking-[0.22em] text-[#9b6e1d]">
                {dateMeta.year}
              </p>
              <div className="flex items-center justify-center gap-3 border-y border-[#c89a45]/45 py-1.5 w-full max-w-[260px]">
                <span className="text-[10px] font-bold tracking-[0.14em] text-[#463623]">
                  {dateMeta.weekday}
                </span>
                <span className="font-display text-3xl font-bold text-[#9f701d] leading-none">
                  {dateMeta.day}
                </span>
                <span className="text-[10px] font-bold tracking-[0.14em] text-[#463623]">
                  {dateMeta.month}
                </span>
              </div>
              <div className="w-full space-y-1.5 pt-1 text-xs font-semibold text-[#33271a]">
                {scheduleEvents.slice(0, 4).map((ev, i) => (
                  <div key={i} className="flex items-center gap-2 w-full">
                    <span className="uppercase tracking-wider truncate shrink-0 max-w-[55%] text-left">
                      {ev.name}
                    </span>
                    <span className="flex-1 border-b border-dotted border-[#b38c45]/60" />
                    <span className="tabular-nums shrink-0 text-[#865e1a]">{ev.time}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <p className="font-display italic text-xs font-semibold text-[#473827]">Venue:</p>
                <p className="font-display text-base font-bold uppercase tracking-wide text-[#241b12]">
                  {venue}
                </p>
                <p className="text-[11px] text-[#5c4d3a]">{address}</p>
              </div>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(6)} />
        </section>

        {/* SLIDE 7: Stylized Couple Facing Forward -> Turning */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden bg-[#2b2217]">
          <div className="relative h-full w-full flex items-center justify-center overflow-hidden">
            <img
              src={turnCouple ? GOLDEN_DOME_SCENES.coupleTurn : GOLDEN_DOME_SCENES.coupleFront}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl brightness-[0.8] hidden md:block"
            />
            <div className="relative h-full w-full md:w-auto md:aspect-[9/16] md:shadow-[0_0_90px_rgba(0,0,0,0.45)] overflow-hidden">
              <img
                src={GOLDEN_DOME_SCENES.coupleFront}
                alt="Bride and groom standing side by side"
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1200ms] ${
                  turnCouple ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <img
                src={GOLDEN_DOME_SCENES.coupleTurn}
                alt="Bride and groom turning toward each other"
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1200ms] ${
                  turnCouple ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-[#fffaf0]/88 via-[#fffaf0]/44 to-transparent pointer-events-none" />
              <div className="absolute inset-x-6 top-[12%] text-center">
                <p className="font-display text-lg font-bold uppercase tracking-wide text-[#1f1912] leading-snug drop-shadow-[0_1px_10px_rgba(255,255,255,0.95)]">
                  We look forward to your gracious presence and prayers
                </p>
                {contactPhone && (
                  <p className="mt-2 text-xs font-bold text-[#4c3a23] tracking-wider">
                    Mob: {contactPhone}
                  </p>
                )}
              </div>
            </div>
          </div>
          <StoryScrollCue label="Save The Date" accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(7)} />
        </section>

        {/* SLIDE 8: Scratch Card + Heart Save-The-Date Calendar */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={GOLDEN_DOME_SCENES.roseBench}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.42]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl">
              <HeartDateScratchSection
                dateStr={invite.date || '2026-02-22'}
                timeStr={scheduleEvents[0]?.time || '07:30 PM'}
                coupleLabel={`${bride} & ${groom}`}
                accentHex="#c89a45"
                heartColor="#8f1d28"
                inkHex="#2c2219"
                surfaceBg="linear-gradient(155deg, rgba(255,251,242,0.94) 0%, rgba(244,234,214,0.93) 100%)"
              />
            </div>
          </div>
          <StoryScrollCue label="Venue & QR" accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(8)} />
        </section>

        {/* SLIDE 9: Programme & Venue Map QR */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={GOLDEN_DOME_SCENES.archCorridor}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.4]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl space-y-3.5"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,251,242,0.93) 0%, rgba(244,234,214,0.91) 100%)',
                  borderColor: 'rgba(200, 154, 69, 0.55)',
                }}
              >
                <h3 className="font-display text-2xl font-semibold text-[#1b362b] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#9b6e1d]" />
                  Wedding Programme
                </h3>
                <div className="space-y-2.5">
                  {scheduleEvents.map((ev, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-white/75 border border-[#c89a45]/30 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-[#1d3229] truncate">{ev.name}</p>
                        {ev.subtitle && <p className="text-[11px] text-[#5e5449] truncate">{ev.subtitle}</p>}
                      </div>
                      <p className="text-xs font-bold text-[#9b6e1d] tabular-nums shrink-0">{ev.time}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl flex flex-col items-center justify-between text-center space-y-3"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,251,242,0.93) 0%, rgba(244,234,214,0.91) 100%)',
                  borderColor: 'rgba(200, 154, 69, 0.55)',
                }}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9b6e1d]">
                    Venue &amp; Directions
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#1b362b] mt-0.5">{venue}</h3>
                  <p className="text-xs text-[#4f463c]">{address}</p>
                </div>
                {qrDataUrl && (
                  <div className="p-2.5 rounded-2xl bg-white border border-[#c89a45]/45 shadow-md">
                    <img src={qrDataUrl} alt="Google Maps QR code" className="w-32 h-32 sm:w-36 sm:h-36" />
                  </div>
                )}
                <div className="w-full flex gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl glass-holo-active text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4 text-[#f7dca0]" />
                    Open Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare()}
                    className="py-2.5 px-3.5 rounded-xl bg-white/85 hover:bg-white border border-[#c89a45]/45 text-xs font-semibold text-[#1e352b] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#1f8a58]" /> : <Share2 className="w-4 h-4 text-[#9b6e1d]" />}
                    {copied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <StoryScrollCue label="RSVP" accentHex="#f5d98e" pillBg="rgba(22, 46, 36, 0.6)" onClick={() => scrollToSlide(9)} />
        </section>

        {/* SLIDE 10: Final RSVP */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={GOLDEN_DOME_SCENES.walkRear}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.36]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-10 overflow-y-auto">
            <div
              className="w-full max-w-lg rounded-3xl p-5 sm:p-7 border backdrop-blur-xl shadow-2xl space-y-4"
              style={{
                background: 'linear-gradient(155deg, rgba(255,251,242,0.94) 0%, rgba(244,234,214,0.93) 100%)',
                borderColor: 'rgba(200, 154, 69, 0.6)',
              }}
            >
              <div className="text-center space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9b6e1d]">
                  R.S.V.P. · All Relatives &amp; Friends
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#1b362b]">
                  Confirm Your Presence
                </h3>
                <p className="font-script text-2xl text-[#9b6e1d]">
                  {bride} &amp; {groom}
                </p>
              </div>

              {rsvpSubmitted ? (
                <div className="p-5 rounded-2xl bg-[#eaf8f0] border border-[#3aa673]/40 text-center space-y-2">
                  <Check className="w-8 h-8 text-[#1f8a58] mx-auto" />
                  <p className="font-display text-2xl font-semibold text-[#174d35]">
                    JazakAllah Khair, {rsvpName}!
                  </p>
                  <p className="text-xs text-[#2b5e46]">
                    Your RSVP ({rsvpGuests} guest{rsvpGuests === '1' ? '' : 's'}) &amp; duas have been noted.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpSubmitted(false)}
                    className="text-xs font-semibold text-[#8d6116] underline cursor-pointer"
                  >
                    Update Response
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (rsvpName.trim()) setRsvpSubmitted(true);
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
                            ? 'glass-holo-active'
                            : 'bg-white/75 border-[#c89a45]/35 text-[#383028]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={rsvpBlessing}
                    onChange={(e) => setRsvpBlessing(e.target.value)}
                    placeholder="Write a warm blessing / dua for the couple (optional)"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="submit"
                      className="flex-1 min-w-[160px] py-3 px-5 rounded-xl glass-holo-active text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <Send className="w-4 h-4 text-[#f7dca0]" />
                      Confirm RSVP
                    </button>
                    {contactPhone && (
                      <a
                        href={`https://wa.me/${contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Assalamu Alaikum! Confirming RSVP for ${bride} & ${groom}'s Nikah.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-3 px-4 rounded-xl bg-white/85 hover:bg-white border border-[#c89a45]/45 text-xs font-semibold text-[#1f5c45] inline-flex items-center gap-1.5"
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

export default GoldenDomeNikahStory;
