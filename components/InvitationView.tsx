import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  MapPin,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BISMILLAH_ARABIC,
  BISMILLAH_ENGLISH,
  CREATOR_AUTHOR,
  CREATOR_SIGNATURE,
  DEFAULT_SONG_URL,
  getCategoryMeta,
  getDefaultSongForTheme,
  HINDU_MANTRA_ENGLISH,
  HINDU_MANTRA_SANSKRIT,
  HINDU_NAMASTE_ENGLISH,
  HINDU_NAMASTE_HINDI,
  resolveThemeKey,
  THEMES,
  UNIVERSAL_GREETING_SUBTITLE,
  UNIVERSAL_GREETING_TITLE,
  type GreetingStyle,
  type InviteData,
  type LangCode,
} from '../types/invite';
import { OpeningGate } from './OpeningGate';
import { ProgrammeSection } from './ProgrammeSection';
import { ScratchHeart, type ScratchShape } from './ScratchHeart';
import {
  AutoSlideCards,
  type AutoSlideItem,
  type CardDesignVariant,
} from './AutoSlideCards';
import { HoloIntroOverlay } from './HoloInviteParts';
import { HOLO_CATEGORY_IMAGES } from '../lib/cinematicAssets';
import {
  buildGoogleCalendarUrl,
  exportStoryTeaserPng,
  getGuestNameFromUrl,
} from '../lib/inviteExtras';
import {
  readStoredJson,
  writeStoredJson,
  type DuaWishEntry,
  type RsvpRecord,
} from './YearRoundToolsPanel';

interface InvitationViewProps {
  invite: InviteData;
  contained?: boolean;
  fullscreenModal?: boolean;
  isDemo?: boolean;
  createdBy?: string;
  gateReplayKey?: number;
  onBack?: () => void;
}

function formatDateLocale(
  day: string,
  lang: LangCode,
  opts: Intl.DateTimeFormatOptions,
) {
  if (!day) return '';
  const d = new Date(`${day}T12:00:00`);
  if (Number.isNaN(d.getTime())) return day;
  const loc =
    lang === 'hi'
      ? 'hi-IN'
      : lang === 'ur'
        ? 'ur-PK-u-nu-arabext'
        : 'en-IN';
  return d.toLocaleDateString(loc, opts);
}

