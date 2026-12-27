import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  Calendar,
  Car,
  Check,
  Download,
  ExternalLink,
  Heart,
  MapPin,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getCinematic3DPreset, type Scene3DPresetId } from '../../types/cinematic3d';
import {
  BISMILLAH_ARABIC,
  CREATOR_AUTHOR,
  CREATOR_SIGNATURE,
  getDefaultSongForTheme,
  HINDU_MANTRA_SANSKRIT,
  type InviteData,
} from '../../types/invite';
import { getDream3DTheme } from './designThemes';
import {
  Dream3DHeartCalendarPopup,
  Dream3DScratchCard,
  formatReadableDate,
} from './Dream3DInteractive';
import { Dream3DOpeningGate } from './Dream3DOpeningGate';
import { Dream3DParticles } from './Dream3DParticles';
import { Dream3DWalkthroughScene } from './Dream3DWalkthroughScene';
import { playScratchRevealChime, playScrollRustle } from '../../lib/soundEffects';
import {
  buildGoogleCalendarUrl,
  downloadCalendarIcs,
  exportStoryTeaserPng,
  getCountdownParts,
  getGuestNameFromUrl,
} from '../../lib/inviteExtras';
import {
  readStoredJson,
  writeStoredJson,
  type DuaWishEntry,
  type RsvpRecord,
} from '../YearRoundToolsPanel';

interface Dream3DExperienceProps {
  invite: InviteData;
  presetId: Scene3DPresetId;
  isDemo?: boolean;
  onBack?: () => void;
  onUseThisDesign?: (presetId: Scene3DPresetId) => void;
}

function getInitial(name?: string, fallback = 'A'): string {
  const ch = (name || '').trim().replace(/[^A-Za-z]/g, '');
  return ch ? ch.charAt(0).toUpperCase() : fallback;
}

function parseDateParts(dateStr: string): { weekday: string; month: string; day: string; year: string } {
  if (!dateStr) {
    return { weekday: 'SUNDAY', month: 'DECEMBER', day: '29', year: '2026' };
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const d = iso
    ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return { weekday: 'CELEBRATION', month: '', day: dateStr, year: '' };
  }
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
    month: d.toLocaleDateString('en-US', { month: 'long' }).toUpperCase(),
    day: String(d.getDate()),
    year: String(d.getFullYear()),
  };
}

/** Procedural twinkling starfield for Act 4 (Walima / Reception Starry Night). */
const STAR_SEEDS = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  left: `${(i * 23.7 + 7) % 100}%`,
  top: `${(i * 13.9 + 3) % 42}%`,
  size: (i % 3) + 1.5,
  delay: `${(i * 0.37) % 4.5}s`,
  duration: `${2.2 + (i % 4) * 0.85}s`,
}));

