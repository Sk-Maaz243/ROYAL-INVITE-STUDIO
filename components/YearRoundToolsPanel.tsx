import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  Heart,
  ImagePlus,
  Link2,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { exportStoryTeaserPng, buildPersonalizedGuestUrl } from '../lib/inviteExtras';

export interface RsvpRecord {
  id: string;
  name: string;
  attending: 'yes' | 'no';
  guests: number;
  diet: 'veg' | 'non-veg' | 'jain' | 'any';
  wish: string;
  addedAt: string;
}

export interface DuaWishEntry {
  id: string;
  name: string;
  wish: string;
  addedAt: string;
}

export interface AlbumPhoto {
  id: string;
  url: string;
  caption: string;
  uploadedBy: string;
  addedAt: string;
}

const FESTIVAL_PRESETS = [
  { id: 'eid', label: 'Eid Mubarak', price: '₹49', bg: '#042f2e', accent: '#6ee7b7', defaultMsg: 'Eid Mubarak! May peace, joy, and barakah brighten your home.' },
  { id: 'ramadan', label: 'Ramadan Mubarak', price: '₹49', bg: '#0f172a', accent: '#fbbf24', defaultMsg: 'Ramadan Mubarak to you and your loved ones. Remember us in your duas.' },
  { id: 'diwali', label: 'Happy Diwali', price: '₹49', bg: '#3b0764', accent: '#fcd34d', defaultMsg: 'May the glow of diyas bring prosperity, health, and happiness to your home!' },
  { id: 'newyear', label: 'Happy New Year', price: '₹49', bg: '#05143a', accent: '#7dd3fc', defaultMsg: 'Wishing you a sparkling, successful, and joyful New Year ahead!' },
  { id: 'rakhi', label: 'Raksha Bandhan', price: '₹79', bg: '#4c0519', accent: '#fda4af', defaultMsg: 'Sending heartfelt love, blessings, and lifelong wishes on Raksha Bandhan.' },
  { id: 'mothers', label: "Mother's Day", price: '₹99', bg: '#311038', accent: '#f9a8d4', defaultMsg: 'Thank you for your endless love, prayers, and warmth every single day.' },
];

export function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota full or restricted
  }
}

/**
 * Year-Round Engagement Hub (shown inside Demos page):
 * 1. Instant Festival Wishes & Greeting Cards (₹49–₹99)
 * 2. Personalized Guest Link Generator (?guest=...)
 * 3. Live Memory Album (post-event photo gallery)
 * 4. Smart RSVP Dashboard + Dua/Blessings Wall preview
 * (Explicitly NO voice welcome message and NO digital shagun/gift QR.)
 */
