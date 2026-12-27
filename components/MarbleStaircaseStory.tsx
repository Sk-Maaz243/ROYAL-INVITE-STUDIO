import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CameraOff,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { MARBLE_STAIR_SCENES } from '../lib/cinematicAssets';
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

interface MarbleStaircaseStoryProps {
  invite: InviteData;
  isDemo?: boolean;
  fullscreenModal?: boolean;
  onBack?: () => void;
  onUseThisDesign?: () => void;
}

const SLIDES: SlideMeta[] = [
  { id: 'staircase-ascent', label: 'Staircase' },
  { id: 'pedestal-stage', label: 'Stage' },
  { id: 'embossed-cover', label: 'Card Cover' },
  { id: 'opened-card', label: 'Invitation' },
  { id: 'scratch-calendar', label: 'Save Date' },
  { id: 'schedule-map', label: 'Venue QR' },
  { id: 'rsvp', label: 'RSVP' },
];

function parseDateMeta(isoDate?: string): {
  weekday: string;
  day: string;
  monthShort: string;
  year: string;
  full: string;
} {
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date('2025-12-28T12:00:00');
  if (Number.isNaN(d.getTime())) {
    return {
      weekday: 'SUNDAY',
      day: '28',
      monthShort: 'DEC',
      year: '2025',
      full: '28 December 2025',
    };
  }
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    monthShort: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    year: String(d.getFullYear()),
    full: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

function getInitial(name: string, fallback: string): string {
  return (name.trim()[0] || fallback).toUpperCase();
}

export const MarbleStaircaseStory: React.FC<MarbleStaircaseStoryProps> = ({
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

  const groom = invite.groom?.trim() || 'Samir';
  const bride = invite.bride?.trim() || 'Fatima';
  const initG = getInitial(groom, 'S');
  const initB = getInitial(bride, 'F');
  const venue = invite.venue?.trim() || 'Het Paleis';
  const address = invite.address?.trim() || '4534 AD, Mergenweg 2B, Ekeren';
  const eventTime = invite.time?.trim() || '18.00';
  const mapsUrl =
    invite.maps?.trim() && /^https:\/\//i.test(invite.maps.trim())
      ? invite.maps.trim()
      : `https://maps.google.com/?q=${encodeURIComponent(`${venue} ${address}`)}`;
  const contactPhone = invite.whatsapp?.trim() || '';
  const isHindu = invite.weddingTraditionChoice === 'hindu';
  const dateMeta = useMemo(() => parseDateMeta(invite.date), [invite.date]);

  const scheduleEvents = useMemo(() => {
    if (Array.isArray(invite.events) && invite.events.length > 0) return invite.events;
    return [
      { name: 'Wedding Ceremony', date: dateMeta.full, time: eventTime, subtitle: venue },
      { name: 'Dinner & Reception', date: dateMeta.full, time: '20:00', subtitle: 'Crystal Hall' },
    ];
  }, [invite.events, dateMeta.full, eventTime, venue]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(mapsUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#4a3a26', light: '#fdfaf6' },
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
      audio.volume = 0.45;
      void audio.play().then(() => setMusicOn(true)).catch(() => {});
    }
  };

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
    <div className="fixed inset-0 z-[120] h-[100dvh] w-full overflow-hidden bg-[#2b201c] text-[#352b24]">
      {musicUrl && <audio ref={audioRef} src={musicUrl} loop preload="none" />}

      {!doorOpened && (
        <RibbonPinGate
          key={gateKey}
          variant="blush-palace"
          cityLabel="Pearl Blush · Marble Palace"
          coupleLabel={`${groom} & ${bride}`}
          monogram={`${initG}&${initB}`}
          ribbonColor="#7a4a4e"
          ribbonEdge="#c89a9e"
          pinColor="#f7dfd4"
          accentHex="#e6b89c"
          previewInsideImage={MARBLE_STAIR_SCENES.stairs}
          onStartMusic={() => {
            const audio = audioRef.current;
            if (audio && musicUrl) {
              audio.volume = 0.45;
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
        title={`${groom} & ${bride}`}
        subtitle="Pearl Blush · Marble Staircase"
        accentHex="#f2d084"
        pillBg="rgba(48, 35, 30, 0.58)"
        ctaGradient="linear-gradient(135deg, #523c31 0%, #6d5041 100%)"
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
        accentHex="#f2d084"
        onSelect={scrollToSlide}
      />

      <div
        ref={deckRef}
        className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory scroll-smooth"
      >
        {/* SLIDE 1: Grand Marble Staircase */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={MARBLE_STAIR_SCENES.stairs}
            alt="Grand white marble staircase lined with dusty pink roses beneath crystal chandeliers"
            isActive={activeIdx === 0}
            bgTint="#2f2520"
          >
            <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#2a1f19]/75 via-[#2a1f19]/28 to-transparent pointer-events-none" />
            <div className="mt-auto mb-24 text-center px-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4dfba]">
                You Are Cordially Invited
              </p>
              <h1 className="mt-1 font-script text-6xl sm:text-7xl text-[#fff8ee] drop-shadow-[0_4px_18px_rgba(0,0,0,0.48)]">
                {initG} &amp; {initB}
              </h1>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue label="Swipe Up" accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(1)} />
        </section>

        {/* SLIDE 2: Pedestal Stage */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={MARBLE_STAIR_SCENES.pedestal}
            alt="Reception stage with cream satin draped table and dusty pink floral urns"
            isActive={activeIdx === 1}
            preservePortraitCoords
            bgTint="#2f2520"
          >
            <div
              className="absolute left-1/2 top-[51%] -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-[3/4] rounded-[3px] flex flex-col items-center justify-center"
              style={{
                background: 'radial-gradient(circle at 30% 20%, #fffefd 0%, #f5efe9 65%, #e9dfd7 100%)',
                boxShadow: '0 14px 32px rgba(56,36,28,0.3), inset 0 0 0 1px rgba(255,255,255,0.9)',
              }}
            >
              <span
                className="font-script text-[26px] leading-none"
                style={{
                  background: 'linear-gradient(135deg, #8b6a2c 0%, #e4c171 50%, #9b732d 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {initG}&amp;{initB}
              </span>
              <span className="mt-1 h-px w-8 bg-[#c8a665]/60" />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#2a1f19]/64 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-x-6 bottom-[17%] text-center">
              <p className="font-display text-lg tracking-[0.14em] uppercase text-[#fff7ec] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                {venue}
              </p>
              <p className="text-xs text-[#f0dfd0] mt-0.5">
                {dateMeta.day} {dateMeta.monthShort} {dateMeta.year}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(2)} />
        </section>

        {/* SLIDE 3: Embossed Gold-Foil Card Cover */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={MARBLE_STAIR_SCENES.pedestal}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.68]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center p-6">
            <button
              type="button"
              onClick={() => scrollToSlide(3)}
              className="relative w-[84vw] max-w-[340px] aspect-[3/4.1] rounded-sm overflow-hidden cursor-pointer shadow-[0_30px_70px_rgba(40,26,18,0.42)] hover:scale-[1.02] transition"
              style={{
                background: 'radial-gradient(ellipse at 25% 18%, #ffffff 0%, #f4efea 56%, #eae1da 100%)',
              }}
              aria-label="Open embossed wedding invitation card"
            >
              <div className="relative z-10 h-full flex flex-col items-center justify-center px-6">
                <div className="flex items-center justify-center gap-1 select-none">
                  <span
                    className="font-script text-[86px] leading-none"
                    style={{
                      background: 'linear-gradient(150deg, #7d5c20 0%, #f0cf7d 38%, #a67c2c 68%, #e9c979 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {initG}
                  </span>
                  <span
                    className="font-script text-[48px] mx-1 translate-y-2"
                    style={{
                      background: 'linear-gradient(150deg, #8b6826 0%, #f3d78a 48%, #9b7329 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    &amp;
                  </span>
                  <span
                    className="font-script text-[86px] leading-none translate-y-5"
                    style={{
                      background: 'linear-gradient(150deg, #7d5c20 0%, #f0cf7d 38%, #a67c2c 68%, #e9c979 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {initB}
                  </span>
                </div>
                <p className="mt-12 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#8d714a]">
                  Tap or Swipe to Open
                </p>
              </div>
            </button>
          </div>
          <StoryScrollCue accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(3)} />
        </section>

        {/* SLIDE 4: Opened Textured White Invitation Card */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={MARBLE_STAIR_SCENES.pedestal}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.6]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center p-4 sm:p-6">
            <div
              className="relative w-full max-w-[390px] rounded-sm px-6 py-8 text-center shadow-[0_30px_70px_rgba(40,26,18,0.38)]"
              style={{
                background: 'radial-gradient(ellipse at 50% 15%, #ffffff 0%, #f6f1eb 58%, #ece4dc 100%)',
              }}
            >
              <div className="space-y-2.5 text-[#382d25]">
                {!isHindu && (
                  <p className="font-arabic text-[22px] text-[#3a3028] leading-snug">
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </p>
                )}
                <div className="flex items-center justify-center gap-0.5 py-0.5">
                  <span
                    className="font-script text-[54px] leading-none"
                    style={{
                      background: 'linear-gradient(150deg, #7d5c20 0%, #f0cf7d 42%, #9a7026 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {initG}
                  </span>
                  <span
                    className="font-script text-[32px] translate-y-1 mx-0.5"
                    style={{
                      background: 'linear-gradient(150deg, #8b6826 0%, #f2d586 50%, #9b7329 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    &amp;
                  </span>
                  <span
                    className="font-script text-[54px] leading-none translate-y-1"
                    style={{
                      background: 'linear-gradient(150deg, #7d5c20 0%, #f0cf7d 42%, #9a7026 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {initB}
                  </span>
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#55473c]">
                  You are invited to our wedding
                </p>
                <h2 className="font-display text-2xl font-semibold uppercase tracking-[0.18em] text-[#2e241d]">
                  {groom} <span className="text-[#b58b3c] mx-1">·</span> {bride}
                </h2>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#6b5d52]">
                  {invite.message || 'Your presence means the world to us'}
                </p>
                <div className="py-2 flex items-center justify-center gap-3">
                  <span className="border-y border-[#4f4238]/55 py-1.5 px-2 text-[9.5px] font-semibold tracking-[0.16em] min-w-[74px]">
                    {dateMeta.weekday}
                  </span>
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[9.5px] font-semibold tracking-[0.16em] text-[#4a3e34]">
                      {dateMeta.monthShort}
                    </span>
                    <span className="font-display text-[28px] font-medium text-[#2c221b] tabular-nums my-0.5">
                      {dateMeta.day}
                    </span>
                    <span className="text-[9.5px] font-semibold tracking-[0.16em] text-[#4a3e34] tabular-nums">
                      {dateMeta.year}
                    </span>
                  </div>
                  <span className="border-y border-[#4f4238]/55 py-1.5 px-2 text-[9.5px] font-semibold tracking-[0.16em] tabular-nums min-w-[74px]">
                    {eventTime}
                  </span>
                </div>
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#2f251e]">
                    {venue}
                  </p>
                  <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#5e5147]">
                    {address}
                  </p>
                </div>
                {!isHindu && (
                  <p className="font-script text-[17px] leading-snug text-[#4d4137] pt-1">
                    Baaraka Allahoe laka, wa baaraka alayka wa djama’a baynakoemaa fie gayr.
                  </p>
                )}
                <div className="pt-1 flex flex-col items-center gap-1">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#55473c]">
                    We kindly request no pictures &amp; videos
                  </p>
                  <span className="w-7 h-7 rounded-full border border-[#4f4238]/50 inline-flex items-center justify-center text-[#3d3128]">
                    <CameraOff className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
          <StoryScrollCue label="Save The Date" accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(4)} />
        </section>

        {/* SLIDE 5: Scratch Card + Heart Save-The-Date Calendar */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={MARBLE_STAIR_SCENES.stairs}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.42]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl">
              <HeartDateScratchSection
                dateStr={invite.date || '2025-12-28'}
                timeStr={scheduleEvents[0]?.time || eventTime}
                coupleLabel={`${groom} & ${bride}`}
                accentHex="#b9934c"
                heartColor="#8c4e5c"
                inkHex="#352b24"
                surfaceBg="linear-gradient(155deg, rgba(255,252,248,0.94) 0%, rgba(242,232,226,0.93) 100%)"
              />
            </div>
          </div>
          <StoryScrollCue label="Venue & QR" accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(5)} />
        </section>

        {/* SLIDE 6: Event Schedule + Venue Map QR */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={MARBLE_STAIR_SCENES.pedestal}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.42]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl space-y-3.5"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,252,248,0.93) 0%, rgba(242,232,226,0.91) 100%)',
                  borderColor: 'rgba(185, 147, 76, 0.5)',
                }}
              >
                <h3 className="font-display text-2xl font-semibold text-[#332920] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#9b7430]" />
                  Event Schedule
                </h3>
                <div className="space-y-2.5">
                  {scheduleEvents.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-2xl bg-white/75 border border-[#b9934c]/25 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-[#2f251e] truncate">{ev.name}</p>
                        {ev.subtitle && <p className="text-[11px] text-[#66584d] truncate">{ev.subtitle}</p>}
                      </div>
                      <p className="text-xs font-bold text-[#9b7430] tabular-nums shrink-0">{ev.time}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl flex flex-col items-center justify-between text-center space-y-3"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,252,248,0.93) 0%, rgba(242,232,226,0.91) 100%)',
                  borderColor: 'rgba(185, 147, 76, 0.5)',
                }}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9b7430]">
                    Venue &amp; Directions
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#332920] mt-0.5">{venue}</h3>
                  <p className="text-xs text-[#5f5247]">{address}</p>
                </div>
                {qrDataUrl && (
                  <div className="p-2.5 rounded-2xl bg-white border border-[#b9934c]/40 shadow-sm">
                    <img src={qrDataUrl} alt="Google Maps QR code" className="w-32 h-32 sm:w-36 sm:h-36" />
                  </div>
                )}
                <div className="w-full flex gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#523c31] to-[#6d5041] text-[#fff6e5] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4 text-[#f2d084]" />
                    Open Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare()}
                    className="py-2.5 px-3.5 rounded-xl bg-white/85 hover:bg-white border border-[#b9934c]/40 text-xs font-semibold text-[#3b2f26] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#1f8a58]" /> : <Share2 className="w-4 h-4 text-[#9b7430]" />}
                    {copied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <StoryScrollCue label="RSVP" accentHex="#f2d084" pillBg="rgba(48, 35, 30, 0.6)" onClick={() => scrollToSlide(6)} />
        </section>

        {/* SLIDE 7: Final RSVP */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={MARBLE_STAIR_SCENES.stairs}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.38]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-10 overflow-y-auto">
            <div
              className="w-full max-w-lg rounded-3xl p-5 sm:p-7 border backdrop-blur-xl shadow-2xl space-y-4"
              style={{
                background: 'linear-gradient(155deg, rgba(255,252,248,0.94) 0%, rgba(242,232,226,0.93) 100%)',
                borderColor: 'rgba(185, 147, 76, 0.55)',
              }}
            >
              <div className="text-center space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9b7430]">
                  R.S.V.P.
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#332920]">
                  Confirm Your Presence
                </h3>
                <p className="font-script text-2xl text-[#9b7430]">
                  {groom} &amp; {bride}
                </p>
              </div>

              {rsvpDone ? (
                <div className="p-5 rounded-2xl bg-[#f1faf4] border border-[#3aa673]/35 text-center space-y-2">
                  <Check className="w-8 h-8 text-[#1f8a58] mx-auto" />
                  <p className="font-display text-2xl font-semibold text-[#174d35]">
                    Thank you, {rsvpName}!
                  </p>
                  <p className="text-xs text-[#2b5e46]">
                    Your RSVP ({rsvpGuests} guest{rsvpGuests === '1' ? '' : 's'}) has been noted for {groom} &amp; {bride}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpDone(false)}
                    className="text-xs font-semibold text-[#8d6826] underline cursor-pointer"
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
                      { key: 'no' as const, label: 'With Blessings' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setRsvpStatus(opt.key)}
                        className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                          rsvpStatus === opt.key
                            ? 'bg-[#523c31] border-[#d6b26a] text-[#fff6e5]'
                            : 'bg-white/80 border-[#b9934c]/35 text-[#42362d]'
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
                    placeholder="Write a warm wish for the couple (optional)"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="submit"
                      className="flex-1 min-w-[160px] py-3 px-5 rounded-xl bg-gradient-to-r from-[#523c31] to-[#6d5041] text-[#fff6e5] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <Send className="w-4 h-4 text-[#f2d084]" />
                      Confirm RSVP
                    </button>
                    {contactPhone && (
                      <a
                        href={`https://wa.me/${contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Confirming RSVP for ${groom} & ${bride}'s wedding at ${venue}.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-3 px-4 rounded-xl bg-white/85 hover:bg-white border border-[#b9934c]/40 text-xs font-semibold text-[#523c31] inline-flex items-center gap-1.5"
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

export default MarbleStaircaseStory;