export const Dream3DExperience: React.FC<Dream3DExperienceProps> = ({
  invite,
  presetId,
  isDemo = false,
  onBack,
  onUseThisDesign,
}) => {
  const theme = useMemo(() => getDream3DTheme(presetId), [presetId]);
  const preset = useMemo(() => getCinematic3DPreset(presetId), [presetId]);

  // Respect explicit tradition choice so Islamic & Hindu symbols never mix
  const isHindu = useMemo(() => {
    if (invite.weddingTraditionChoice === 'hindu') return true;
    if (invite.weddingTraditionChoice === 'muslim') return false;
    return theme.tradition === 'hindu';
  }, [invite.weddingTraditionChoice, theme.tradition]);

  const brideName = invite.bride?.trim() || preset.sampleCouple.bride;
  const groomName = invite.groom?.trim() || preset.sampleCouple.groom;
  const coupleTitle = groomName ? `${groomName} & ${brideName}` : brideName;
  const monogram = groomName
    ? `${getInitial(groomName, 'M')}&${getInitial(brideName, 'N')}`
    : getInitial(brideName, 'A');

  const brideParents = invite.bride_of?.trim() || preset.sampleCouple.brideParents;
  const groomParents = invite.groom_of?.trim() || preset.sampleCouple.groomParents;
  const hostLine = invite.host?.trim() || theme.act2HostsDefault;
  const familyCompliments =
    invite.familyMessage?.trim() || preset.sampleCouple.familyMessage || hostLine;
  const closingMsg = invite.closingMessage?.trim() || theme.act5Quote;

  const weddingDateStr = invite.date?.trim() || preset.sampleCouple.date;
  const primaryParts = useMemo(() => parseDateParts(weddingDateStr), [weddingDateStr]);
  const readableDate = formatReadableDate(weddingDateStr);
  const primaryTime = invite.time?.trim() || preset.sampleCouple.time;

  // Dual ceremony venues: (1) Nikah / Vivah, (2) Walima / Reception
  const eventsList = useMemo(() => {
    if (Array.isArray(invite.events) && invite.events.length > 0) return invite.events;
    return preset.sampleCouple.events;
  }, [invite.events, preset.sampleCouple.events]);

  const primaryEvent = eventsList[0];
  const secondaryEvent = eventsList[1];

  const primaryVenue = invite.venue?.trim() || primaryEvent?.subtitle || preset.sampleCouple.venue;
  const primaryAddress = invite.address?.trim() || preset.sampleCouple.address;
  const primaryMapsUrl = useMemo(() => {
    if (/^https?:\/\//i.test(invite.maps || '')) return invite.maps;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${primaryVenue} ${primaryAddress}`.trim(),
    )}`;
  }, [invite.maps, primaryVenue, primaryAddress]);

  const secondaryVenue =
    secondaryEvent?.subtitle?.trim() || preset.sampleCouple.secondVenue || primaryVenue;
  const secondaryAddress = preset.sampleCouple.secondAddress || primaryAddress;
  const secondaryRawDate = secondaryEvent?.date?.trim() || preset.sampleCouple.secondDate;
  const secondaryParts = useMemo(() => parseDateParts(secondaryRawDate), [secondaryRawDate]);
  const secondaryTimeText = secondaryEvent?.time?.trim() || preset.sampleCouple.secondTime;
  const secondaryMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${secondaryVenue} ${secondaryAddress}`.trim(),
  )}`;

  const sacredText = useMemo(() => {
    if (invite.greetingStyle === 'universal') {
      return isHindu ? 'शुभ विवाह · Shubh Vivah' : 'And We created you in pairs';
    }
    return theme.act1Scripture || (isHindu ? HINDU_MANTRA_SANSKRIT : BISMILLAH_ARABIC);
  }, [invite.greetingStyle, isHindu, theme.act1Scripture]);

  const couplePhotoUrl = useMemo(() => {
    if (invite.photo?.trim()) return invite.photo.trim();
    const vp = Array.isArray(invite.venuePhotos) ? invite.venuePhotos : [];
    const hit =
      vp.find((p) => p?.label === 'couple' && p?.url?.trim()) ||
      vp.find((p) => p?.url?.trim());
    return hit?.url?.trim() || '';
  }, [invite.photo, invite.venuePhotos]);

  const songUrl = useMemo(() => {
    if (invite.musicMode === 'off') return '';
    if (invite.music?.trim()) return invite.music.trim();
    return getDefaultSongForTheme(invite.theme).url;
  }, [invite.musicMode, invite.music, invite.theme]);

  // Gate & 0.25x ultra-slow-motion 5-Act journey state
  const [gatePhase, setGatePhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const [replayKey, setReplayKey] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);
  const [transitionDir, setTransitionDir] = useState<'none' | 'zoom-in' | 'zoom-out'>('none');
  const [portalFlash, setPortalFlash] = useState(false);
  const [portalHeart, setPortalHeart] = useState(false);
  const [scrollUnrolled, setScrollUnrolled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [heartPopupOpen, setHeartPopupOpen] = useState(false);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [duaModalOpen, setDuaModalOpen] = useState(false);
  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [dolly, setDolly] = useState({ z: 0, x: 0, y: 0, breath: 0 });
  const [renderMode, setRenderMode] = useState<'3d' | 'art'>('3d');
  const handleWebGLFallback = useCallback(() => setRenderMode('art'), []);
  const [guestName] = useState(() => getGuestNameFromUrl() || invite.personalizedGuestDefault || '');
  const [countdown, setCountdown] = useState(() => getCountdownParts(weddingDateStr, primaryTime));

  // RSVP form state (includes food preference for Smart RSVP Dashboard)
  const [rsvpName, setRsvpName] = useState(guestName);
  const [rsvpAttending, setRsvpAttending] = useState<'yes' | 'no'>('yes');
  const [rsvpGuests, setRsvpGuests] = useState(2);
  const [rsvpDiet, setRsvpDiet] = useState<'veg' | 'non-veg' | 'jain' | 'any'>('veg');
  const [rsvpWish, setRsvpWish] = useState('');
  const [rsvpDone, setRsvpDone] = useState('');

  // Live Dua / Blessings Wall (NO Shagun/Gift QR)
  const [duas, setDuas] = useState<DuaWishEntry[]>(() =>
    readStoredJson<DuaWishEntry[]>('sk_duas_demo_default', [
      { id: 'd1', name: 'Farhan & Family', wish: 'Bahut bahut mubarak! May your new journey be blessed always.', addedAt: new Date().toISOString() },
    ]),
  );
  const [duaAuthor, setDuaAuthor] = useState(guestName);
  const [duaText, setDuaText] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const busyRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  const wheelCooldownRef = useRef(0);

  // Reset when switching presets
  useEffect(() => {
    setGatePhase('closed');
    setReplayKey((k) => k + 1);
    setStageIdx(0);
    setScrollUnrolled(false);
    setScratchRevealed(false);
    setHeartPopupOpen(false);
    setRsvpModalOpen(false);
    setTransitionDir('none');
    setPortalFlash(false);
    setPortalHeart(false);
    busyRef.current = false;
  }, [presetId]);

  // Animate Act 2 parchment scroll unrolling smoothly + micro rustle SFX
  useEffect(() => {
    if (stageIdx === 1 && gatePhase === 'open') {
      setScrollUnrolled(false);
      playScrollRustle(muted);
      const t = window.setTimeout(() => setScrollUnrolled(true), 220);
      return () => window.clearTimeout(t);
    }
    setScrollUnrolled(false);
    return undefined;
  }, [stageIdx, gatePhase, muted]);

  // Live countdown ticker
  useEffect(() => {
    setCountdown(getCountdownParts(weddingDateStr, primaryTime));
    const id = window.setInterval(() => {
      setCountdown(getCountdownParts(weddingDateStr, primaryTime));
    }, 1000);
    return () => window.clearInterval(id);
  }, [weddingDateStr, primaryTime]);

  // Real 3D phone tilt gyroscope parallax (DeviceOrientationEvent)
  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gx = Math.max(-7, Math.min(7, (e.gamma || 0) * 0.22));
      const gy = Math.max(-7, Math.min(7, ((e.beta || 45) - 45) * 0.18));
      setTilt({ x: gx, y: -gy });
    };
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrientation);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientation', onOrientation);
      }
    };
  }, []);

  // Continuous 0.25x ultra-slow-motion cinema dolly camera (~0.25px/frame visual drift)
  useEffect(() => {
    if (gatePhase !== 'open') {
      setDolly({ z: 0, x: 0, y: 0, breath: 0 });
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      const z = Math.min(0.14, elapsedSec * 0.0038);
      const x = Math.sin(elapsedSec * 0.14) * 6.5;
      const y = Math.cos(elapsedSec * 0.11) * 4.5;
      const breath = Math.sin(elapsedSec * 0.34);
      setDolly({ z, x, y, breath });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [gatePhase, stageIdx]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted;
    if (gatePhase === 'open' && songUrl && !muted) {
      audio.play().catch(() => {});
    } else if (muted) {
      audio.pause();
    }
  }, [gatePhase, muted, songUrl]);

  const startAudio = () => {
    const audio = audioRef.current;
    if (audio && songUrl && !muted) {
      audio.volume = 0.82;
      audio.play().catch(() => {});
    }
  };

  /** Smooth 0.25x zoom portal transition between all 5 Acts */
  const zoomToStage = (target: number, useHeartPortal = false) => {
    if (busyRef.current || target === stageIdx || target < 0 || target >= 5) return;
    busyRef.current = true;
    const forward = target > stageIdx;
    setTransitionDir(forward ? 'zoom-in' : 'zoom-out');
    setPortalHeart(useHeartPortal);
    setPortalFlash(true);

    window.setTimeout(() => {
      setStageIdx(target);
      setTransitionDir('none');
    }, 620);

    window.setTimeout(() => {
      setPortalFlash(false);
      setPortalHeart(false);
      busyRef.current = false;
    }, 1150);
  };

  const handleCloseDoorsReverse = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setHeartPopupOpen(false);
    setRsvpModalOpen(false);
    setTransitionDir('zoom-out');
    setPortalFlash(true);

    window.setTimeout(() => {
      setGatePhase('closing');
      setTransitionDir('none');
      setPortalFlash(false);
    }, 1150);
  };

  const handleDoorsFinishedClosing = () => {
    setStageIdx(0);
    setScratchRevealed(false);
    setReplayKey((k) => k + 1);
    setGatePhase('closed');
    busyRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (gatePhase !== 'open' || rsvpModalOpen || heartPopupOpen || busyRef.current) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 1100) return;
    if (Math.abs(e.deltaY) < 28) return;
    wheelCooldownRef.current = now;
    if (e.deltaY > 0 && stageIdx < 4) zoomToStage(stageIdx + 1);
    else if (e.deltaY < 0 && stageIdx > 0) zoomToStage(stageIdx - 1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (gatePhase !== 'open' || rsvpModalOpen || heartPopupOpen || busyRef.current) return;
    const startY = touchStartYRef.current;
    const endY = e.changedTouches[0]?.clientY;
    touchStartYRef.current = null;
    if (startY === null || endY === undefined) return;
    const delta = startY - endY;
    if (Math.abs(delta) < 55) return;
    if (delta > 0 && stageIdx < 4) zoomToStage(stageIdx + 1);
    else if (delta < 0 && stageIdx > 0) zoomToStage(stageIdx - 1);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${coupleTitle} — 3D Wedding Invitation`,
          url,
        });
        return;
      } catch {
        // cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareNote('Copied');
      window.setTimeout(() => setShareNote(''), 2000);
    } catch {
      setShareNote('Ready');
    }
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const statusLine = rsvpAttending === 'yes' ? 'Joyfully Attending' : 'Sending Warm Wishes';
    const record: RsvpRecord = {
      id: `rsvp-${Date.now()}`,
      name: rsvpName.trim() || 'Guest',
      attending: rsvpAttending,
      guests: rsvpAttending === 'yes' ? rsvpGuests : 0,
      diet: rsvpDiet,
      wish: rsvpWish.trim(),
      addedAt: new Date().toISOString(),
    };
    const existing = readStoredJson<RsvpRecord[]>('sk_rsvp_demo_default', []);
    writeStoredJson('sk_rsvp_demo_default', [record, ...existing.slice(0, 99)]);

    if (rsvpWish.trim()) {
      const updatedDuas: DuaWishEntry[] = [
        { id: `dua-${Date.now()}`, name: record.name, wish: rsvpWish.trim(), addedAt: record.addedAt },
        ...duas.slice(0, 29),
      ];
      setDuas(updatedDuas);
      writeStoredJson('sk_duas_demo_default', updatedDuas);
    }

    const msg = `${isHindu ? 'Namaste' : 'Assalamu Alaikum'}! I am ${record.name} (${statusLine}) for the wedding of ${coupleTitle} on ${readableDate}. Guests: ${record.guests} (${rsvpDiet.toUpperCase()}).${rsvpWish ? ` Wishes: ${rsvpWish}` : ''}`;
    const phone = (invite.whatsapp || '').replace(/\D/g, '');
    if (phone) {
      window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
      setRsvpDone('Saved to RSVP Dashboard & opening WhatsApp!');
    } else {
      try {
        await navigator.clipboard.writeText(msg);
      } catch {
        // ignore
      }
      setRsvpDone('Saved to RSVP Dashboard & copied! Thank you.');
    }
  };

  const handlePostDua = (e: React.FormEvent) => {
    e.preventDefault();
    if (!duaText.trim()) return;
    const entry: DuaWishEntry = {
      id: `dua-${Date.now()}`,
      name: duaAuthor.trim() || 'Well-Wisher',
      wish: duaText.trim(),
      addedAt: new Date().toISOString(),
    };
    const next = [entry, ...duas.slice(0, 29)];
    setDuas(next);
    writeStoredJson('sk_duas_demo_default', next);
    setDuaText('');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const x = (e.clientX / window.innerWidth - 0.5) * 6;
    const y = (e.clientY / window.innerHeight - 0.5) * -6;
    setTilt({ x, y });
  };

  const stageBgImage = useMemo(() => {
    switch (stageIdx) {
      case 0:
        return theme.stage1PardaImage;
      case 1:
        return theme.stage2FamiliesImage;
      case 2:
        return theme.stage3BenchImage;
      case 3:
        return theme.stage4ReceptionImage;
      default:
        return theme.stage5RsvpImage;
    }
  }, [stageIdx, theme]);

  const activeBgFilter =
    stageIdx === 3 ? theme.act4NightFilter : theme.interiorFilter;

  const glassCardStyle: React.CSSProperties = {
    backgroundColor: theme.glassBg,
    borderColor: theme.glassBorder,
    boxShadow: theme.glassShadow,
    color: theme.textPrimary,
    transform: `perspective(1200px) rotateX(${(tilt.y * 0.3 + dolly.breath * 0.65).toFixed(2)}deg) rotateY(${(tilt.x * 0.3 + dolly.breath * -0.5).toFixed(2)}deg) translateZ(16px)`,
  };

  const cameraScale =
    transitionDir === 'zoom-in'
      ? 2.2
      : transitionDir === 'zoom-out'
        ? 0.8
        : 1.03 + dolly.z;
  const cameraBlur = transitionDir !== 'none' ? 4 : 0;

  return (
    <div
      className="fixed inset-0 z-[100] w-full h-[100dvh] overflow-hidden select-none"
      style={{ background: theme.bgGrad, color: theme.textPrimary }}
      onPointerMove={handlePointerMove}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <style>{`
        @keyframes slowFadeUp {
          0% { opacity: 0; transform: translateY(18px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes floatArrow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        @keyframes starTwinkle {
          0%, 100% { opacity: 0.22; transform: scale(0.75); }
          50% { opacity: 1; transform: scale(1.25); }
        }
        @keyframes candleGlowPulse {
          0%, 100% { opacity: 0.4; transform: scale(0.95); }
          50% { opacity: 0.78; transform: scale(1.1); }
        }
        @keyframes swingGentleSway {
          0%, 100% { transform: rotate(-0.35deg) translateX(-2px); }
          50% { transform: rotate(0.35deg) translateX(2px); }
        }
        .stage-enter-anim {
          animation: slowFadeUp 1500ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .float-arrow-btn {
          animation: floatArrow 3.6s ease-in-out infinite;
        }
        .star-twinkle {
          animation: starTwinkle ease-in-out infinite;
        }
        .candle-aura {
          animation: candleGlowPulse 3.4s ease-in-out infinite;
        }
        .garden-sway {
          animation: swingGentleSway 8s ease-in-out infinite;
        }
        @keyframes lanternSway3d {
          0%, 100% { transform: rotate(-3.5deg); }
          50% { transform: rotate(3.5deg); }
        }
        .lantern-sway {
          transform-origin: top center;
          animation: lanternSway3d 5.4s ease-in-out infinite;
        }
      `}</style>

      {songUrl && <audio ref={audioRef} src={songUrl} loop preload="none" />}

      {/* Ambient 0.25x slow-motion particles matched to design theme */}
      <Dream3DParticles kind={theme.ambientKind} accentHex={theme.accentHex} />

      {/* ==================== FULL-BLEED 3D CAMERA BACKGROUND LAYER ==================== */}
      {renderMode === '3d' ? (
        <Dream3DWalkthroughScene
          theme={theme}
          stageIdx={stageIdx}
          isHindu={isHindu}
          tiltX={tilt.x}
          tiltY={tilt.y}
          onWebGLUnavailable={handleWebGLFallback}
        />
      ) : null}
      <div
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
        style={{ perspective: '1900px' }}
      >
        {renderMode === 'art' && (
          <img
            src={stageBgImage}
            alt={theme.title}
            className={`w-full h-full object-cover object-center will-change-transform ${
              stageIdx === 0 ? 'garden-sway' : ''
            }`}
            style={{
              transition:
                transitionDir !== 'none'
                  ? 'transform 1400ms cubic-bezier(0.16,1,0.3,1), filter 1200ms ease-out'
                  : 'filter 900ms ease-out',
              transform: `scale(${cameraScale}) translate3d(${(tilt.x * -1.4 + dolly.x).toFixed(2)}px, ${(tilt.y * 1.1 + dolly.y).toFixed(2)}px, 0) rotateY(${(dolly.breath * 0.4).toFixed(2)}deg)`,
              filter: `${activeBgFilter} blur(${cameraBlur}px)`,
            }}
          />
        )}

        {/* Act 4 Starry Night Sky Overlay with twinkling procedural stars & candle aura */}
        {stageIdx === 3 && theme.act4TwinkleStars && (
          <div className="absolute inset-0 pointer-events-none">
            <div
              className="absolute inset-x-0 top-0 h-[52%]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(2,6,22,0.88) 0%, rgba(6,12,34,0.55) 55%, transparent 100%)',
              }}
            />
            {STAR_SEEDS.map((st) => (
              <span
                key={st.id}
                className="star-twinkle absolute rounded-full bg-white"
                style={{
                  left: st.left,
                  top: st.top,
                  width: `${st.size}px`,
                  height: `${st.size}px`,
                  boxShadow: '0 0 8px rgba(255,248,220,0.95)',
                  animationDelay: st.delay,
                  animationDuration: st.duration,
                }}
              />
            ))}
            <div
              className="candle-aura absolute bottom-[12%] left-[12%] w-40 h-40 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,208,120,0.45) 0%, transparent 72%)',
              }}
            />
            <div
              className="candle-aura absolute bottom-[12%] right-[12%] w-40 h-40 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,208,120,0.45) 0%, transparent 72%)',
                animationDelay: '1.1s',
              }}
            />
          </div>
        )}

        {/* Theme-specific swaying ambient lanterns on left & right depth rails */}
        <div
          className="lantern-sway hidden sm:block absolute top-14 left-5 w-10 h-16 rounded-b-full opacity-55 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 62%, ${theme.accentSoft}bb 0%, ${theme.accentHex}33 58%, transparent 80%)`,
            filter: 'blur(3px)',
          }}
        />
        <div
          className="lantern-sway hidden sm:block absolute top-16 right-6 w-10 h-16 rounded-b-full opacity-55 pointer-events-none"
          style={{
            animationDelay: '2.1s',
            background: `radial-gradient(circle at 50% 62%, ${theme.accentSoft}bb 0%, ${theme.accentHex}33 58%, transparent 80%)`,
            filter: 'blur(3px)',
          }}
        />

        {/* Day-to-Night Dynamic Lighting Overlay (Act 1 golden hour -> Act 3 bright ivory -> Act 4 starry night) */}
        <div
          className="absolute inset-0 transition-all duration-1000"
          style={{
            background:
              stageIdx === 0
                ? `radial-gradient(ellipse 80% 45% at 50% 18%, rgba(255,214,138,0.18) 0%, transparent 65%), linear-gradient(180deg, ${theme.scrimTop} 0%, ${theme.scrimMid} 44%, ${theme.scrimBottom} 100%)`
                : stageIdx === 2
                  ? `linear-gradient(180deg, rgba(255,250,242,0.18) 0%, rgba(255,250,242,0.02) 48%, rgba(20,12,8,0.62) 100%)`
                  : stageIdx === 3
                    ? `linear-gradient(180deg, rgba(4,9,28,0.48) 0%, rgba(6,12,32,0.14) 55%, rgba(6,8,20,0.68) 100%)`
                    : `linear-gradient(180deg, ${theme.scrimTop} 0%, ${theme.scrimMid} 44%, ${theme.scrimBottom} 100%)`,
          }}
        />
      </div>

      {/* ==================== SUBTLE ATMOSPHERIC DEPTH TRANSITION (NO WHITE GLARE) ==================== */}
      <div
        className="fixed inset-0 z-[150] pointer-events-none flex items-center justify-center"
        style={{
          transition: 'opacity 580ms ease-in-out',
          opacity: portalFlash ? (portalHeart ? 0.52 : 0.34) : 0,
          background: portalHeart
            ? `radial-gradient(circle at 50% 50%, rgba(244,63,94,0.45) 0%, ${theme.bgBase}cc 78%)`
            : `radial-gradient(circle at 50% 50%, rgba(12,8,6,0.32) 0%, ${theme.bgBase}bb 86%)`,
        }}
      >
        {portalHeart && (
          <Heart
            className="w-24 h-24 text-rose-100/90 fill-rose-400/75"
            style={{
              transition: 'transform 950ms cubic-bezier(0.16,1,0.3,1)',
              transform: portalFlash ? 'scale(3.6)' : 'scale(0.8)',
            }}
          />
        )}
      </div>

      {/* ==================== TOP TRANSLUCENT HOLOGRAPHIC HEADER ==================== */}
      <header className="fixed top-0 inset-x-0 z-[190] px-3 sm:px-5 pt-safe py-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="h-9 px-3 rounded-full border backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-lg"
              style={{
                backgroundColor: theme.glassBg,
                borderColor: theme.glassBorder,
                color: theme.textPrimary,
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}
          <div
            className="hidden sm:flex items-center gap-2 h-9 px-3.5 rounded-full border backdrop-blur-md shadow-lg"
            style={{
              backgroundColor: theme.glassBg,
              borderColor: theme.glassBorder,
            }}
          >
            <span className="text-[10px] font-bold tracking-[0.2em]" style={{ color: theme.accentSoft }}>
              #{theme.number}
            </span>
            <span className="text-xs font-semibold" style={{ color: theme.textPrimary }}>
              {theme.title}
            </span>
            <span className="text-[10px] opacity-70">
              · Act {stageIdx + 1}/5
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {gatePhase === 'open' && (
            <button
              type="button"
              onClick={() => setRenderMode((m) => (m === '3d' ? 'art' : '3d'))}
              className="h-9 px-2.5 sm:px-3 rounded-full border backdrop-blur-md text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-lg"
              style={{
                backgroundColor: renderMode === '3d' ? theme.accentHex : theme.glassBg,
                borderColor: theme.glassBorder,
                color: renderMode === '3d' ? '#1c1208' : theme.accentSoft,
              }}
              title="Toggle Real-Time 3D Walkthrough vs Painted Cinema Art"
            >
              <Box className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {renderMode === '3d' ? '3D Walk' : 'Cinema Art'}
              </span>
            </button>
          )}
          {gatePhase === 'open' && (
            <button
              type="button"
              onClick={handleCloseDoorsReverse}
              className="h-9 w-9 sm:w-auto sm:px-3 rounded-full border backdrop-blur-md text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-lg"
              style={{
                backgroundColor: theme.glassBg,
                borderColor: theme.glassBorder,
                color: theme.accentSoft,
              }}
              title="Close Palace Gate"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Close Gate</span>
            </button>
          )}
          {gatePhase === 'open' && songUrl && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="h-9 w-9 rounded-full border backdrop-blur-md inline-flex items-center justify-center cursor-pointer hover:scale-105 transition shadow-lg"
              style={{
                backgroundColor: theme.glassBg,
                borderColor: theme.glassBorder,
                color: theme.accentSoft,
              }}
              aria-label={muted ? 'Play music' : 'Mute music'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
          {gatePhase === 'open' && (
            <button
              type="button"
              onClick={handleShare}
              className="h-9 w-9 sm:w-auto sm:px-3 rounded-full border backdrop-blur-md text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-lg"
              style={{
                backgroundColor: theme.glassBg,
                borderColor: theme.glassBorder,
                color: theme.textPrimary,
              }}
              aria-label="Share invitation"
            >
              <Share2 className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
              {shareNote && <span className="hidden sm:inline text-[10px]">{shareNote}</span>}
            </button>
          )}
          {onUseThisDesign && (
            <button
              type="button"
              onClick={() => onUseThisDesign(presetId)}
              className="h-9 px-3.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-xl whitespace-nowrap"
              style={{
                background: theme.ctaGrad,
                borderColor: theme.accentSoft,
                color: theme.ctaText,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
              <span>{isDemo ? 'Use 3D' : 'Custom'}</span>
            </button>
          )}
        </div>
      </header>

      {/* ==================== RIGHT-SIDE 5-ACT PROGRESS DOTS ==================== */}
      {gatePhase === 'open' && (
        <nav
          className="fixed right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-[140] flex flex-col gap-2.5"
          aria-label="5-Act Journey"
        >
          {theme.actLabels.map((label, idx) => {
            const active = idx === stageIdx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => zoomToStage(idx)}
                title={`Act ${idx + 1} — ${label}`}
                aria-label={`Go to Act ${idx + 1} ${label}`}
                className="group relative flex items-center justify-end cursor-pointer"
              >
                <span
                  className="hidden sm:inline-block mr-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap"
                  style={{
                    backgroundColor: theme.glassBg,
                    color: theme.accentSoft,
                    border: `1px solid ${theme.glassBorder}`,
                  }}
                >
                  {idx + 1}. {label}
                </span>
                <span
                  className="w-2.5 h-2.5 rounded-full border transition-all block"
                  style={{
                    transform: active ? 'scale(1.4)' : 'scale(1)',
                    backgroundColor: active ? theme.accentSoft : 'rgba(255,255,255,0.32)',
                    borderColor: active ? theme.accentHex : 'rgba(255,255,255,0.65)',
                    boxShadow: active ? `0 0 12px ${theme.accentHex}` : 'none',
                  }}
                />
              </button>
            );
          })}
        </nav>
      )}

      {/* ==================== PHOTOREALISTIC 3D SPLIT DOUBLE DOOR ==================== */}
      {gatePhase !== 'open' && (
        <Dream3DOpeningGate
          key={`gate-${presetId}-${replayKey}-${gatePhase === 'closing' ? 'close' : 'open'}`}
          theme={theme}
          brideName={brideName}
          groomName={groomName}
          monogram={monogram}
          readableDate={readableDate}
          guestName={guestName}
          muted={muted}
          mode={gatePhase === 'closing' ? 'close' : 'open'}
          onStartMusic={startAudio}
          onOpened={() => {
            setStageIdx(0);
            setGatePhase('open');
          }}
          onClosed={handleDoorsFinishedClosing}
        />
      )}

      {/* ==================== 5-ACT CINEMATIC INTERACTIVE SCROLL ==================== */}
      {gatePhase === 'open' && (
        <main className="relative z-20 w-full h-[100dvh] flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-6 text-center">
          {/* ---------- ACT 1: THE GARDEN / HERO WORLD ---------- */}
          {stageIdx === 0 && (
            <div
              key="act-1"
              className="flex-1 w-full max-w-[480px] flex flex-col items-center justify-between py-2 stage-enter-anim"
            >
              {/* Top Arabic / Sanskrit Calligraphy & Subtitle */}
              <div className="mt-1 flex flex-col items-center">
                <p
                  className={`${
                    isHindu ? 'font-hindi' : 'font-arabic'
                  } text-2xl sm:text-4xl leading-relaxed drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]`}
                  style={{ color: theme.accentSoft }}
                >
                  {sacredText}
                </p>
                <p
                  className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.26em] mt-0.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                  style={{ color: '#fff8ea' }}
                >
                  {theme.act1Translation}
                </p>
                {couplePhotoUrl && (
                  <div
                    className="mt-3 w-20 h-24 rounded-t-[999px] rounded-b-xl overflow-hidden border-2 shadow-2xl"
                    style={{
                      borderColor: theme.accentSoft,
                      boxShadow: `0 0 28px ${theme.accentHex}77`,
                    }}
                  >
                    <img
                      src={couplePhotoUrl}
                      alt={coupleTitle}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}
              </div>

              {/* Bottom Couple Names + Personalized Guest Badge + Live Countdown */}
              <div className="mt-auto flex flex-col items-center gap-2.5 pb-1">
                {guestName && (
                  <span
                    className="px-3.5 py-1 rounded-full border backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{
                      backgroundColor: 'rgba(12,8,6,0.52)',
                      borderColor: `${theme.accentSoft}88`,
                      color: theme.accentSoft,
                    }}
                  >
                    Dear {guestName}
                  </span>
                )}
                <div>
                  <p
                    className="text-[9.5px] font-bold uppercase tracking-[0.28em] drop-shadow"
                    style={{ color: theme.accentSoft }}
                  >
                    {theme.act1Tag}
                  </p>
                  <h1
                    className={`${theme.scriptFontClass} text-5xl sm:text-7xl leading-[1.04] drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]`}
                    style={{ color: '#ffffff' }}
                  >
                    {coupleTitle}
                  </h1>
                </div>

                {/* Live Countdown Strip */}
                {!countdown.passed && (
                  <div
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md text-[10px] font-mono font-bold shadow-lg"
                    style={{
                      backgroundColor: 'rgba(12,8,6,0.52)',
                      borderColor: `${theme.accentSoft}55`,
                      color: '#fff8ea',
                    }}
                  >
                    <span>{countdown.days}d</span>
                    <span className="opacity-45">·</span>
                    <span>{String(countdown.hours).padStart(2, '0')}h</span>
                    <span className="opacity-45">·</span>
                    <span>{String(countdown.minutes).padStart(2, '0')}m</span>
                    <span className="opacity-45">·</span>
                    <span style={{ color: theme.accentSoft }}>{String(countdown.seconds).padStart(2, '0')}s</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => zoomToStage(1)}
                  className="float-arrow-btn flex flex-col items-center gap-1 cursor-pointer group"
                  aria-label="Scroll to Act 2 Invitation Scroll"
                >
                  <span
                    className="w-11 h-11 rounded-full border-2 backdrop-blur-md flex items-center justify-center shadow-2xl transition-transform group-hover:scale-110"
                    style={{
                      backgroundColor: theme.glassBg,
                      borderColor: theme.accentSoft,
                      boxShadow: `0 0 24px ${theme.accentHex}88`,
                    }}
                  >
                    <ArrowDown className="w-5 h-5" style={{ color: theme.accentSoft }} />
                  </span>
                  <span
                    className="text-[9.5px] font-bold uppercase tracking-[0.24em] drop-shadow"
                    style={{ color: theme.accentSoft }}
                  >
                    Act II · Open Scroll
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ---------- ACT 2: THE INVITATION (ANIMATED UNROLLING PARCHMENT SCROLL) ---------- */}
          {stageIdx === 1 && (
            <div
              key="act-2"
              className="flex-1 w-full max-w-[440px] flex flex-col items-center justify-between py-2 stage-enter-anim"
            >
              <span
                className="px-3.5 py-1 rounded-full border backdrop-blur-md text-[9.5px] font-bold uppercase tracking-[0.26em]"
                style={glassCardStyle}
              >
                Act II · The Invitation Scroll
              </span>

              {/* Animated Unrolling Antique Parchment Scroll */}
              <div className="my-auto w-full max-w-[350px] flex flex-col items-center">
                {/* Top Brass Roller Finial */}
                <div
                  className="w-[106%] h-4 rounded-full border shadow-xl relative z-10"
                  style={{
                    background:
                      'linear-gradient(180deg, #f3d997 0%, #b38332 48%, #5e3f14 100%)',
                    borderColor: '#ffe7aa',
                  }}
                />
                {/* Unrolling Parchment Body */}
                <div
                  className="w-[94%] overflow-hidden transition-all duration-[1700ms] ease-[cubic-bezier(0.16,1,0.3,1)] shadow-[0_26px_64px_rgba(0,0,0,0.52)] border-x-2"
                  style={{
                    maxHeight: scrollUnrolled ? '520px' : '24px',
                    opacity: scrollUnrolled ? 1 : 0.4,
                    background: theme.act2ScrollTint,
                    borderColor: '#c9a25e',
                    color: theme.act2ScrollInk,
                  }}
                >
                  <div className="px-5 py-6 space-y-2.5 text-center">
                    <p
                      className={`${
                        isHindu ? 'font-hindi' : 'font-arabic'
                      } text-lg leading-snug opacity-90`}
                    >
                      {sacredText}
                    </p>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] opacity-85">
                      {hostLine}
                    </p>
                    <p className="text-[11px] italic leading-snug opacity-80 px-2">
                      {theme.act2RelationLine}
                    </p>

                    <div className="pt-1 space-y-0.5">
                      <h2 className={`${theme.scriptFontClass} text-4xl sm:text-5xl leading-tight`}>
                        {groomName}
                      </h2>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] opacity-75">
                        {isHindu ? 'Son of' : 'S/o'} {groomParents}
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 opacity-65">
                      <span className="h-px w-10 bg-current" />
                      <span className={`${theme.scriptFontClass} text-2xl`}>&amp;</span>
                      <span className="h-px w-10 bg-current" />
                    </div>

                    <div className="space-y-0.5">
                      <h2 className={`${theme.scriptFontClass} text-4xl sm:text-5xl leading-tight`}>
                        {brideName}
                      </h2>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] opacity-75">
                        {isHindu ? 'Daughter of' : 'D/o'} {brideParents}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-current/20">
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em]">
                        {primaryParts.weekday} · {primaryParts.month} {primaryParts.day}, {primaryParts.year}
                      </p>
                    </div>
                  </div>
                </div>
                {/* Bottom Brass Roller Finial */}
                <div
                  className="w-[106%] h-4 rounded-full border shadow-xl relative z-10"
                  style={{
                    background:
                      'linear-gradient(180deg, #f3d997 0%, #b38332 48%, #5e3f14 100%)',
                    borderColor: '#ffe7aa',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => zoomToStage(2)}
                className="float-arrow-btn flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Scroll to Act 3 Ceremony"
              >
                <span
                  className="w-10 h-10 rounded-full border-2 backdrop-blur-md flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform"
                  style={{
                    backgroundColor: theme.glassBg,
                    borderColor: theme.accentSoft,
                    boxShadow: `0 0 20px ${theme.accentHex}77`,
                  }}
                >
                  <ArrowDown className="w-4 h-4" style={{ color: theme.accentSoft }} />
                </span>
                <span className="text-[9.5px] font-bold uppercase tracking-[0.22em] drop-shadow" style={{ color: theme.accentSoft }}>
                  Act III · {theme.actLabels[2]}
                </span>
              </button>
            </div>
          )}

          {/* ---------- ACT 3: MEHFIL-E-NIKAH / SHUBH VIVAH COURTYARD ARCH ---------- */}
          {stageIdx === 2 && (
            <div
              key="act-3"
              className="flex-1 w-full max-w-[460px] flex flex-col items-center justify-between py-1 stage-enter-anim"
            >
              {/* Top Grand Arch Heading positioned cleanly above the seated couple */}
              <div
                className="mt-1 w-full max-w-[390px] rounded-3xl px-5 py-3.5 backdrop-blur-sm"
                style={{
                  background:
                    theme.id === 'grand-courtyard-arch'
                      ? 'rgba(255, 250, 240, 0.72)'
                      : theme.glassBg,
                  border:
                    theme.id === 'grand-courtyard-arch'
                      ? '1px solid rgba(122, 31, 43, 0.25)'
                      : `1px solid ${theme.glassBorder}`,
                  color:
                    theme.id === 'grand-courtyard-arch'
                      ? '#4a1b22'
                      : theme.textPrimary,
                }}
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.26em] opacity-75">
                  Act III · {theme.act3ArchSubLabel}
                </p>
                <h2
                  className={`${theme.scriptFontClass} text-4xl sm:text-5xl leading-[1.08] mt-0.5`}
                  style={{ color: theme.act3HeadingColor }}
                >
                  {theme.act3Heading}
                </h2>
                <div className="mt-2 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em]">
                  <span className="border-y border-current/30 py-0.5 px-2">{primaryParts.weekday}</span>
                  <span className="text-xl sm:text-2xl font-display font-bold leading-none">
                    {primaryParts.day}
                  </span>
                  <span className="border-y border-current/30 py-0.5 px-2">{primaryParts.year}</span>
                </div>
                <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.2em]">
                  {primaryParts.month} · {primaryTime}
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold">
                  Venue: {primaryVenue}
                </p>
              </div>

              {/* Bottom Scratch Card + Map + Next Arrow (keeps center couple unobstructed!) */}
              <div className="w-full max-w-[390px] space-y-2.5 mt-auto">
                <Dream3DScratchCard
                  theme={theme}
                  dateText={readableDate}
                  coupleTitle={coupleTitle}
                  revealed={scratchRevealed}
                  onRevealed={() => {
                    playScratchRevealChime(muted);
                    setScratchRevealed(true);
                    setHeartPopupOpen(true);
                  }}
                />

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <a
                    href={primaryMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3.5 rounded-full border text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:scale-105 transition shadow-lg"
                    style={{
                      background: theme.ctaGrad,
                      borderColor: theme.accentSoft,
                      color: theme.ctaText,
                    }}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{isHindu ? 'Vivah Map' : 'Nikah Map'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCalendarIcs({
                        title: `${coupleTitle} — ${theme.act3Heading}`,
                        dateStr: weddingDateStr,
                        timeStr: primaryTime,
                        venue: primaryVenue,
                        address: primaryAddress,
                      })
                    }
                    className="h-9 px-3 rounded-full border backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1 cursor-pointer hover:scale-105 transition shadow-lg"
                    style={{
                      backgroundColor: 'rgba(18,12,10,0.62)',
                      borderColor: `${theme.accentSoft}88`,
                      color: '#fff',
                    }}
                    title="Add to Apple / Google Calendar"
                  >
                    <Calendar className="w-3 h-3" style={{ color: theme.accentSoft }} />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTravelModalOpen(true)}
                    className="h-9 px-3 rounded-full border backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1 cursor-pointer hover:scale-105 transition shadow-lg"
                    style={{
                      backgroundColor: 'rgba(18,12,10,0.62)',
                      borderColor: `${theme.accentSoft}88`,
                      color: '#fff',
                    }}
                  >
                    <Car className="w-3 h-3" style={{ color: theme.accentSoft }} />
                    <span>Travel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomToStage(3, false)}
                    className="h-9 px-3.5 rounded-full border backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1 cursor-pointer hover:scale-105 transition shadow-lg"
                    style={{
                      backgroundColor: theme.glassBg,
                      borderColor: theme.accentSoft,
                      color: theme.accentSoft,
                    }}
                  >
                    <span>Act IV</span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- ACT 4: WALIMA / RECEPTION (STARRY NIGHT AISLE) ---------- */}
          {stageIdx === 3 && (
            <div
              key="act-4"
              className="flex-1 w-full max-w-[460px] flex flex-col items-center justify-between py-2 stage-enter-anim"
            >
              {/* Starry night calligraphy header positioned over the open night sky */}
              <div className="mt-1 flex flex-col items-center text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)]">
                <p
                  className={`${
                    isHindu ? 'font-hindi' : 'font-arabic'
                  } text-2xl sm:text-3xl`}
                  style={{ color: '#fff3ce' }}
                >
                  {theme.act4Scripture}
                </p>
                <h2
                  className={`${theme.scriptFontClass} text-5xl sm:text-6xl leading-[1.06] mt-0.5`}
                  style={{ color: '#ffffff' }}
                >
                  {theme.act4Heading}
                </h2>
                <div className="mt-2 flex items-center justify-center gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#ffe9b8]">
                  <span className="border-y border-[#ffe9b8]/50 py-0.5 px-2">
                    {secondaryParts.weekday}
                  </span>
                  <span className="text-2xl sm:text-3xl font-display font-bold text-white leading-none">
                    {secondaryParts.day}
                  </span>
                  <span className="border-y border-[#ffe9b8]/50 py-0.5 px-2">
                    {secondaryParts.year}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#f4ead2]">
                  {secondaryParts.month} · {secondaryTimeText}
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-white/95 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#ffe3a2]" />
                  <span>Venue: {secondaryVenue}</span>
                </p>
              </div>

              {/* Bottom action buttons leaving the candle-lit walking couple wide open */}
              <div className="mt-auto flex items-center justify-center gap-2.5 pb-1">
                <a
                  href={secondaryMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-full border text-[11px] font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 hover:scale-105 transition shadow-xl"
                  style={{
                    background: theme.ctaGrad,
                    borderColor: theme.accentSoft,
                    color: theme.ctaText,
                  }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{isHindu ? 'Reception Map' : 'Walima Map'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => zoomToStage(4)}
                  className="h-10 px-4 rounded-full border backdrop-blur-md text-[11px] font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 cursor-pointer hover:scale-105 transition shadow-xl"
                  style={{
                    backgroundColor: 'rgba(6, 12, 30, 0.56)',
                    borderColor: '#ffe3a2',
                    color: '#fff4d4',
                  }}
                >
                  <span>Act V · Finale</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ---------- ACT 5: WARMEST REGARDS FINALE ---------- */}
          {stageIdx === 4 && (
            <div
              key="act-5"
              className="flex-1 w-full max-w-[430px] flex flex-col items-center justify-between py-2 stage-enter-anim"
            >
              {/* Reverse Zoom-Out button to close the exact 3D carved doors */}
              <button
                type="button"
                onClick={handleCloseDoorsReverse}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Zoom out and close palace doors"
              >
                <span
                  className="w-9 h-9 rounded-full border-2 backdrop-blur-md flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform"
                  style={{
                    backgroundColor: theme.glassBg,
                    borderColor: theme.accentSoft,
                    boxShadow: `0 0 20px ${theme.accentHex}77`,
                  }}
                >
                  <ArrowUp className="w-4 h-4" style={{ color: theme.accentSoft }} />
                </span>
                <span
                  className="text-[9px] font-bold uppercase tracking-[0.22em] drop-shadow"
                  style={{ color: theme.accentSoft }}
                >
                  Zoom Out &amp; Close Gate
                </span>
              </button>

              {/* Floating Warmest Regards Finale Card with high-contrast scrim for crisp readability */}
              <div
                className="my-auto w-full rounded-3xl border px-6 py-7 backdrop-blur-md text-center space-y-4 shadow-2xl"
                style={{
                  ...glassCardStyle,
                  backgroundColor: 'rgba(20, 13, 12, 0.56)',
                  borderColor: `${theme.accentSoft}66`,
                }}
              >
                <div className="space-y-1">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.28em] drop-shadow"
                    style={{ color: theme.accentSoft }}
                  >
                    Act V · Finale
                  </p>
                  <h2
                    className={`${theme.scriptFontClass} text-4xl sm:text-5xl leading-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]`}
                    style={{ color: '#ffffff' }}
                  >
                    {theme.act5Title}
                  </h2>
                </div>

                <div
                  className="py-3 px-4 rounded-2xl border"
                  style={{
                    borderColor: `${theme.accentSoft}44`,
                    backgroundColor: 'rgba(0,0,0,0.32)',
                  }}
                >
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: theme.accentSoft }}
                  >
                    {theme.act5ComplimentsLabel}
                  </p>
                  <p className={`${theme.headingFontClass} text-xl sm:text-2xl font-semibold mt-1 text-white drop-shadow`}>
                    {familyCompliments}
                  </p>
                </div>

                <p className="text-xs sm:text-sm italic leading-relaxed px-2 text-white/95 drop-shadow">
                  &ldquo;{closingMsg}&rdquo;
                </p>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setRsvpModalOpen(true)}
                    className="w-full py-3 rounded-full border-2 text-xs font-bold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] transition shadow-2xl"
                    style={{
                      background: theme.ctaGrad,
                      borderColor: theme.accentSoft,
                      color: theme.ctaText,
                    }}
                  >
                    <Check className="w-4 h-4" />
                    <span>{theme.act5RsvpLabel}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDuaModalOpen(true)}
                      className="py-2 rounded-full border text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer bg-white/10 hover:bg-white/20 transition"
                      style={{ borderColor: `${theme.accentSoft}66`, color: '#fff' }}
                    >
                      <Heart className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
                      <span>Dua Wall ({duas.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportStoryTeaserPng({
                          monogram,
                          headline: coupleTitle,
                          subtitle: theme.act3Heading,
                          dateLabel: readableDate,
                          venue: primaryVenue,
                          guestName,
                          accentHex: theme.accentSoft,
                          bgBase: theme.bgBase,
                        })
                      }
                      className="py-2 rounded-full border text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer bg-white/10 hover:bg-white/20 transition"
                      style={{ borderColor: `${theme.accentSoft}66`, color: '#fff' }}
                    >
                      <Download className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
                      <span>Story PNG</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-center pb-1">
                <p
                  className={`${theme.scriptFontClass} text-2xl sm:text-3xl leading-none drop-shadow`}
                  style={{ color: theme.accentSoft }}
                >
                  {theme.thankYouHeading}
                </p>
                <p
                  className="mt-1 text-[9.5px] tracking-[0.2em] uppercase opacity-80"
                  style={{ color: theme.accentSoft }}
                >
                  {CREATOR_SIGNATURE} · {CREATOR_AUTHOR}
                </p>
              </div>
            </div>
          )}
        </main>
      )}

      {/* ==================== RSVP CONFIRMATION MODAL (ACT 5) ==================== */}
      {rsvpModalOpen && (
        <div
          className="fixed inset-0 z-[220] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setRsvpModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleRsvpSubmit}
            className="w-full max-w-[390px] rounded-3xl border p-6 space-y-3.5 text-left shadow-2xl"
            style={{
              backgroundColor: theme.bgBase,
              borderColor: theme.accentSoft,
              color: theme.textPrimary,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.26em]" style={{ color: theme.accentSoft }}>
                  RSVP Confirmation
                </p>
                <h3 className={`${theme.headingFontClass} text-2xl font-bold text-white`}>
                  Will You Join Us?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRsvpModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="Close RSVP"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRsvpAttending('yes')}
                className="py-2 rounded-xl border text-[11px] font-bold cursor-pointer transition"
                style={{
                  backgroundColor: rsvpAttending === 'yes' ? `${theme.accentHex}34` : 'rgba(255,255,255,0.06)',
                  borderColor: rsvpAttending === 'yes' ? theme.accentSoft : 'rgba(255,255,255,0.2)',
                  color: '#fff',
                }}
              >
                Joyfully Attending
              </button>
              <button
                type="button"
                onClick={() => setRsvpAttending('no')}
                className="py-2 rounded-xl border text-[11px] font-bold cursor-pointer transition"
                style={{
                  backgroundColor: rsvpAttending === 'no' ? `${theme.accentHex}28` : 'rgba(255,255,255,0.06)',
                  borderColor: rsvpAttending === 'no' ? theme.accentSoft : 'rgba(255,255,255,0.2)',
                  color: theme.textMuted,
                }}
              >
                Sending Wishes
              </button>
            </div>

            <input
              type="text"
              required
              value={rsvpName}
              onChange={(e) => setRsvpName(e.target.value)}
              placeholder="Your Full Name"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm border bg-black/35 text-white placeholder:text-white/55 focus:outline-none"
              style={{ borderColor: `${theme.accentHex}66` }}
            />

            {rsvpAttending === 'yes' && (
              <div className="space-y-2">
                <div
                  className="flex items-center justify-between rounded-xl px-3.5 py-2 border bg-black/25"
                  style={{ borderColor: `${theme.accentHex}44` }}
                >
                  <span className="text-xs font-semibold inline-flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                    <Users className="w-3.5 h-3.5" style={{ color: theme.accentSoft }} />
                    Guests
                  </span>
                  <select
                    value={rsvpGuests}
                    onChange={(e) => setRsvpGuests(Number(e.target.value))}
                    className="bg-black/60 text-white text-xs font-bold rounded-lg px-2.5 py-1 border"
                    style={{ borderColor: `${theme.accentHex}66` }}
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['veg', 'non-veg', 'jain'] as const).map((pref) => (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setRsvpDiet(pref)}
                      className="py-1.5 rounded-lg border text-[10px] font-bold uppercase cursor-pointer transition"
                      style={{
                        backgroundColor: rsvpDiet === pref ? `${theme.accentHex}38` : 'rgba(255,255,255,0.06)',
                        borderColor: rsvpDiet === pref ? theme.accentSoft : 'rgba(255,255,255,0.18)',
                        color: '#fff',
                      }}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <input
              type="text"
              value={rsvpWish}
              onChange={(e) => setRsvpWish(e.target.value)}
              placeholder={isHindu ? 'Optional Blessings / Wishes' : 'Optional Dua / Wishes'}
              className="w-full rounded-xl px-3.5 py-2 text-xs border bg-black/35 text-white placeholder:text-white/55 focus:outline-none"
              style={{ borderColor: `${theme.accentHex}55` }}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-full border-2 text-xs font-bold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.02] transition shadow-lg"
              style={{
                background: theme.ctaGrad,
                borderColor: theme.accentSoft,
                color: theme.ctaText,
              }}
            >
              <Check className="w-4 h-4" />
              <span>Confirm RSVP</span>
            </button>

            {rsvpDone && (
              <p className="text-[11px] font-semibold text-center" style={{ color: theme.accentSoft }}>
                {rsvpDone}
              </p>
            )}
          </form>
        </div>
      )}

      {/* ==================== LIVE DUA & BLESSINGS WALL MODAL (NO SHAGUN QR) ==================== */}
      {duaModalOpen && (
        <div
          className="fixed inset-0 z-[220] bg-black/72 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setDuaModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-3xl border p-5 space-y-3 text-left shadow-2xl"
            style={{
              backgroundColor: theme.bgBase,
              borderColor: theme.accentSoft,
              color: theme.textPrimary,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className={`${theme.headingFontClass} text-xl font-bold text-white inline-flex items-center gap-1.5`}>
                <Heart className="w-4 h-4 fill-current" style={{ color: theme.accentSoft }} />
                {isHindu ? 'Blessings Wall' : 'Dua & Wishes Wall'}
              </h3>
              <button
                type="button"
                onClick={() => setDuaModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                aria-label="Close Dua Wall"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostDua} className="space-y-2">
              <input
                type="text"
                value={duaAuthor}
                onChange={(e) => setDuaAuthor(e.target.value)}
                placeholder="Your Name / Family"
                className="w-full rounded-xl px-3 py-2 text-xs border bg-black/35 text-white placeholder:text-white/55"
                style={{ borderColor: `${theme.accentHex}55` }}
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={duaText}
                  onChange={(e) => setDuaText(e.target.value)}
                  placeholder="Write your heartfelt wish..."
                  className="flex-1 rounded-xl px-3 py-2 text-xs border bg-black/35 text-white placeholder:text-white/55"
                  style={{ borderColor: `${theme.accentHex}55` }}
                />
                <button
                  type="submit"
                  className="px-4 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                  style={{ background: theme.ctaGrad, color: theme.ctaText }}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {duas.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border px-3 py-2 text-xs bg-white/5"
                  style={{ borderColor: `${theme.accentHex}33` }}
                >
                  <p className="font-bold" style={{ color: theme.accentSoft }}>{d.name}</p>
                  <p className="text-white/90 mt-0.5">{d.wish}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TRAVEL, PARKING & CALENDAR INFO MODAL ==================== */}
      {travelModalOpen && (
        <div
          className="fixed inset-0 z-[220] bg-black/72 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setTravelModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-3xl border p-5 space-y-3 text-left shadow-2xl"
            style={{
              backgroundColor: theme.bgBase,
              borderColor: theme.accentSoft,
              color: theme.textPrimary,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className={`${theme.headingFontClass} text-xl font-bold text-white inline-flex items-center gap-1.5`}>
                <Car className="w-4 h-4" style={{ color: theme.accentSoft }} />
                Travel &amp; Venue Guide
              </h3>
              <button
                type="button"
                onClick={() => setTravelModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                aria-label="Close Travel Guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <p className="font-bold" style={{ color: theme.accentSoft }}>Venue &amp; Parking</p>
                <p className="text-white/90 mt-0.5">{primaryVenue} — {primaryAddress}</p>
                <p className="text-white/75 mt-1">{invite.parkingInfo || invite.transport || 'Ample guest parking available near main gate.'}</p>
              </div>
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <p className="font-bold" style={{ color: theme.accentSoft }}>Stay &amp; Hotels</p>
                <p className="text-white/85 mt-0.5">{invite.hotelInfo || invite.accommodation || 'Partner hotels & guest suites located within 10 mins.'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={primaryMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 rounded-full text-[11px] font-bold text-center"
                style={{ background: theme.ctaGrad, color: theme.ctaText }}
              >
                Google Maps
              </a>
              <a
                href={buildGoogleCalendarUrl({
                  title: `${coupleTitle} — ${theme.act3Heading}`,
                  dateStr: weddingDateStr,
                  timeStr: primaryTime,
                  venue: primaryVenue,
                  address: primaryAddress,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 rounded-full text-[11px] font-bold text-center border border-white/25 bg-white/10 text-white"
              >
                Google Calendar
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HEART CALENDAR POPUP MODAL (AUTO-OPENS ON SCRATCH) ==================== */}
      <Dream3DHeartCalendarPopup
        theme={theme}
        dateStr={weddingDateStr}
        coupleTitle={coupleTitle}
        open={heartPopupOpen}
        onClose={() => setHeartPopupOpen(false)}
        onZoomThroughHeart={() => {
          setHeartPopupOpen(false);
          zoomToStage(3, true);
        }}
      />
    </div>
  );
};