function formatTimeLocale(t: string, lang: LangCode) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
  if (!m) return t || '';
  const h = Number(m[1]);
  const mins = Number(m[2]);
  if (lang === 'hi') {
    const period = h < 12 ? 'प्रातः' : h < 17 ? 'अपराह्न' : 'सायं';
    return `${h % 12 || 12}:${String(mins).padStart(2, '0')} ${period}`;
  }
  if (lang === 'ur') {
    const loc = 'ur-PK-u-nu-arabext';
    return `${(h % 12 || 12).toLocaleString(loc)}:${mins.toLocaleString(loc, {
      minimumIntegerDigits: 2,
    })} ${h < 12 ? 'صبح' : 'شام'}`;
  }
  const d = new Date(`2000-01-01T${t}:00`);
  return Number.isNaN(d.getTime())
    ? t
    : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export const InvitationView: React.FC<InvitationViewProps> = ({
  invite,
  contained = false,
  fullscreenModal = false,
  isDemo = false,
  createdBy = CREATOR_SIGNATURE,
  gateReplayKey = 0,
  onBack,
}) => {
  const isContained = contained || fullscreenModal;
  const isCompact = contained && !fullscreenModal;
  const theme = THEMES[resolveThemeKey(invite.theme)] || THEMES.emerald;
  const tradition = invite.tradition || theme.tradition;
  const isHindu =
    tradition === 'hindu' ||
    invite.weddingTraditionChoice === 'hindu' ||
    invite.eventCategory === 'wedding-hindu';
  const isMuslim =
    tradition === 'nikah' ||
    invite.weddingTraditionChoice === 'muslim' ||
    invite.eventCategory === 'wedding-nikah';
  const rawGreeting: GreetingStyle = invite.greetingStyle || 'universal';
  const greetingStyle: GreetingStyle =
    rawGreeting === 'arabic' && isHindu
      ? 'universal'
      : rawGreeting === 'sanskrit' && isMuslim && !isHindu
        ? 'universal'
        : rawGreeting;
  const isUniversalGreeting = greetingStyle === 'universal';
  const isSanskritGreeting = greetingStyle === 'sanskrit';
  const programmeStyle = invite.programmeStyle || theme.programmeStyle;
  type InviteBlueprint = {
    scratchShape: ScratchShape;
    countdown: 'flip' | 'arch' | 'ticket' | 'chamfer' | 'stamp' | 'film';
    programme: CardDesignVariant;
    map: 'arch' | 'polaroid' | 'brackets' | 'stamp';
    dress: CardDesignVariant;
    detail: CardDesignVariant;
  };
  const INVITE_BLUEPRINTS: InviteBlueprint[] = [
    { scratchShape: 'heart', countdown: 'flip', programme: 'passport', map: 'polaroid', dress: 'scratch', detail: 'envelope' },
    { scratchShape: 'diamond', countdown: 'stamp', programme: 'deck', map: 'brackets', dress: 'flip', detail: 'ribbon' },
    { scratchShape: 'ticket', countdown: 'film', programme: 'film', map: 'stamp', dress: 'accordion', detail: 'scratch' },
    { scratchShape: 'seal', countdown: 'arch', programme: 'arch', map: 'arch', dress: 'ribbon', detail: 'passport' },
    { scratchShape: 'heart', countdown: 'chamfer', programme: 'accordion', map: 'polaroid', dress: 'passport', detail: 'flip' },
    { scratchShape: 'ticket', countdown: 'ticket', programme: 'ribbon', map: 'brackets', dress: 'scratch', detail: 'deck' },
    { scratchShape: 'diamond', countdown: 'flip', programme: 'timeline', map: 'arch', dress: 'deck', detail: 'film' },
    { scratchShape: 'seal', countdown: 'stamp', programme: 'flip', map: 'stamp', dress: 'envelope', detail: 'scratch' },
    { scratchShape: 'heart', countdown: 'film', programme: 'passport', map: 'brackets', dress: 'film', detail: 'accordion' },
    { scratchShape: 'ticket', countdown: 'arch', programme: 'deck', map: 'arch', dress: 'ribbon', detail: 'envelope' },
    { scratchShape: 'diamond', countdown: 'ticket', programme: 'film', map: 'polaroid', dress: 'flip', detail: 'timeline' },
    { scratchShape: 'seal', countdown: 'chamfer', programme: 'arch', map: 'stamp', dress: 'scratch', detail: 'ribbon' },
  ];
  const blueprintSeed = `${invite.theme}|${invite.eventCategory || ''}|${invite.bride || ''}|${invite.venue || ''}`;
  let blueprintHash = 0;
  for (let i = 0; i < blueprintSeed.length; i++) {
    blueprintHash = (blueprintHash * 31 + blueprintSeed.charCodeAt(i)) >>> 0;
  }
  const blueprint = INVITE_BLUEPRINTS[blueprintHash % INVITE_BLUEPRINTS.length];
  const programmeVariant = blueprint.programme;
  const detailVariant = blueprint.detail;
  const mapFrame = blueprint.map;
  const countdownStyle = blueprint.countdown;

  const availableLangs: LangCode[] = useMemo(() => {
    const src = invite.languages?.length
      ? invite.languages
      : ([isHindu ? 'en' : 'en', isHindu ? 'hi' : 'ur'] as LangCode[]);
    const unique = Array.from(new Set(src)).filter(
      (l): l is LangCode => l === 'en' || l === 'hi' || l === 'ur',
    );
    return unique.length > 0 ? unique : ['en'];
  }, [invite.languages, isHindu]);

  const [lang, setLang] = useState<LangCode>('en');

  useEffect(() => {
    if (!availableLangs.includes(lang)) {
      setLang(availableLangs[0] || 'en');
    }
  }, [availableLangs, lang]);

  const isHindi = lang === 'hi';
  const isUrdu = lang === 'ur';
  const isSec = lang !== 'en';

  const eventCategory = invite.eventCategory || (isHindu ? 'wedding-hindu' : 'wedding-nikah');
  const isWeddingCategory =
    eventCategory === 'wedding-nikah' || eventCategory === 'wedding-hindu';
  const categoryMeta = getCategoryMeta(eventCategory);
  const firstVenuePhoto = invite.venuePhotos?.[0]?.url?.trim() || '';
  const userUploadedHeroPhoto =
    invite.photo?.trim() ||
    (invite.backgroundMode === 'custom' ? invite.customBackgroundUrl?.trim() || '' : '') ||
    firstVenuePhoto;
  const usesCustomBackground = Boolean(userUploadedHeroPhoto);
  const bgArtwork = usesCustomBackground
    ? userUploadedHeroPhoto
    : eventCategory === 'baby-born'
      ? HOLO_CATEGORY_IMAGES.babyBorn
      : eventCategory === 'celebration'
        ? HOLO_CATEGORY_IMAGES.birthday
        : theme.artwork;

  // Per-occasion distinct holographic color glass aura so every category feels unique & premium
  const holoAuraMap: Record<string, { overlay: string; shimmer: string; borderGlow: string }> = {
    'baby-born': {
      overlay: 'linear-gradient(155deg, rgba(14,165,233,0.22) 0%, rgba(244,114,182,0.18) 48%, rgba(8,28,74,0.62) 100%)',
      shimmer: 'radial-gradient(ellipse 80% 50% at 50% 18%, rgba(186,230,253,0.34), rgba(251,207,232,0.2) 45%, transparent 78%)',
      borderGlow: 'rgba(186,230,253,0.55)',
    },
    'house-opening': {
      overlay: 'linear-gradient(155deg, rgba(20,184,166,0.22) 0%, rgba(2,132,199,0.22) 52%, rgba(5,28,56,0.68) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 48% at 50% 16%, rgba(153,246,228,0.28), rgba(125,211,252,0.16) 50%, transparent 80%)',
      borderGlow: 'rgba(94,234,212,0.5)',
    },
    'blood-donation': {
      overlay: 'linear-gradient(155deg, rgba(225,29,72,0.22) 0%, rgba(30,64,175,0.28) 54%, rgba(12,18,46,0.72) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 46% at 50% 15%, rgba(253,164,175,0.24), rgba(96,165,250,0.18) 52%, transparent 80%)',
      borderGlow: 'rgba(251,113,133,0.48)',
    },
    'muslim-festival': {
      overlay: 'linear-gradient(155deg, rgba(56,189,248,0.22) 0%, rgba(37,99,235,0.28) 52%, rgba(3,14,42,0.72) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 48% at 50% 15%, rgba(186,230,253,0.3), rgba(59,130,246,0.18) 52%, transparent 80%)',
      borderGlow: 'rgba(125,211,252,0.55)',
    },
    'hindu-festival': {
      overlay: 'linear-gradient(155deg, rgba(245,158,11,0.22) 0%, rgba(67,56,202,0.26) 54%, rgba(10,14,42,0.72) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 48% at 50% 16%, rgba(253,230,138,0.28), rgba(129,140,248,0.18) 52%, transparent 80%)',
      borderGlow: 'rgba(252,211,77,0.48)',
    },
    dawat: {
      overlay: 'linear-gradient(155deg, rgba(217,119,6,0.2) 0%, rgba(30,58,138,0.3) 54%, rgba(5,16,44,0.72) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 48% at 50% 16%, rgba(254,240,138,0.22), rgba(96,165,250,0.18) 52%, transparent 80%)',
      borderGlow: 'rgba(251,191,36,0.46)',
    },
    'shop-opening': {
      overlay: 'linear-gradient(155deg, rgba(245,158,11,0.22) 0%, rgba(2,132,199,0.26) 52%, rgba(6,16,42,0.74) 100%)',
      shimmer: 'radial-gradient(ellipse 75% 48% at 50% 16%, rgba(254,240,138,0.28), rgba(125,211,252,0.18) 52%, transparent 80%)',
      borderGlow: 'rgba(251,191,36,0.55)',
    },
    celebration: {
      overlay: 'linear-gradient(155deg, rgba(168,85,247,0.24) 0%, rgba(14,165,233,0.24) 52%, rgba(10,14,48,0.7) 100%)',
      shimmer: 'radial-gradient(ellipse 78% 48% at 50% 16%, rgba(216,180,254,0.3), rgba(125,211,252,0.24) 52%, transparent 80%)',
      borderGlow: 'rgba(196,181,253,0.52)',
    },
  };
  const holoAura = holoAuraMap[eventCategory] || {
    overlay: 'linear-gradient(155deg, rgba(37,99,235,0.24) 0%, rgba(14,165,233,0.18) 50%, rgba(3,12,38,0.72) 100%)',
    shimmer: 'radial-gradient(ellipse 78% 48% at 50% 16%, rgba(186,230,253,0.28), rgba(56,189,248,0.16) 52%, transparent 80%)',
    borderGlow: 'rgba(125,211,252,0.5)',
  };

  const [introDone, setIntroDone] = useState(true);
  const [gateOpen, setGateOpen] = useState(false);
  const [localReplayKey, setLocalReplayKey] = useState(0);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeTint, setActiveTint] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [scrollProg, setScrollProg] = useState(0);
  const [copiedMsg, setCopiedMsg] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState('');

  const [rsvpName, setRsvpName] = useState('');
  const [rsvpAttend, setRsvpAttend] = useState('Joyfully attending');
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpDiet, setRsvpDiet] = useState<'veg' | 'non-veg' | 'jain' | 'any'>('any');
  const [rsvpMessage, setRsvpMessage] = useState('');
  const guestName = useMemo(() => getGuestNameFromUrl(), []);

  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Strict song lock: Demo views always play the theme's fixed assigned song;
  // delivered/custom links strictly play the customer's chosen or uploaded private song.
  const songUrl = isDemo
    ? getDefaultSongForTheme(theme.key).url
    : invite.musicMode === 'off'
      ? ''
      : invite.music !== undefined
        ? invite.music
        : DEFAULT_SONG_URL;

  const resetScrollTop = () => {
    if (isContained && containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    } else if (!isContained) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setScrollProg(0);
    setActiveTint(0);
  };

  useEffect(() => {
    setIntroDone(true);
    setGateOpen(false);
    setScratchRevealed(false);
    resetScrollTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gateReplayKey, theme.key, bgArtwork]);

  useEffect(() => {
    if (isContained || gateOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isContained, gateOpen]);

  const handleReplayOpening = () => {
    resetScrollTop();
    setIntroDone(true);
    setGateOpen(false);
    setLocalReplayKey((k) => k + 1);
  };

  useEffect(() => {
    const updateCount = () => {
      const target = new Date(
        `${invite.date}T${invite.time || '00:00'}:00`,
      ).getTime();
      const diff = Number.isFinite(target)
        ? Math.max(0, Math.floor((target - Date.now()) / 1000))
        : 0;
      setCountdown({
        d: Math.floor(diff / 86400),
        h: Math.floor((diff % 86400) / 3600),
        m: Math.floor((diff % 3600) / 60),
        s: diff % 60,
      });
    };
    updateCount();
    const id = window.setInterval(updateCount, 1000);
    return () => window.clearInterval(id);
  }, [invite.date, invite.time]);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) {
        el.pause();
        el.currentTime = 0;
      }
    };
  }, [songUrl]);

  const startMusicOnGesture = () => {
    const audio = audioRef.current;
    if (!audio || !songUrl) return;
    audio.volume = 0.85;
    audio
      .play()
      .then(() => setMusicPlaying(true))
      .catch(() => setMusicPlaying(false));
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicPlaying) {
      audio.pause();
      setMusicPlaying(false);
    } else {
      audio.volume = 0.85;
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    }
  };


  useEffect(() => {
    const scroller = isContained ? containerRef.current : window;
    if (!scroller) return;

    const handleScroll = () => {
      if (isContained && containerRef.current) {
        const el = containerRef.current;
        const max = el.scrollHeight - el.clientHeight;
        setScrollProg(max > 0 ? el.scrollTop / max : 0);
        const mid = el.getBoundingClientRect().top + el.clientHeight / 2;
        const secs = el.querySelectorAll<HTMLElement>('[data-tint]');
        secs.forEach((sec) => {
          const r = sec.getBoundingClientRect();
          if (r.top <= mid && r.bottom > mid) {
            setActiveTint(Number(sec.dataset.tint) as 0 | 1 | 2 | 3 | 4);
          }
        });
      } else {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProg(max > 0 ? window.scrollY / max : 0);
        const mid = window.innerHeight / 2;
        const secs = document.querySelectorAll<HTMLElement>('[data-tint]');
        secs.forEach((sec) => {
          const r = sec.getBoundingClientRect();
          if (r.top <= mid && r.bottom > mid) {
            setActiveTint(Number(sec.dataset.tint) as 0 | 1 | 2 | 3 | 4);
          }
        });
      }
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, [isContained]);

  const val = (k: keyof InviteData) => {
    if (isHindi) {
      const hiKey = `${k}_hi` as keyof InviteData;
      const hiVal = invite[hiKey];
      if (typeof hiVal === 'string' && hiVal.trim()) return hiVal;
      if (isHindu) {
        const fallbackSec = invite[`${k}_ur` as keyof InviteData];
        if (typeof fallbackSec === 'string' && fallbackSec.trim()) {
          return fallbackSec;
        }
      }
    }
    if (isUrdu) {
      const urKey = `${k}_ur` as keyof InviteData;
      const urVal = invite[urKey];
      if (typeof urVal === 'string' && urVal.trim()) return urVal;
    }
    const base = invite[k];
    return typeof base === 'string' ? base : '';
  };

  const brideDisplay = val('bride') || (isHindu ? 'Ananya' : 'Ayesha');
  const groomDisplay = val('groom') || (isHindu ? 'Aarav' : 'Ahmed');
  const formattedDate = formatDateLocale(invite.date, lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedDay = formatDateLocale(invite.date, lang, {
    weekday: 'long',
  });
  const formattedTime = formatTimeLocale(invite.time, lang);

  const hasEvents = useMemo(
    () => (invite.events || []).some((e) => e.name.trim()),
    [invite.events],
  );

  const detailSlideItems = useMemo<AutoSlideItem[]>(() => {
    const items: AutoSlideItem[] = [];
    const transportText = val('transport');
    const accommodationText = val('accommodation');
    const giftsText = val('gifts');
    if (transportText) {
      items.push({
        id: 'detail-transport',
        kicker: isHindi
          ? 'आतिथ्य एवं सूचना'
          : isUrdu
            ? 'کام کی باتیں'
            : 'Guest Guide',
        title: isHindi
          ? 'यातायात व्यवस्था'
          : isUrdu
            ? 'سفری انتظامات'
            : 'Transportation',
        body: transportText,
      });
    }
    if (accommodationText) {
      items.push({
        id: 'detail-accommodation',
        kicker: isHindi
          ? 'आतिथ्य एवं सूचना'
          : isUrdu
            ? 'کام کی باتیں'
            : 'Guest Guide',
        title: isHindi
          ? 'आवास व्यवस्था'
          : isUrdu
            ? 'قیام گاہ'
            : 'Accommodation',
        body: accommodationText,
      });
    }
    if (invite.parkingInfo?.trim()) {
      items.push({
        id: 'detail-parking',
        kicker: isHindi
          ? 'आतिथ्य एवं सूचना'
          : isUrdu
            ? 'کام کی باتیں'
            : 'Guest Guide',
        title: isHindi ? 'पार्किंग जानकारी' : isUrdu ? 'پارکنگ' : 'Parking',
        body: invite.parkingInfo.trim(),
      });
    }
    if (invite.hotelInfo?.trim()) {
      items.push({
        id: 'detail-hotel',
        kicker: isHindi
          ? 'आतिथ्य एवं सूचना'
          : isUrdu
            ? 'کام کی باتیں'
            : 'Guest Guide',
        title: isHindi ? 'नज़दीकी होटल' : isUrdu ? 'قریبی ہوٹل' : 'Nearby Stay',
        body: invite.hotelInfo.trim(),
      });
    }
    if (giftsText) {
      items.push({
        id: 'detail-gifts',
        kicker: isHindi
          ? 'आतिथ्य एवं सूचना'
          : isUrdu
            ? 'کام کی باتیں'
            : 'Guest Guide',
        title: isHindi ? 'आशीर्वाद' : isUrdu ? 'تحائف' : 'Gifts',
        body: giftsText,
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite, lang]);

  const mapQuery = encodeURIComponent(
    [invite.venue, invite.address].filter(Boolean).join(' '),
  );
  const mapsHref = /^https:\/\//i.test(invite.maps || '')
    ? invite.maps
    : `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const mapEmbed = `https://www.google.com/maps?q=${mapQuery}&output=embed`;

  const handleSaveDate = () => {
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const start = `${invite.date.replace(/-/g, '')}T${(
      invite.time || '10:00'
    ).replace(':', '')}00`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Royal Invite Studio SK//EN',
      'BEGIN:VEVENT',
      `UID:${Date.now()}@royal-invite`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `SUMMARY:${isWeddingCategory ? `Wedding of ${invite.bride} & ${invite.groom}` : `${invite.bride} — ${invite.groom}`}`,
      `LOCATION:${[invite.venue, invite.address].filter(Boolean).join(', ')}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `${invite.bride}-${invite.groom}-invite.ics`.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: isWeddingCategory
            ? `${invite.bride} & ${invite.groom} — Wedding Invitation`
            : `${invite.bride} — ${invite.groom}`,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedMsg(isHindi ? 'कॉपी हो गया' : isUrdu ? 'کاپی ہو گیا' : 'Copied');
      window.setTimeout(() => setCopiedMsg(''), 2000);
    } catch {
      setCopiedMsg('Ready to share');
    }
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isYes = /joyfully|attending|yes/i.test(rsvpAttend) && !/sorry|unable|no/i.test(rsvpAttend);
    if (rsvpName.trim()) {
      const existingRsvps = readStoredJson<RsvpRecord[]>('sk_rsvp_demo_default', []);
      const record: RsvpRecord = {
        id: `rsvp_${Date.now()}`,
        name: rsvpName.trim(),
        attending: isYes ? 'yes' : 'no',
        guests: isYes ? Math.max(1, rsvpGuests) : 0,
        diet: rsvpDiet,
        wish: rsvpMessage.trim(),
        addedAt: new Date().toISOString(),
      };
      writeStoredJson('sk_rsvp_demo_default', [record, ...existingRsvps].slice(0, 120));
      if (rsvpMessage.trim()) {
        const existingDuas = readStoredJson<DuaWishEntry[]>('sk_duas_demo_default', []);
        const dua: DuaWishEntry = {
          id: `dua_${Date.now()}`,
          name: rsvpName.trim(),
          wish: rsvpMessage.trim(),
          addedAt: new Date().toISOString(),
        };
        writeStoredJson('sk_duas_demo_default', [dua, ...existingDuas].slice(0, 120));
      }
    }
    const cleanPhone = (invite.whatsapp || '').replace(/\D/g, '');
    const dietLabel = rsvpDiet === 'any' ? '' : ` Food: ${rsvpDiet}.`;
    const text = isWeddingCategory
      ? `Hello! I am ${rsvpName}. RSVP for the wedding of ${invite.bride} & ${invite.groom}: ${rsvpAttend}. Guests: ${rsvpGuests}.${dietLabel}` +
        (rsvpMessage ? ` ${rsvpMessage}` : '')
      : `Hello! I am ${rsvpName}. RSVP for ${invite.bride} (${invite.groom}): ${rsvpAttend}. Guests: ${rsvpGuests}.${dietLabel}` +
        (rsvpMessage ? ` ${rsvpMessage}` : '');
    if (cleanPhone) {
      const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
      window.location.href = waLink;
      setRsvpStatus(
        isHindi
          ? 'व्हाट्सऐप खुल रहा है...'
          : isUrdu
            ? 'واٹس ایپ کھل رہا ہے...'
            : 'Opening WhatsApp...',
      );
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setRsvpStatus(
          isHindi
            ? 'उत्तर कॉपी हो गया! कृपया परिवार को भेजें।'
            : isUrdu
              ? 'جواب کاپی ہو گیا۔ براہ کرم میزبانوں کو بھیج دیں'
              : 'Reply copied! Please send it to the hosts.',
        );
      } catch {
        setRsvpStatus(text);
      }
    }
  };

  const scrollToSection = (id: string) => {
    const rootEl = isContained ? containerRef.current : document;
    const target = rootEl?.querySelector(`#${id}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tintColor =
    activeTint === 1
      ? theme.palette.t1
      : activeTint === 2
        ? theme.palette.t2
        : activeTint === 3
          ? theme.palette.t3
          : activeTint === 4
            ? theme.palette.t4
            : 'transparent';

  const posMode = isContained ? 'absolute' : 'fixed';

  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 7.3 + 4) % 94}%`,
        size: 9 + (idx % 5) * 2,
        dur: `${8 + (idx % 5) * 1.4}s`,
        delay: `${(idx * 0.7) % 5}s`,
      })),
    [],
  );

  const countLoc = isHindi ? 'hi-IN' : isUrdu ? 'ur-PK-u-nu-arabext' : 'en-IN';
  const baseFilter = theme.artFilter ? `${theme.artFilter} ` : '';
  const fontClass = isUrdu
    ? 'font-arabic'
    : isHindi
      ? 'font-hindi'
      : 'font-display';

  return (
    <div
      dir={isUrdu ? 'rtl' : 'ltr'}
      className={`relative w-full ${
        isContained ? 'h-full overflow-hidden' : 'min-h-[100dvh] overflow-x-hidden'
      } ${fontClass}`}
      style={{
        backgroundColor: theme.palette.page,
        color: theme.palette.ink,
      }}
    >
      {songUrl && <audio ref={audioRef} src={songUrl} loop preload="auto" />}

      {/* ~3-Second Holographic Opening Preview before the physical gate/envelope */}
      {!introDone && !isCompact && (
        <HoloIntroOverlay
          title={isWeddingCategory ? `${brideDisplay} & ${groomDisplay}` : brideDisplay}
          subtitle={!isWeddingCategory ? categoryMeta.label : theme.openingLabel}
          monogram={
            isWeddingCategory
              ? `${(brideDisplay || 'A').charAt(0).toUpperCase()} & ${(groomDisplay || 'S').charAt(0).toUpperCase()}`
              : (brideDisplay || 'SK').slice(0, 2).toUpperCase()
          }
          imageUrl={
            invite.photo?.trim()
              ? invite.photo.trim()
              : usesCustomBackground
                ? bgArtwork
                : eventCategory === 'baby-born'
                  ? HOLO_CATEGORY_IMAGES.babyBorn
                  : eventCategory === 'celebration'
                    ? HOLO_CATEGORY_IMAGES.birthday
                    : bgArtwork
          }
          accentHex={theme.palette.head}
          contained={isContained}
          onFinish={() => setIntroDone(true)}
        />
      )}

      {/* Fixed/Contained Opening Animation Overlay (Sits cleanly above scrolled content) */}
      {!gateOpen && (introDone || isCompact) && (
        <OpeningGate
          key={`${theme.key}-${gateReplayKey}-${localReplayKey}-${bgArtwork}`}
          theme={theme}
          tradition={tradition}
          greetingStyle={greetingStyle}
          headerLabel={!isWeddingCategory ? categoryMeta.label : undefined}
          backgroundArtwork={bgArtwork}
          usesCustomBackground={usesCustomBackground}
          brideName={brideDisplay}
          groomName={groomDisplay}
          formattedDate={formattedDate}
          activeLang={lang}
          contained={isContained}
          onStartMusic={startMusicOnGesture}
          onComplete={() => setGateOpen(true)}
        />
      )}

      {/* Dynamic Holographic Photo / Occasion Aurora Background Layer */}
      <div className={`${posMode} inset-0 z-0 overflow-hidden pointer-events-none`}>
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[2200ms] ease-out"
          style={{
            backgroundImage: `url("${bgArtwork}")`,
            transform: gateOpen ? 'scale(1.02)' : 'scale(1.06)',
            opacity: usesCustomBackground ? 0.92 : 0.85,
            filter: usesCustomBackground
              ? 'saturate(1.08) contrast(1.04)'
              : `${baseFilter}hue-rotate(${(scrollProg * 48).toFixed(1)}deg) saturate(${
                  1.06 + scrollProg * 0.25
                })`,
          }}
        />
        {/* Category-specific iridescent holographic prism sweep (keeps baby / user photos crystal clear!) */}
        <div
          className="absolute inset-0 transition-opacity duration-[1200ms]"
          style={{
            background: holoAura.shimmer,
            mixBlendMode: 'screen',
            opacity: 0.72,
          }}
        />
        {!usesCustomBackground && (
          <div
            className="absolute inset-0 transition-colors duration-[1500ms] ease-in-out"
            style={{
              backgroundColor: tintColor,
              mixBlendMode: 'color',
              opacity: activeTint === 0 ? 0 : 0.42,
            }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: usesCustomBackground
              ? eventCategory === 'baby-born'
                ? 'linear-gradient(180deg, rgba(6,18,46,0.22) 0%, rgba(14,32,72,0.34) 48%, rgba(4,14,38,0.68) 100%)'
                : holoAura.overlay
              : `linear-gradient(180deg, rgba(6,16,44,0.32) 0%, ${theme.palette.page}a8 52%, ${theme.palette.page}d2 100%)`,
          }}
        />
        {/* Soft Holographic Inner Glass Frame Rim */}
        <div
          className="absolute inset-2 sm:inset-3 rounded-[28px] pointer-events-none"
          style={{
            border: `1px solid ${holoAura.borderGlow}`,
            boxShadow: `inset 0 0 36px ${holoAura.borderGlow}33`,
          }}
        />
      </div>

      {/* Falling Petals Layer */}
      {gateOpen && (
        <div
          className={`${posMode} inset-0 z-10 pointer-events-none overflow-hidden`}
          aria-hidden="true"
        >
          {petals.map((p) => (
            <span
              key={p.id}
              className="absolute -top-8 rounded-tr-[80%] rounded-bl-[80%] animate-petal-fall"
              style={
                {
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${p.size * 1.35}px`,
                  backgroundColor:
                    activeTint === 0 ? theme.palette.head : tintColor,
                  opacity: 0.78,
                  '--fall-dur': p.dur,
                  '--fall-delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Demo-Only Back Button (Hidden on Delivered Client Links & Embedded Phone Mockup) */}
      {isDemo && !isCompact && (
        <div className={`${posMode} top-3 left-3 z-[70]`}>
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else window.location.href = '/';
            }}
            className="group h-9 pl-2.5 pr-3.5 rounded-full backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.45)] flex items-center gap-1.5 text-[11px] font-playfair font-bold uppercase tracking-[0.14em] transition-all hover:scale-105 cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${theme.palette.wall}e8 0%, rgba(16, 16, 14, 0.88) 100%)`,
              color: theme.palette.head,
              border: `1px solid ${theme.palette.head}88`,
            }}
            title={
              isHindi
                ? 'स्टूडियो पर वापस जाएं'
                : isUrdu
                  ? 'واپس اسٹوڈیو جائیں'
                  : 'Back to Royal Invite Studio'
            }
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>
              {isHindi ? 'वापस' : isUrdu ? 'واپس' : 'Back'}
            </span>
          </button>
        </div>
      )}

      {/* Floating Top Controls: Music & Replay (Clears phone notch in contained preview) */}
      <div
        className={`${posMode} ${
          isCompact ? 'top-8 right-2.5' : 'top-3 right-3'
        } z-[70] flex items-center gap-1.5`}
      >
        {gateOpen && (
          <button
            type="button"
            onClick={handleReplayOpening}
            className={`${
              isCompact ? 'h-8 px-2.5 text-[10px]' : 'h-9 px-3 text-[11px]'
            } rounded-lg font-playfair font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md transition-transform hover:scale-105 cursor-pointer`}
            style={{
              backgroundColor: 'rgba(20, 20, 18, 0.76)',
              color: theme.palette.head,
              border: `1px solid ${theme.palette.accent}66`,
            }}
            title="Replay opening animation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
        )}

        {songUrl && (
          <button
            type="button"
            onClick={toggleMusic}
            className={`${
              isCompact ? 'w-8 h-8' : 'w-9 h-9'
            } rounded-lg flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer`}
            style={{
              backgroundColor: theme.palette.btn,
              color: '#ffffff',
            }}
            aria-label={musicPlaying ? 'Pause music' : 'Play music'}
            title={musicPlaying ? 'Pause background song' : 'Play background song'}
          >
            {musicPlaying ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 opacity-80" />
            )}
          </button>
        )}
      </div>

      {/* Scrollable Inner Card Canvas */}
      <div
        ref={containerRef}
        className={`relative z-20 w-full min-w-0 max-w-full ${
          isContained
            ? gateOpen
              ? 'h-full overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar'
              : 'h-full overflow-hidden touch-none'
            : 'overflow-x-hidden'
        }`}
      >
        <main className={`w-full min-w-0 overflow-x-hidden ${gateOpen ? 'reveal-active' : ''}`}>
          {/* 1. HERO SECTION */}
          <section
            id="sec-hero"
            data-tint="0"
            className={`relative w-full min-w-0 flex flex-col items-center justify-center text-center ${
              isCompact ? 'min-h-[650px] px-4 pt-20 pb-14' : 'min-h-[100dvh] px-5 sm:px-6 py-20'
            }`}
          >
            <div className="w-full min-w-0 max-w-xl mx-auto">
              {(guestName || invite.personalizedGuestDefault?.trim()) && (
                <div
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 mb-3 rounded-full text-[11px] font-medium border backdrop-blur-md"
                  style={{
                    borderColor: `${theme.palette.head}70`,
                    backgroundColor: 'rgba(10,14,24,0.42)',
                    color: theme.palette.head,
                  }}
                >
                  <span>
                    {isHindi
                      ? 'सादर आमंत्रित:'
                      : isUrdu
                        ? 'معزز مہمان:'
                        : 'Cordially Inviting'}
                  </span>
                  <strong className="font-semibold">
                    {guestName || invite.personalizedGuestDefault?.trim()}
                  </strong>
                </div>
              )}
              <p
                className="italic text-sm sm:text-lg font-medium tracking-wide"
                style={{ color: theme.palette.head }}
              >
                {!isWeddingCategory
                  ? categoryMeta.label
                  : isHindu
                    ? isHindi
                      ? HINDU_NAMASTE_HINDI
                      : isUrdu
                        ? 'نمسکار · شبھ ویواہ'
                        : HINDU_NAMASTE_ENGLISH
                    : isHindi
                      ? 'आदाब · शुभ निकाह व वलीमा'
                      : isUrdu
                        ? 'ہم شادی کے بندھن میں بندھ رہے ہیں'
                        : "We're getting married"}
              </p>

              <div className="flex items-center justify-center gap-3 my-4">
                <span
                  className="h-px w-12 sm:w-16"
                  style={{ backgroundColor: theme.palette.accent }}
                />
                <span style={{ color: theme.palette.accent }}>
                  {!isWeddingCategory || isUniversalGreeting ? '✦' : isSanskritGreeting ? 'ॐ' : '♥'}
                </span>
                <span
                  className="h-px w-12 sm:w-16"
                  style={{ backgroundColor: theme.palette.accent }}
                />
              </div>

              {/* Feature real uploaded photo, adorable newborn baby art, or birthday cake/balloons art */}
              {(eventCategory === 'baby-born' || eventCategory === 'celebration' || invite.photo?.trim()) && (
                <div className="mx-auto mb-5 w-44 h-44 sm:w-52 sm:h-52 rounded-full p-1.5 border border-[#f5dfa8]/65 shadow-[0_18px_45px_rgba(0,0,0,0.45)] holo-card bg-white/10">
                  <img
                    src={
                      invite.photo?.trim()
                        ? invite.photo.trim()
                        : eventCategory === 'baby-born'
                          ? HOLO_CATEGORY_IMAGES.babyBorn
                          : HOLO_CATEGORY_IMAGES.birthday
                    }
                    alt={
                      invite.photo?.trim()
                        ? brideDisplay
                        : eventCategory === 'baby-born'
                          ? 'Cute sleeping newborn baby'
                          : 'Celebration balloons and cake'
                    }
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              )}

              {isWeddingCategory ? (
                <>
                  <h1
                    className={`${
                      isSec
                        ? contained
                          ? 'font-bold text-4xl sm:text-5xl'
                          : 'font-bold text-5xl sm:text-6xl'
                        : contained
                          ? 'font-script text-5xl sm:text-6xl'
                          : 'font-script text-6xl sm:text-8xl'
                    } leading-none break-words drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]`}
                    style={{ color: theme.palette.ink }}
                  >
                    {brideDisplay}
                  </h1>
                  {val('bride_of') && (
                    <p className="mt-1.5 text-xs sm:text-sm italic opacity-90">{val('bride_of')}</p>
                  )}
                  {val('bride_tag') && (
                    <p className="text-[11px] sm:text-xs italic opacity-80">{val('bride_tag')}</p>
                  )}

                  <p
                    className={`font-script ${contained ? 'text-3xl my-1.5' : 'text-4xl my-2'}`}
                    style={{ color: theme.palette.head }}
                  >
                    {isHindu ? (isHindi ? 'संग' : '&') : '&'}
                  </p>

                  <h1
                    className={`${
                      isSec
                        ? contained
                          ? 'font-bold text-4xl sm:text-5xl'
                          : 'font-bold text-5xl sm:text-6xl'
                        : contained
                          ? 'font-script text-5xl sm:text-6xl'
                          : 'font-script text-6xl sm:text-8xl'
                    } leading-none break-words drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]`}
                    style={{ color: theme.palette.ink }}
                  >
                    {groomDisplay}
                  </h1>
                  {val('groom_of') && (
                    <p className="mt-1.5 text-xs sm:text-sm italic opacity-90">{val('groom_of')}</p>
                  )}
                  {val('groom_tag') && (
                    <p className="text-[11px] sm:text-xs italic opacity-80">{val('groom_tag')}</p>
                  )}
                </>
              ) : (
                <>
                  <h1
                    className={`${
                      contained ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-7xl'
                    } font-display font-bold leading-tight break-words drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]`}
                    style={{ color: theme.palette.ink }}
                  >
                    {brideDisplay}
                  </h1>
                  <p
                    className="mt-2 font-playfair text-lg sm:text-2xl font-medium tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
                    style={{ color: theme.palette.head }}
                  >
                    {groomDisplay}
                  </p>
                  {val('bride_of') && (
                    <p className="mt-2 text-xs sm:text-sm italic opacity-90">{val('bride_of')}</p>
                  )}
                  {val('groom_of') && (
                    <p className="text-xs sm:text-sm italic opacity-85">{val('groom_of')}</p>
                  )}
                </>
              )}

              <p
                className="mt-5 text-[11px] sm:text-xs font-playfair font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] leading-relaxed"
                style={{ color: theme.palette.head }}
              >
                {formattedDay} · {formattedDate}
                {formattedTime ? ` · ${formattedTime}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('sec-invitation')}
              className="mt-12 flex flex-col items-center gap-1 text-[11px] font-playfair font-bold uppercase tracking-[0.22em] animate-soft-float cursor-pointer"
              style={{ color: theme.palette.head }}
            >
              <span>
                {isHindi ? 'नीचे देखें' : isUrdu ? 'نیچے دیکھیں' : 'Scroll'}
              </span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </section>

          {/* 2. SACRED BLESSING + SCRATCH HEART + COUNTDOWN */}
          <section
            id="sec-invitation"
            data-tint="1"
            className="relative w-full min-w-0 min-h-[92vh] flex flex-col items-center justify-center text-center px-4 sm:px-6 py-20 border-t"
            style={{ borderColor: `${theme.palette.accent}35` }}
          >
            <div className="w-full min-w-0 max-w-lg mx-auto">
              {/* GREETING HEADER (Inclusive / Arabic Dua / Sanskrit Blessing) */}
              <div className="mb-4">
                {isUniversalGreeting ? (
                  <>
                    <p
                      className="font-display font-bold text-2xl sm:text-3xl leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                      style={{ color: theme.palette.head }}
                    >
                      {isHindi
                        ? 'सप्रेम हार्दिक आमंत्रण'
                        : isUrdu
                          ? 'پُرخلوص خوش آمدید'
                          : UNIVERSAL_GREETING_TITLE}
                    </p>
                    <p
                      className="mt-1.5 font-display italic text-sm sm:text-base tracking-wide opacity-90"
                      style={{ color: theme.palette.ink }}
                    >
                      {isHindi
                        ? 'आइए, मिलकर इस सुंदर अवसर का जश्न मनाएँ'
                        : isUrdu
                          ? 'آئیے مل کر اس خوبصورت موقع کا جشن منائیں'
                          : UNIVERSAL_GREETING_SUBTITLE}
                    </p>
                  </>
                ) : isSanskritGreeting ? (
                  <>
                    <p
                      className="font-bold text-2xl sm:text-3xl leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                      style={{ color: theme.palette.head }}
                    >
                      {HINDU_MANTRA_SANSKRIT}
                    </p>
                    <p
                      dir="ltr"
                      lang="en"
                      className="mt-1.5 font-display italic text-sm sm:text-base tracking-wide opacity-90"
                      style={{ color: theme.palette.ink }}
                    >
                      {HINDU_MANTRA_ENGLISH}
                    </p>
                  </>
                ) : (
                  <>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic font-bold text-2xl sm:text-3xl leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                      style={{ color: theme.palette.head }}
                    >
                      {BISMILLAH_ARABIC}
                    </p>
                    <p
                      dir="ltr"
                      lang="en"
                      className="mt-1.5 font-display italic text-sm sm:text-base tracking-wide opacity-90"
                      style={{ color: theme.palette.ink }}
                    >
                      {BISMILLAH_ENGLISH}
                    </p>
                  </>
                )}
              </div>

              <div className="flex items-center justify-center gap-3 my-4">
                <span
                  className="h-px w-16"
                  style={{ backgroundColor: theme.palette.accent }}
                />
                <span style={{ color: theme.palette.accent }}>
                  {isUniversalGreeting ? '✦' : isSanskritGreeting ? 'ॐ' : '♥'}
                </span>
                <span
                  className="h-px w-16"
                  style={{ backgroundColor: theme.palette.accent }}
                />
              </div>

              <p className="italic text-base sm:text-lg leading-relaxed max-w-md mx-auto mb-6">
                {val('message')}
              </p>

              {invite.photo && (
                <figure className="mx-auto w-[min(270px,100%)] p-2.5 bg-white rounded-md shadow-xl mb-6">
                  <img
                    src={invite.photo}
                    alt={`${invite.bride} and ${invite.groom}`}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover rounded-sm"
                  />
                </figure>
              )}

              <h2
                className={`${
                  isSec
                    ? 'font-bold text-2xl'
                    : 'font-script text-4xl sm:text-5xl'
                } mb-3`}
                style={{ color: theme.palette.head }}
              >
                {scratchRevealed
                  ? isHindi
                    ? 'हमारे नए जीवन की शुरुआत'
                    : isUrdu
                      ? 'ہماری نئی زندگی شروع ہوتی ہے'
                      : 'Our forever begins'
                  : isHindi
                    ? 'खुरचकर शुभ तिथि देखें'
                    : isUrdu
                      ? 'کھرچ کر تاریخ دیکھیں'
                      : 'Scratch to Reveal'}
              </h2>

              <ScratchHeart
                theme={theme}
                tradition={tradition}
                formattedDate={formattedDate}
                formattedDay={formattedDay}
                formattedTime={formattedTime}
                activeLang={lang}
                shape={blueprint.scratchShape}
                onRevealed={() => setScratchRevealed(true)}
              />

              <div
                className={`mt-5 transition-all duration-700 ${
                  scratchRevealed
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-40 translate-y-1'
                }`}
              >
                <div className="flex flex-wrap justify-center gap-2.5 sm:gap-4">
                  {[
                    {
                      v: countdown.d,
                      label: isHindi ? 'दिन' : isUrdu ? 'دن' : 'Days',
                    },
                    {
                      v: countdown.h,
                      label: isHindi ? 'घंटे' : isUrdu ? 'گھنٹے' : 'Hours',
                    },
                    {
                      v: countdown.m,
                      label: isHindi ? 'मिनट' : isUrdu ? 'منٹ' : 'Minutes',
                    },
                    {
                      v: countdown.s,
                      label: isHindi ? 'सेकंड' : isUrdu ? 'سیکنڈ' : 'Seconds',
                    },
                  ].map((box) => {
                    const isLightTile = countdownStyle === 'stamp';
                    const isFilmTile = countdownStyle === 'film';
                    const tileStyle: React.CSSProperties =
                      countdownStyle === 'arch'
                        ? {
                            background: `linear-gradient(180deg, ${theme.palette.wall}f2 0%, rgba(0,0,0,0.58) 100%)`,
                            borderColor: `${theme.palette.head}95`,
                          }
                        : countdownStyle === 'chamfer'
                          ? {
                              background: `linear-gradient(145deg, ${theme.palette.btn}f0 0%, ${theme.palette.wall}f5 100%)`,
                              borderColor: `${theme.palette.head}95`,
                              clipPath:
                                'polygon(16% 0, 84% 0, 100% 16%, 100% 84%, 84% 100%, 16% 100%, 0 84%, 0 16%)',
                            }
                          : isLightTile
                            ? {
                                backgroundColor: '#fbf5e6',
                                borderColor: theme.palette.btn,
                                color: '#221b11',
                              }
                            : isFilmTile
                              ? {
                                  backgroundColor: '#161515',
                                  borderColor: 'rgba(251,226,162,0.55)',
                                }
                              : {
                                  background: `linear-gradient(180deg, ${theme.palette.wall}f2 0%, rgba(0,0,0,0.58) 100%)`,
                                  borderColor: `${theme.palette.head}90`,
                                };
                    const tileClass =
                      countdownStyle === 'arch'
                        ? 'relative w-[68px] h-[78px] sm:w-[82px] sm:h-[92px] rounded-t-[40px] rounded-b-lg border-2 flex flex-col items-center justify-center pt-2 shadow-[0_12px_26px_rgba(0,0,0,0.38)]'
                        : countdownStyle === 'ticket'
                          ? 'relative w-[72px] h-[68px] sm:w-[86px] sm:h-[78px] rounded-lg border-2 flex flex-col items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.38)] overflow-hidden'
                          : countdownStyle === 'stamp'
                            ? 'relative w-[70px] h-[70px] sm:w-[84px] sm:h-[84px] rounded-md border-2 border-dashed flex flex-col items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.32)]'
                            : countdownStyle === 'film'
                              ? 'relative w-[70px] h-[74px] sm:w-[84px] sm:h-[84px] rounded-md border-2 flex flex-col items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.45)] overflow-hidden'
                              : countdownStyle === 'chamfer'
                                ? 'relative w-[70px] h-[70px] sm:w-[84px] sm:h-[84px] border-2 flex flex-col items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.38)]'
                                : 'relative w-[68px] h-[72px] sm:w-[82px] sm:h-[84px] rounded-xl border-2 flex flex-col items-center justify-center shadow-[0_12px_26px_rgba(0,0,0,0.38)] overflow-hidden';

                    return (
                      <div key={box.label} className={tileClass} style={tileStyle}>
                        {countdownStyle === 'flip' && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-x-0 top-1/2 h-px pointer-events-none"
                            style={{ backgroundColor: `${theme.palette.head}45` }}
                          />
                        )}
                        {isFilmTile && (
                          <>
                            <div aria-hidden="true" className="absolute top-1 inset-x-1.5 flex justify-between">
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                            </div>
                            <div aria-hidden="true" className="absolute bottom-1 inset-x-1.5 flex justify-between">
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                              <span className="w-2 h-1 rounded-[1px] bg-amber-100/70" />
                            </div>
                          </>
                        )}
                        {countdownStyle === 'ticket' && (
                          <>
                            <span
                              aria-hidden="true"
                              className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                              style={{ backgroundColor: theme.palette.page }}
                            />
                            <span
                              aria-hidden="true"
                              className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                              style={{ backgroundColor: theme.palette.page }}
                            />
                          </>
                        )}
                        <strong
                          className={`relative z-10 font-playfair font-bold text-lg sm:text-2xl tabular-nums leading-none ${
                            isFilmTile ? 'font-mono text-amber-200' : ''
                          }`}
                          style={{ color: isLightTile ? theme.palette.btn : isFilmTile ? undefined : theme.palette.head }}
                        >
                          {box.v.toLocaleString(countLoc, {
                            minimumIntegerDigits: 2,
                          })}
                        </strong>
                        <small
                          className={`relative z-10 mt-1 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider leading-none ${
                            isLightTile ? 'text-[#4e3f28]' : isFilmTile ? 'font-mono text-amber-100/80' : 'font-playfair opacity-90'
                          }`}
                        >
                          {box.label}
                        </small>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDate}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-playfair font-bold uppercase tracking-[0.12em] text-white shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{ backgroundColor: theme.palette.btn }}
                >
                  <Calendar className="w-4 h-4" />
                  <span>
                    {isHindi
                      ? 'तिथि सहेजें (.ics)'
                      : isUrdu
                        ? 'تاریخ محفوظ کریں'
                        : 'Save Date (.ics)'}
                  </span>
                </button>
                <a
                  href={buildGoogleCalendarUrl({
                    title: isWeddingCategory
                      ? `${invite.bride} & ${invite.groom} — Wedding`
                      : `${invite.bride} — ${invite.groom}`,
                    dateStr: invite.date,
                    timeStr: invite.time,
                    venue: invite.venue,
                    address: invite.address,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md text-[11px] font-playfair font-bold uppercase tracking-wider border backdrop-blur-md transition-transform hover:-translate-y-0.5"
                  style={{
                    borderColor: `${theme.palette.head}75`,
                    color: theme.palette.head,
                    backgroundColor: 'rgba(10,12,20,0.38)',
                  }}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Google Cal</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const mono = isWeddingCategory
                      ? `${(invite.bride || 'A')[0]}${(invite.groom || 'B')[0]}`.toUpperCase()
                      : (invite.bride || 'S').slice(0, 2).toUpperCase();
                    exportStoryTeaserPng({
                      monogram: mono,
                      headline: isWeddingCategory
                        ? `${invite.bride} & ${invite.groom}`
                        : invite.bride,
                      subtitle: isWeddingCategory ? categoryMeta.label : invite.groom,
                      dateLabel: `${invite.date}${invite.time ? ` · ${invite.time}` : ''}`,
                      venue: invite.venue || invite.address || 'Main Venue',
                      guestName: guestName || invite.personalizedGuestDefault || '',
                      accentHex: theme.palette.head,
                      bgBase: theme.palette.wall,
                      tagLabel: categoryMeta.label,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md text-[11px] font-playfair font-bold uppercase tracking-wider border backdrop-blur-md transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    borderColor: `${theme.palette.head}75`,
                    color: theme.palette.head,
                    backgroundColor: 'rgba(10,12,20,0.38)',
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Story PNG</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToSection(hasEvents ? 'sec-programme' : 'sec-venue')
              }
              className="mt-10 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                borderColor: `${theme.palette.head}88`,
                color: theme.palette.head,
                backgroundColor: 'rgba(0,0,0,0.22)',
              }}
              aria-label="Next section"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </section>

          {/* 3. ORNATE 4-STYLE PROGRAMME SECTION */}
          {hasEvents && (
            <section
              id="sec-programme"
              data-tint="2"
              className="relative w-full min-w-0 min-h-[82vh] flex flex-col items-center justify-center text-center px-4 sm:px-5 py-20 border-t"
              style={{ borderColor: `${theme.palette.accent}35` }}
            >
              <ProgrammeSection
                theme={theme}
                tradition={tradition}
                programmeStyle={programmeStyle}
                designVariant={programmeVariant}
                events={invite.events || []}
                activeLang={lang}
                compact={contained}
                formatDateFn={(d, opts) => formatDateLocale(d, lang, opts)}
                formatTimeFn={(t) => formatTimeLocale(t, lang)}
              />

              <button
                type="button"
                onClick={() => scrollToSection('sec-venue')}
                className="mt-12 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer"
                style={{
                  borderColor: `${theme.palette.head}88`,
                  color: theme.palette.head,
                  backgroundColor: 'rgba(0,0,0,0.22)',
                }}
                aria-label="Next section"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </section>
          )}

          {/* 4. VENUE */}
          <section
            id="sec-venue"
            data-tint="3"
            className="relative w-full min-w-0 min-h-[88vh] flex flex-col items-center justify-center text-center px-4 sm:px-6 py-20 border-t"
            style={{ borderColor: `${theme.palette.accent}35` }}
          >
            <div
              className={`w-full min-w-0 mx-auto ${
                contained ? 'max-w-md' : 'max-w-2xl'
              }`}
            >
              <h2
                className={`${
                  isSec ? 'font-bold text-3xl' : 'font-script text-5xl'
                } mb-3`}
                style={{ color: theme.palette.head }}
              >
                {isHindi
                  ? 'विवाह स्थल'
                  : isUrdu
                    ? 'مقام'
                    : isWeddingCategory && isSanskritGreeting
                      ? 'Mandir / Venue'
                      : 'Venue'}
              </h2>
              <p
                className="font-playfair font-bold text-lg"
                style={{ color: theme.palette.head }}
              >
                {val('venue')}
              </p>
              <p className="text-sm mt-1 opacity-90">{val('address')}</p>

              {/* Distinct Per-Theme Map Frame — Arch / Polaroid / Brackets / Stamp */}
              <div className="mt-6 flex flex-col items-center">
                <div
                  className={`relative shadow-[0_18px_42px_rgba(0,0,0,0.46)] ${
                    mapFrame === 'arch'
                      ? 'p-2 border-2 rounded-t-[150px] rounded-b-2xl'
                      : mapFrame === 'polaroid'
                        ? 'p-2.5 pb-7 bg-white rounded-md -rotate-1 border border-[#e3d9c5]'
                        : mapFrame === 'stamp'
                          ? 'p-2.5 bg-[#fcf7eb] rounded-lg border-2 border-dashed'
                          : 'p-2 border-2 rounded-2xl'
                  }`}
                  style={{
                    borderColor:
                      mapFrame === 'polaroid'
                        ? '#e3d9c5'
                        : mapFrame === 'stamp'
                          ? theme.palette.btn
                          : `${theme.palette.head}92`,
                    background:
                      mapFrame === 'polaroid' || mapFrame === 'stamp'
                        ? undefined
                        : `linear-gradient(180deg, ${theme.palette.wall}c8 0%, rgba(0,0,0,0.52) 100%)`,
                  }}
                >
                  {mapFrame === 'brackets' && (
                    <>
                      <span aria-hidden="true" className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 rounded-tl-md pointer-events-none" style={{ borderColor: theme.palette.head }} />
                      <span aria-hidden="true" className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 rounded-tr-md pointer-events-none" style={{ borderColor: theme.palette.head }} />
                      <span aria-hidden="true" className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 rounded-bl-md pointer-events-none" style={{ borderColor: theme.palette.head }} />
                      <span aria-hidden="true" className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 rounded-br-md pointer-events-none" style={{ borderColor: theme.palette.head }} />
                    </>
                  )}
                  <div
                    className={`overflow-hidden bg-black/25 ${
                      mapFrame === 'arch' ? 'rounded-t-[140px] rounded-b-xl' : 'rounded-lg'
                    } ${
                      contained
                        ? 'w-[248px] h-[222px]'
                        : 'w-[280px] h-[232px] sm:w-[340px] sm:h-[264px]'
                    }`}
                  >
                    <iframe
                      src={mapEmbed}
                      title="Event venue map"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>

                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-playfair font-bold uppercase tracking-[0.14em] text-white shadow-lg border transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: theme.palette.btn,
                    borderColor: `${theme.palette.head}66`,
                  }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    {isHindi
                      ? 'मानचित्र में खोलें'
                      : isUrdu
                        ? 'نقشے میں کھولیں'
                        : 'Open in Maps'}
                  </span>
                  <ExternalLink className="w-3 h-3 opacity-85" />
                </a>
              </div>

            </div>

            <button
              type="button"
              onClick={() =>
                scrollToSection(
                  detailSlideItems.length > 0 ? 'sec-details' : 'sec-rsvp',
                )
              }
              className="mt-10 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                borderColor: `${theme.palette.head}88`,
                color: theme.palette.head,
                backgroundColor: 'rgba(0,0,0,0.22)',
              }}
              aria-label="Next section"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </section>

          {/* 5. GOOD TO KNOW (2-SECOND AUTO-SLIDE CARDS) */}
          {detailSlideItems.length > 0 && (
            <section
              id="sec-details"
              data-tint="1"
              className="relative min-h-[75vh] flex flex-col items-center justify-center text-center px-6 py-20 border-t"
              style={{ borderColor: `${theme.palette.accent}35` }}
            >
              <div
                className={`mx-auto w-full space-y-6 ${
                  contained ? 'max-w-md' : 'max-w-4xl'
                }`}
              >
                <h2
                  className={`${
                    isSec ? 'font-bold text-3xl' : 'font-script text-5xl'
                  } mb-4`}
                  style={{ color: theme.palette.head }}
                >
                  {isHindi
                    ? 'आतिथ्य एवं सूचना'
                    : isUrdu
                      ? 'کام کی باتیں'
                      : 'Good to Know'}
                </h2>
                <AutoSlideCards
                  items={detailSlideItems}
                  theme={theme}
                  isRtl={isUrdu}
                  isSecLang={isSec}
                  activeLang={lang}
                  variant={detailVariant}
                  compact={contained}
                />
              </div>

              <button
                type="button"
                onClick={() => scrollToSection('sec-rsvp')}
                className="mt-12 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer"
                style={{
                  borderColor: `${theme.palette.head}88`,
                  color: theme.palette.head,
                  backgroundColor: 'rgba(0,0,0,0.22)',
                }}
                aria-label="Next section"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </section>
          )}

          {/* 6. RSVP & CLOSING */}
          <section
            id="sec-rsvp"
            data-tint="4"
            className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 py-20 border-t"
            style={{ borderColor: `${theme.palette.accent}35` }}
          >
            <div className="max-w-sm mx-auto w-full">
              <h2
                className={`${
                  isSec ? 'font-bold text-3xl' : 'font-script text-5xl'
                } mb-5`}
                style={{ color: theme.palette.head }}
              >
                {isHindi
                  ? 'कृपया सूचित करें (RSVP)'
                  : isUrdu
                    ? 'جواب دیں'
                    : 'RSVP'}
              </h2>

              <form
                onSubmit={handleRsvpSubmit}
                className="space-y-3.5 text-left"
                dir={isUrdu ? 'rtl' : 'ltr'}
              >
                <label className="block">
                  <span
                    className="text-xs font-playfair font-bold block mb-1"
                    style={{ color: theme.palette.head }}
                  >
                    {isHindi
                      ? 'आपका शुभ नाम *'
                      : isUrdu
                        ? 'آپ کا نام *'
                        : 'Your Name *'}
                  </span>
                  <input
                    required
                    maxLength={80}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder={
                      isHindi
                        ? 'अपना पूरा नाम लिखें'
                        : isUrdu
                          ? 'اپنا پورا نام'
                          : 'Your full name'
                    }
                    className="w-full px-3 py-2.5 rounded border border-[#cdbd9c] bg-[#f4ecdc] text-[#2a2418] text-sm focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span
                    className="text-xs font-playfair font-bold block mb-1"
                    style={{ color: theme.palette.head }}
                  >
                    {isHindi
                      ? 'क्या आप पधारेंगे? *'
                      : isUrdu
                        ? 'کیا آپ شریک ہوں گے؟ *'
                        : 'Will you be attending? *'}
                  </span>
                  <select
                    value={rsvpAttend}
                    onChange={(e) => setRsvpAttend(e.target.value)}
                    className="w-full px-3 py-2.5 rounded border border-[#cdbd9c] bg-[#f4ecdc] text-[#2a2418] text-sm focus:outline-none"
                  >
                    <option value="Joyfully attending">
                      {isHindi
                        ? 'सपरिवार अवश्य पधारेंगे'
                        : isUrdu
                          ? 'ضرور شریک ہوں گا/گی'
                          : 'Joyfully attending'}
                    </option>
                    <option value="Regretfully not attending">
                      {isHindi
                        ? 'क्षमा, उपस्थित नहीं हो सकेंगे'
                        : isUrdu
                          ? 'افسوس، شریک نہیں ہو سکوں گا/گی'
                          : 'Regretfully not attending'}
                    </option>
                  </select>
                </label>

                <label className="block">
                  <span
                    className="text-xs font-playfair font-bold block mb-1"
                    style={{ color: theme.palette.head }}
                  >
                    {isHindi
                      ? 'अतिथियों की संख्या'
                      : isUrdu
                        ? 'مہمانوں کی تعداد'
                        : 'Number of guests'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={rsvpGuests}
                    onChange={(e) =>
                      setRsvpGuests(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full px-3 py-2.5 rounded border border-[#cdbd9c] bg-[#f4ecdc] text-[#2a2418] text-sm focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span
                    className="text-xs font-playfair font-bold block mb-1"
                    style={{ color: theme.palette.head }}
                  >
                    {isHindi
                      ? 'भोजन प्राथमिकता'
                      : isUrdu
                        ? 'کھانے کی ترجیح'
                        : 'Food preference'}
                  </span>
                  <select
                    value={rsvpDiet}
                    onChange={(e) =>
                      setRsvpDiet(e.target.value as 'veg' | 'non-veg' | 'jain' | 'any')
                    }
                    className="w-full px-3 py-2.5 rounded border border-[#cdbd9c] bg-[#f4ecdc] text-[#2a2418] text-sm focus:outline-none"
                  >
                    <option value="any">{isHindi ? 'कोई भी' : 'No Preference'}</option>
                    <option value="veg">{isHindi ? 'शाकाहारी (Veg)' : 'Vegetarian (Veg)'}</option>
                    <option value="non-veg">{isHindi ? 'मांसाहारी (Non-Veg)' : 'Non-Vegetarian'}</option>
                    <option value="jain">{isHindi ? 'जैन (Jain)' : 'Jain'}</option>
                  </select>
                </label>

                <label className="block">
                  <span
                    className="text-xs font-playfair font-bold block mb-1"
                    style={{ color: theme.palette.head }}
                  >
                    {isHindi
                      ? 'आपका शुभकामना संदेश'
                      : isUrdu
                        ? 'آپ کا پیغام'
                        : 'Your Message'}
                  </span>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder={
                      isHindi
                        ? 'अपना आशीर्वाद लिखें...'
                        : isUrdu
                          ? 'اپنی دعائیں لکھیں'
                          : 'Write your wishes...'
                    }
                    className="w-full px-3 py-2.5 rounded border border-[#cdbd9c] bg-[#f4ecdc] text-[#2a2418] text-sm focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full py-3 rounded-md text-xs font-playfair font-bold uppercase tracking-[0.14em] text-white shadow-lg cursor-pointer transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: theme.palette.btn }}
                >
                  {isHindi
                    ? 'संदेश भेजें'
                    : isUrdu
                      ? 'پیغام بھیجیں'
                      : 'Send Message'}
                </button>

                {rsvpStatus && (
                  <p
                    className="text-xs italic text-center pt-1"
                    aria-live="polite"
                  >
                    {rsvpStatus}
                  </p>
                )}
              </form>

              <div
                className="mt-10 pt-6 border-t"
                style={{ borderColor: `${theme.palette.accent}44` }}
              >
                <p
                  className={`${
                    isSec ? 'font-bold text-xl' : 'font-script text-3xl'
                  }`}
                  style={{ color: theme.palette.head }}
                >
                  {isHindi
                    ? '🙏 नमस्ते · आपकी पावन उपस्थिति की प्रतीक्षा में'
                    : isUrdu
                      ? 'ہم آپ کے ساتھ خوشی منانے کے منتظر ہیں'
                      : isUniversalGreeting
                        ? "We can't wait to celebrate with you!"
                        : isSanskritGreeting
                          ? "🙏 Namaste · We can't wait to celebrate with you!"
                          : "We can't wait to celebrate with you!"}
                </p>
                <p
                  className="mt-2 font-script text-4xl"
                  style={{ color: theme.palette.head }}
                >
                  {isWeddingCategory
                    ? `${brideDisplay} & ${groomDisplay}`
                    : brideDisplay}
                </p>
                <p className="mt-1 text-xs italic opacity-85">{val('host')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('sec-hero')}
              className="mt-10 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                borderColor: `${theme.palette.head}88`,
                color: theme.palette.head,
                backgroundColor: 'rgba(0,0,0,0.22)',
              }}
              aria-label="Back to top"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </section>

          {/* Footer with Permanent Creator Signature: Royal Invite Studio & SK */}
          <footer className="text-center pb-24 pt-8 px-6 text-xs space-y-1 opacity-90">
            <p>
              {isHindi
                ? 'स्नेह से निर्मित'
                : isUrdu
                  ? 'محبت سے بنایا گیا'
                  : 'Made with love'}
            </p>
            <p
              className="font-playfair font-semibold tracking-wider text-sm"
              style={{ color: theme.palette.head }}
            >
              {createdBy === CREATOR_SIGNATURE || /Sk_m/i.test(createdBy)
                ? CREATOR_SIGNATURE
                : createdBy}
            </p>
            <p
              className="font-script text-3xl leading-none pt-0.5"
              style={{ color: theme.palette.head }}
            >
              {CREATOR_AUTHOR}
            </p>
          </footer>
        </main>
      </div>

      {/* Bottom Floating Controls (Pinned to outer viewport) */}
      <div
        className={`${posMode} inset-x-3 bottom-3 z-40 flex items-center justify-between gap-2 pointer-events-none`}
      >
        {availableLangs.length > 1 ? (
          <div className="pointer-events-auto inline-flex items-center p-0.5 rounded-full bg-[#f6f0e4]/95 shadow-lg">
            {availableLangs.map((code) => {
              const active = lang === code;
              const label =
                code === 'hi' ? 'हिन्दी' : code === 'ur' ? 'اردو' : 'EN';
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: active ? theme.palette.btn : 'transparent',
                    color: active ? '#ffffff' : '#2a2418',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#f6f0e4]/95 text-[#2a2418] text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>
              {copiedMsg ||
                (isHindi
                  ? 'साझा करें'
                  : isUrdu
                    ? 'شیئر کریں'
                    : 'Share')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
