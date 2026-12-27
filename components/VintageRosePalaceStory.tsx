import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { VINTAGE_ROSE_SCENES } from '../lib/cinematicAssets';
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

interface VintageRosePalaceStoryProps {
  invite: InviteData;
  isDemo?: boolean;
  fullscreenModal?: boolean;
  onBack?: () => void;
  onUseThisDesign?: () => void;
}

const SLIDES: SlideMeta[] = [
  { id: 'floral-title', label: 'Cover' },
  { id: 'lineage-oval', label: 'Families' },
  { id: 'palace-schedule', label: 'Timings' },
  { id: 'portrait-hashtag', label: 'Couple' },
  { id: 'scratch-calendar', label: 'Save Date' },
  { id: 'schedule-map', label: 'Venue QR' },
  { id: 'rsvp', label: 'RSVP' },
];

function parseDateParts(isoDate?: string): {
  weekday: string;
  dotDate: string;
  full: string;
} {
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date('2024-08-08T12:00:00');
  if (Number.isNaN(d.getTime())) {
    return {
      weekday: 'thursday',
      dotDate: '08 . 08 . 2024',
      full: '8 August 2024',
    };
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase(),
    dotDate: `${dd} . ${mm} . ${yyyy}`,
    full: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}

function firstWord(full: string, fallback: string): string {
  return (full.trim().split(/\s+/)[0] || fallback).trim();
}

export const VintageRosePalaceStory: React.FC<VintageRosePalaceStoryProps> = ({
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

  const groomFull = invite.groom?.trim() || 'Jason Fernando Widodo';
  const brideFull = invite.bride?.trim() || 'Agatha Christie Noviana';
  const groomShort = firstWord(groomFull, 'Jason');
  const brideShort = firstWord(brideFull, 'Agatha');
  const groomParents =
    invite.groom_of?.trim() ||
    'Son of Mr. Sudomo Widodo & Mrs. Marsheline Angela Laurensia';
  const brideParents =
    invite.bride_of?.trim() ||
    'Daughter of Mr. David Hartono & Mrs. Liena';
  const venue = invite.venue?.trim() || 'Ballroom Borneo Emerald Hotel';
  const address = invite.address?.trim() || 'Jl. Dr. Sutomo No. 68';
  const hashtag =
    invite.familyMessage?.trim()?.startsWith('#')
      ? invite.familyMessage.trim()
      : `#${groomShort.slice(0, 3).toUpperCase()}for${brideShort.toUpperCase()}`;
  const mapsUrl =
    invite.maps?.trim() && /^https:\/\//i.test(invite.maps.trim())
      ? invite.maps.trim()
      : `https://maps.google.com/?q=${encodeURIComponent(`${venue} ${address}`)}`;
  const contactPhone = invite.whatsapp?.trim() || '';
  const dateMeta = useMemo(() => parseDateParts(invite.date), [invite.date]);

  const portraitUrl = useMemo(() => {
    if (invite.photo?.trim()) return invite.photo.trim();
    const vp = Array.isArray(invite.venuePhotos) ? invite.venuePhotos : [];
    const found = vp.find((p) => p?.url?.trim());
    if (found?.url) return found.url.trim();
    return VINTAGE_ROSE_SCENES.couplePortrait;
  }, [invite.photo, invite.venuePhotos]);

  const scheduleEvents = useMemo(() => {
    if (Array.isArray(invite.events) && invite.events.length > 0) return invite.events;
    return [
      {
        name: 'Holy Matrimony',
        date: dateMeta.full,
        time: '12.00 PM',
        subtitle: 'Grand Sanctuary · Main Hall',
      },
      {
        name: 'Wedding Reception',
        date: dateMeta.full,
        time: '17.00 PM',
        subtitle: `${venue} · ${address}`,
      },
    ];
  }, [invite.events, dateMeta.full, venue, address]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(mapsUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#6d3d44', light: '#fff9f9' },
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
    <div className="fixed inset-0 z-[120] h-[100dvh] w-full overflow-hidden bg-[#3c2327] text-[#4b2d31]">
      {musicUrl && <audio ref={audioRef} src={musicUrl} loop preload="none" />}

      {!doorOpened && (
        <RibbonPinGate
          key={gateKey}
          variant="french-glass"
          cityLabel="Vintage Rose · Satin Bow Suite"
          coupleLabel={`${groomShort} & ${brideShort}`}
          monogram={`${(groomShort[0] || 'J').toUpperCase()}&${(brideShort[0] || 'A').toUpperCase()}`}
          ribbonColor="#1f1b1d"
          ribbonEdge="#4f464a"
          pinColor="#f7dec8"
          accentHex="#e8b9a8"
          previewInsideImage={VINTAGE_ROSE_SCENES.coverArch}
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
        title={`${groomShort} & ${brideShort}`}
        subtitle="Vintage Rose & Butterflies"
        accentHex="#f4ccd2"
        pillBg="rgba(60, 35, 39, 0.56)"
        ctaGradient="linear-gradient(135deg, #8f4c58 0%, #b26a77 100%)"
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
        accentHex="#f4ccd2"
        onSelect={scrollToSlide}
      />

      <div
        ref={deckRef}
        className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory scroll-smooth"
      >
        {/* SLIDE 1: Watercolor Floral Arch Cover */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={VINTAGE_ROSE_SCENES.coverArch}
            alt="Watercolor blush rose archway with delicate white butterflies"
            isActive={activeIdx === 0}
            preservePortraitCoords
            bgTint="#3b2328"
          >
            <div className="absolute inset-x-10 bottom-[16%] text-center space-y-1">
              <p className="font-display text-xs uppercase tracking-[0.26em] text-[#5e3a3e]">
                The Wedding Of
              </p>
              <h1 className="font-script text-[54px] sm:text-[62px] leading-[0.9] text-[#a87e42] drop-shadow-[0_1px_12px_rgba(255,255,255,0.96)]">
                {groomShort}
              </h1>
              <p className="font-display text-xs uppercase tracking-[0.28em] text-[#5e3a3e]">AND</p>
              <h1 className="font-script text-[54px] sm:text-[62px] leading-[0.9] text-[#a87e42] drop-shadow-[0_1px_12px_rgba(255,255,255,0.96)]">
                {brideShort}
              </h1>
              <p className="pt-1.5 font-display text-sm font-semibold tracking-[0.22em] text-[#4b2d31] tabular-nums">
                {dateMeta.dotDate}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue label="Swipe Up" accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.56)" onClick={() => scrollToSlide(1)} />
        </section>

        {/* SLIDE 2: Pastel Palace Oval Frame */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={VINTAGE_ROSE_SCENES.palacePuppies}
            alt="Pastel European palace with gold scalloped oval frame"
            isActive={activeIdx === 1}
            preservePortraitCoords
            bgTint="#3b2328"
          >
            <div className="absolute inset-x-[15%] top-[34.5%] bottom-[34%] flex flex-col items-center justify-center text-center px-3 space-y-1">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#5c3c40] leading-tight">
                Save the Date
                <br />
                For the Wedding Of
              </p>
              <h2 className="font-display text-[15px] sm:text-[17px] font-bold uppercase tracking-wide text-[#9f7337] leading-tight pt-0.5">
                {groomFull}
              </h2>
              <p className="text-[8.5px] font-medium text-[#5a3b3f] leading-snug">{groomParents}</p>
              <p className="font-display text-[9px] uppercase tracking-[0.24em] text-[#6d464b] py-0.5">
                AND
              </p>
              <h2 className="font-display text-[15px] sm:text-[17px] font-bold uppercase tracking-wide text-[#9f7337] leading-tight">
                {brideFull}
              </h2>
              <p className="text-[8.5px] font-medium text-[#5a3b3f] leading-snug">{brideParents}</p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.56)" onClick={() => scrollToSlide(2)} />
        </section>

        {/* SLIDE 3: Palace Schedule Overlay */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={VINTAGE_ROSE_SCENES.coverArch}
            alt="Watercolor rose archway backdrop"
            isActive={activeIdx === 2}
            preservePortraitCoords
            bgTint="#3b2328"
          >
            <div className="absolute inset-0 bg-[#fff5f6]/68 pointer-events-none" />
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="text-center space-y-4 w-full max-w-[320px]">
                <div>
                  <p className="font-script text-[50px] leading-none text-[#4a2b2f]">
                    {dateMeta.weekday}
                  </p>
                  <p className="font-display text-[25px] font-semibold tracking-[0.14em] text-[#4a2b2f] tabular-nums">
                    {dateMeta.dotDate}
                  </p>
                </div>
                {scheduleEvents.slice(0, 2).map((ev, idx) => (
                  <React.Fragment key={idx}>
                    <div className="space-y-1">
                      <p className="font-display text-[16px] font-semibold uppercase tracking-[0.12em] text-[#4a2b2f]">
                        {ev.name}
                      </p>
                      <p className="font-display text-sm font-semibold text-[#7a4f54] tabular-nums">
                        {ev.time}
                      </p>
                      {ev.subtitle && (
                        <p className="text-[11px] font-medium text-[#5c3e42] leading-relaxed px-2">
                          {ev.subtitle}
                        </p>
                      )}
                    </div>
                    {idx === 0 && scheduleEvents.length > 1 && (
                      <div className="flex items-center justify-center gap-3 py-0.5">
                        <span className="h-px flex-1 bg-[#b28955]/60" />
                        <Heart className="w-3.5 h-3.5 text-[#b28955]" />
                        <span className="h-px flex-1 bg-[#b28955]/60" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.56)" onClick={() => scrollToSlide(3)} />
        </section>

        {/* SLIDE 4: Couple Portrait + Hashtag */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <FullBleedSceneStage
            imageSrc={portraitUrl}
            alt={`${groomShort} and ${brideShort} romantic portrait`}
            isActive={activeIdx === 3}
            preservePortraitCoords
            bgTint="#3b2328"
          >
            <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#fff3f5]/95 via-[#fff3f5]/58 to-transparent pointer-events-none" />
            <div className="absolute inset-x-6 bottom-[18%] text-center space-y-1.5">
              <p className="font-display text-[24px] font-bold tracking-[0.06em] text-[#7a3f4a] drop-shadow-[0_1px_12px_rgba(255,255,255,0.96)]">
                {hashtag}
              </p>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5e383e]">
                {groomShort} &amp; {brideShort}
              </p>
            </div>
          </FullBleedSceneStage>
          <StoryScrollCue label="Save The Date" accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.56)" onClick={() => scrollToSlide(4)} />
        </section>

        {/* SLIDE 5: Scratch Card + Heart Save-The-Date Calendar */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={VINTAGE_ROSE_SCENES.coverArch}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.46]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl">
              <HeartDateScratchSection
                dateStr={invite.date || '2024-08-08'}
                timeStr={scheduleEvents[0]?.time || '12.00 PM'}
                coupleLabel={`${groomShort} & ${brideShort}`}
                accentHex="#b98756"
                heartColor="#9b4d5a"
                inkHex="#4b2d31"
                surfaceBg="linear-gradient(155deg, rgba(255,250,250,0.94) 0%, rgba(247,232,235,0.93) 100%)"
              />
            </div>
          </div>
          <StoryScrollCue label="Venue & QR" accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.6)" onClick={() => scrollToSlide(5)} />
        </section>

        {/* SLIDE 6: Schedule & Venue Map QR */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={VINTAGE_ROSE_SCENES.palacePuppies}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.42]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-16 overflow-y-auto">
            <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl space-y-3.5"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,250,250,0.93) 0%, rgba(247,232,235,0.91) 100%)',
                  borderColor: 'rgba(201, 139, 150, 0.5)',
                }}
              >
                <h3 className="font-display text-2xl font-semibold text-[#4b2d31] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#9b5d69]" />
                  Wedding Events
                </h3>
                <div className="space-y-2.5">
                  {scheduleEvents.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-2xl bg-white/75 border border-[#c98b96]/30 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-[#4b2d31] truncate">
                          {ev.name}
                        </p>
                        {ev.subtitle && <p className="text-[11px] text-[#705056]">{ev.subtitle}</p>}
                      </div>
                      <p className="text-xs font-bold text-[#9b5d69] tabular-nums shrink-0">{ev.time}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl shadow-2xl flex flex-col items-center justify-between text-center space-y-3"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,250,250,0.93) 0%, rgba(247,232,235,0.91) 100%)',
                  borderColor: 'rgba(201, 139, 150, 0.5)',
                }}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9b5d69]">
                    Venue &amp; Directions
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#4b2d31] mt-0.5">{venue}</h3>
                  <p className="text-xs text-[#6e4f54]">{address}</p>
                </div>
                {qrDataUrl && (
                  <div className="p-2.5 rounded-2xl bg-white border border-[#c98b96]/40 shadow-sm">
                    <img src={qrDataUrl} alt="Google Maps QR code" className="w-32 h-32 sm:w-36 sm:h-36" />
                  </div>
                )}
                <div className="w-full flex gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#8f4c58] to-[#b26a77] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4 text-[#ffe6df]" />
                    Open Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare()}
                    className="py-2.5 px-3.5 rounded-xl bg-white/85 hover:bg-white border border-[#c98b96]/40 text-xs font-semibold text-[#4b2d31] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#1f8a58]" /> : <Share2 className="w-4 h-4 text-[#9b5d69]" />}
                    {copied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <StoryScrollCue label="RSVP" accentHex="#f4ccd2" pillBg="rgba(60, 35, 39, 0.6)" onClick={() => scrollToSlide(6)} />
        </section>

        {/* SLIDE 7: Final RSVP */}
        <section className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden">
          <img
            src={portraitUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-[0.38]"
          />
          <div className="relative z-10 h-full w-full flex items-center justify-center px-3 sm:px-6 pt-14 pb-10 overflow-y-auto">
            <div
              className="w-full max-w-lg rounded-3xl p-5 sm:p-7 border backdrop-blur-xl shadow-2xl space-y-4"
              style={{
                background: 'linear-gradient(155deg, rgba(255,250,250,0.94) 0%, rgba(247,232,235,0.93) 100%)',
                borderColor: 'rgba(201, 139, 150, 0.55)',
              }}
            >
              <div className="text-center space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9b5d69]">
                  R.S.V.P. · {hashtag}
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#4b2d31]">
                  Celebrate With Us
                </h3>
                <p className="font-script text-2xl text-[#9b5d69]">
                  {groomShort} &amp; {brideShort}
                </p>
              </div>

              {rsvpDone ? (
                <div className="p-5 rounded-2xl bg-[#f1faf4] border border-[#3aa673]/35 text-center space-y-2">
                  <Check className="w-8 h-8 text-[#1f8a58] mx-auto" />
                  <p className="font-display text-2xl font-semibold text-[#174d35]">
                    Thank you, {rsvpName}!
                  </p>
                  <p className="text-xs text-[#2b5e46]">
                    We look forward to celebrating {hashtag} with you ({rsvpGuests} guest{rsvpGuests === '1' ? '' : 's'}).
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpDone(false)}
                    className="text-xs font-semibold text-[#9b5d69] underline cursor-pointer"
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
                      { key: 'no' as const, label: 'With Wishes' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setRsvpStatus(opt.key)}
                        className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                          rsvpStatus === opt.key
                            ? 'bg-[#8f4c58] border-[#e8c6b8] text-white'
                            : 'bg-white/80 border-[#c98b96]/35 text-[#4b2d31]'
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
                    placeholder="Write a warm wish for the bride & groom (optional)"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="submit"
                      className="flex-1 min-w-[160px] py-3 px-5 rounded-xl bg-gradient-to-r from-[#8f4c58] to-[#b26a77] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <Send className="w-4 h-4 text-[#ffe6df]" />
                      Confirm RSVP
                    </button>
                    {contactPhone && (
                      <a
                        href={`https://wa.me/${contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi! Confirming RSVP for ${groomShort} & ${brideShort}'s wedding (${hashtag}).`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-3 px-4 rounded-xl bg-white/85 hover:bg-white border border-[#c98b96]/40 text-xs font-semibold text-[#8f4c58] inline-flex items-center gap-1.5"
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

export default VintageRosePalaceStory;