export const YearRoundToolsPanel: React.FC = () => {
  const [tab, setTab] = useState<'festival' | 'guest-link' | 'album' | 'rsvp'>('festival');

  // Festival Wishes Card builder
  const [festId, setFestId] = useState('eid');
  const [senderName, setSenderName] = useState('Khan Family');
  const [festMsg, setFestMsg] = useState(FESTIVAL_PRESETS[0].defaultMsg);
  const [festNote, setFestNote] = useState('');
  const activeFest = FESTIVAL_PRESETS.find((f) => f.id === festId) || FESTIVAL_PRESETS[0];

  // Personalized Guest Link Generator
  const [guestNameInput, setGuestNameInput] = useState('Sharma Family');
  const [baseLink, setBaseLink] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://royalinvitestudio.app',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // Live Memory Album (stored locally)
  const [album, setAlbum] = useState<AlbumPhoto[]>(() =>
    readStoredJson<AlbumPhoto[]>('sk_studio_memory_album_v1', []),
  );
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoBy, setPhotoBy] = useState('');

  // Smart RSVP Dashboard + Dua Wall overview (aggregated local RSVPs)
  const [rsvps, setRsvps] = useState<RsvpRecord[]>(() =>
    readStoredJson<RsvpRecord[]>('sk_rsvp_demo_default', []),
  );
  const [duas, setDuas] = useState<DuaWishEntry[]>(() =>
    readStoredJson<DuaWishEntry[]>('sk_duas_demo_default', [
      { id: 'd1', name: 'Farhan & Family', wish: 'Bahut bahut mubarak! May your new journey be blessed always.', addedAt: new Date().toISOString() },
      { id: 'd2', name: 'Priya Sharma', wish: 'Wishing you endless happiness, love, and laughter together!', addedAt: new Date().toISOString() },
    ]),
  );
  const [newDuaName, setNewDuaName] = useState('');
  const [newDuaText, setNewDuaText] = useState('');

  useEffect(() => {
    writeStoredJson('sk_studio_memory_album_v1', album);
  }, [album]);

  useEffect(() => {
    writeStoredJson('sk_duas_demo_default', duas);
  }, [duas]);

  const handleSelectFest = (id: string) => {
    setFestId(id);
    const f = FESTIVAL_PRESETS.find((x) => x.id === id);
    if (f) setFestMsg(f.defaultMsg);
  };

  const personalizedUrl = buildPersonalizedGuestUrl(baseLink, guestNameInput);

  const handleCopyGuestUrl = async () => {
    try {
      await navigator.clipboard.writeText(personalizedUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleAlbumUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      setAlbum((prev) => [
        {
          id: `mem-${Date.now()}`,
          url,
          caption: photoCaption.trim() || 'Sweet Celebration Memory',
          uploadedBy: photoBy.trim() || 'Guest',
          addedAt: new Date().toISOString(),
        },
        ...prev.slice(0, 11),
      ]);
      setPhotoCaption('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddDua = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDuaText.trim()) return;
    setDuas((prev) => [
      {
        id: `dua-${Date.now()}`,
        name: newDuaName.trim() || 'Well-Wisher',
        wish: newDuaText.trim(),
        addedAt: new Date().toISOString(),
      },
      ...prev.slice(0, 29),
    ]);
    setNewDuaName('');
    setNewDuaText('');
  };

  const totalAttending = rsvps
    .filter((r) => r.attending === 'yes')
    .reduce((acc, r) => acc + (r.guests || 1), 0);
  const vegCount = rsvps.filter((r) => r.attending === 'yes' && r.diet === 'veg').length;
  const nonVegCount = rsvps.filter((r) => r.attending === 'yes' && r.diet === 'non-veg').length;

  return (
    <section className="rounded-3xl border border-[#7dd3fc]/35 glass-holo-card p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7dd3fc]">
            12-Month Studio Extras · Year-Round Tools
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
            Festival Cards, Guest Links, Memory Album &amp; RSVP Wall
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'festival', label: 'Festival Wishes', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { key: 'guest-link', label: 'Guest Link', icon: <Link2 className="w-3.5 h-3.5" /> },
            { key: 'album', label: 'Memory Album', icon: <Camera className="w-3.5 h-3.5" /> },
            { key: 'rsvp', label: 'RSVP & Dua Wall', icon: <Users className="w-3.5 h-3.5" /> },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition border ${
                tab === item.key
                  ? 'glass-holo-active border-[#bae6fd]'
                  : 'bg-[#041438]/75 border-[#7dd3fc]/25 text-[#c7e2ff] hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: INSTANT FESTIVAL WISHES (₹49–₹99) */}
      {tab === 'festival' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {FESTIVAL_PRESETS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSelectFest(f.id)}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer transition ${
                    festId === f.id
                      ? 'bg-[#0b3a8c] border-[#7dd3fc] text-white'
                      : 'bg-[#041438]/75 border-white/15 text-[#c7e2ff]'
                  }`}
                >
                  {f.label} <span className="opacity-75">({f.price})</span>
                </button>
              ))}
            </div>

            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Your Name / Family / Business Name"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#03102e]/85 border border-[#7dd3fc]/35 text-white placeholder:text-[#93d7ff]/50"
            />
            <textarea
              rows={2}
              value={festMsg}
              onChange={(e) => setFestMsg(e.target.value)}
              placeholder="Your greeting message..."
              className="w-full rounded-xl px-3.5 py-2 text-xs bg-[#03102e]/85 border border-[#7dd3fc]/35 text-white placeholder:text-[#93d7ff]/50"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  exportStoryTeaserPng({
                    monogram: senderName.trim().slice(0, 2).toUpperCase() || 'SK',
                    headline: activeFest.label,
                    subtitle: festMsg.slice(0, 44),
                    dateLabel: `From ${senderName || 'Your Family'}`,
                    venue: 'Royal Invite Studio SK · Instant Greeting',
                    accentHex: activeFest.accent,
                    bgBase: activeFest.bg,
                    tagLabel: 'Instant Festival Wish',
                  });
                  setFestNote('Story Card PNG downloaded!');
                  window.setTimeout(() => setFestNote(''), 2400);
                }}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0284c7] to-[#2563eb] border border-[#bae6fd]/60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Story Card PNG</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`*${activeFest.label}*\n${festMsg}\n\n— *${senderName}*`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full glass-holo-btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
            {festNote && <p className="text-[11px] font-semibold text-[#7dd3fc]">{festNote}</p>}
          </div>

          {/* Live Greeting Preview Card */}
          <div
            className="rounded-3xl border-2 p-6 text-center space-y-3 shadow-2xl"
            style={{
              background: `radial-gradient(circle at 50% 25%, ${activeFest.accent}28 0%, ${activeFest.bg} 72%)`,
              borderColor: `${activeFest.accent}88`,
            }}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.28em]" style={{ color: activeFest.accent }}>
              Instant Festival Card · {activeFest.price} Add-on
            </p>
            <h3 className="font-script text-4xl sm:text-5xl text-white leading-tight">
              {activeFest.label}
            </h3>
            <p className="text-xs sm:text-sm text-white/90 max-w-sm mx-auto leading-relaxed">
              {festMsg}
            </p>
            <p className="pt-2 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: activeFest.accent }}>
              — {senderName || 'Your Name'}
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONALIZED GUEST NAME LINK GENERATOR */}
      {tab === 'guest-link' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-3">
            <p className="text-xs text-[#cbe4ff] leading-relaxed">
              Har mehmaan ke naam ka alag personal link banayein — gate khulte hi screen par likha aayega{' '}
              <strong className="text-white">&ldquo;Dear {guestNameInput || 'Guest Name'}&rdquo;</strong>!
            </p>
            <input
              type="text"
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="e.g., Sharma Family / Mohtaram Imran Sahab"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#03102e]/85 border border-[#7dd3fc]/35 text-white"
            />
            <input
              type="url"
              value={baseLink}
              onChange={(e) => setBaseLink(e.target.value)}
              placeholder="Paste your invitation link"
              className="w-full rounded-xl px-3.5 py-2 text-xs bg-[#03102e]/85 border border-[#7dd3fc]/30 text-[#cbe4ff]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyGuestUrl()}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0284c7] to-[#2563eb] border border-[#bae6fd]/60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied!' : 'Copy Personal Link'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Assalamu Alaikum / Namaste ${guestNameInput}!\nAapko aur aapke parivaar ko dil se dawat hai:\n${personalizedUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full glass-holo-btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-[#7dd3fc]/35 bg-[#03112f]/80 p-4 space-y-2 break-all">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
              Generated Guest URL Preview
            </p>
            <p className="text-xs font-mono text-[#e0f2fe]">{personalizedUrl}</p>
            <p className="text-[11px] text-[#93d7ff] pt-1">
              Tip: 3D gate khulte hi upar{' '}
              <strong className="text-white">&ldquo;Dear {guestNameInput || 'Guest'}&rdquo;</strong> badge dikhega.
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE MEMORY ALBUM */}
      {tab === 'album' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <input
              type="text"
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
              placeholder="Photo caption (e.g., Nikah Mubarak Moment)"
              className="flex-1 rounded-xl px-3.5 py-2 text-xs bg-[#03102e]/85 border border-[#7dd3fc]/35 text-white"
            />
            <input
              type="text"
              value={photoBy}
              onChange={(e) => setPhotoBy(e.target.value)}
              placeholder="Uploaded by"
              className="sm:w-44 rounded-xl px-3.5 py-2 text-xs bg-[#03102e]/85 border border-[#7dd3fc]/35 text-white"
            />
            <label className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0284c7] to-[#2563eb] border border-[#bae6fd]/60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Add Memory Photo</span>
              <input type="file" accept="image/*" onChange={handleAlbumUpload} className="hidden" />
            </label>
          </div>

          {album.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#7dd3fc]/35 bg-[#03102e]/50 p-6 text-center text-xs text-[#b6d5f6]">
              Event ke baad yahi invite link <strong>Thank You &amp; Memory Album</strong> ban jata hai. Upar se koi photo add karke test karein!
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {album.map((p) => (
                <div key={p.id} className="group relative rounded-2xl overflow-hidden border border-[#7dd3fc]/30 bg-[#03102e]">
                  <img src={p.url} alt={p.caption} className="w-full h-36 object-cover" />
                  <div className="p-2">
                    <p className="text-[11px] font-semibold text-white truncate">{p.caption}</p>
                    <p className="text-[10px] text-[#93d7ff] truncate">By {p.uploadedBy}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAlbum((prev) => prev.filter((item) => item.id !== p.id))}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    aria-label="Remove memory"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SMART RSVP DASHBOARD & DUA/BLESSINGS WALL (NO SHAGUN QR) */}
      {tab === 'rsvp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#7dd3fc]/30 bg-[#03112f]/75 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7dd3fc]">
                Smart RSVP Summary
              </p>
              <button
                type="button"
                onClick={() => {
                  const latest = readStoredJson<RsvpRecord[]>('sk_rsvp_demo_default', []);
                  setRsvps(latest);
                }}
                className="text-[10px] font-semibold text-[#bae6fd] underline cursor-pointer"
              >
                Refresh
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#072158] border border-[#7dd3fc]/25 p-2.5">
                <p className="text-xl font-bold text-white">{totalAttending}</p>
                <p className="text-[9.5px] uppercase text-[#93d7ff]">Guests</p>
              </div>
              <div className="rounded-xl bg-[#072158] border border-[#7dd3fc]/25 p-2.5">
                <p className="text-xl font-bold text-[#86efac]">{vegCount}</p>
                <p className="text-[9.5px] uppercase text-[#93d7ff]">Veg</p>
              </div>
              <div className="rounded-xl bg-[#072158] border border-[#7dd3fc]/25 p-2.5">
                <p className="text-xl font-bold text-[#fde68a]">{nonVegCount}</p>
                <p className="text-[9.5px] uppercase text-[#93d7ff]">Non-Veg</p>
              </div>
            </div>
            {rsvps.length === 0 ? (
              <p className="text-[11px] text-[#b6d5f6]">
                Guests jab 3D ya Classic invite ke RSVP form mein confirmation denge, unka count aur food choice yahan turant dikhega.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {rsvps.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-1.5 text-[11px]">
                    <span className="font-semibold text-white truncate">{r.name}</span>
                    <span className="text-[#bae6fd] shrink-0">
                      {r.attending === 'yes' ? `${r.guests} · ${r.diet.toUpperCase()}` : 'Wishes'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#7dd3fc]/30 bg-[#03112f]/75 p-4 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#f9a8d4] inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 fill-current" />
              Live Dua &amp; Blessings Wall
            </p>
            <form onSubmit={handleAddDua} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newDuaName}
                onChange={(e) => setNewDuaName(e.target.value)}
                placeholder="Your name"
                className="sm:w-32 rounded-xl px-3 py-2 text-xs bg-black/35 border border-white/15 text-white"
              />
              <input
                type="text"
                required
                value={newDuaText}
                onChange={(e) => setNewDuaText(e.target.value)}
                placeholder="Write a heartfelt dua or blessing..."
                className="flex-1 rounded-xl px-3 py-2 text-xs bg-black/35 border border-white/15 text-white"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#2563eb] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Send className="w-3 h-3" />
                Post
              </button>
            </form>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {duas.map((d) => (
                <div key={d.id} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-[11px] flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#bae6fd]">{d.name}</p>
                    <p className="text-white/90">{d.wish}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDuas((prev) => prev.filter((x) => x.id !== d.id))}
                    className="text-white/40 hover:text-white cursor-pointer"
                    aria-label="Remove wish"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
