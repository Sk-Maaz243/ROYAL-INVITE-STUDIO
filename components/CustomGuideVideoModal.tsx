import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  Languages,
  Lock,
  Music2,
  Play,
  QrCode,
  SkipForward,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';

const HINGLISH_DEMO_VIDEO_URL = '/assets/aistudio/demo_video_royal_invite_studio__e5ea04c7.mp4';

interface GuideStep {
  id: string;
  startSec: number;
  endSec: number;
  timeLabel: string;
  icon: React.ReactNode;
  badge: string;
  title: string;
  desc: string;
  fields: { label: string; value: string; hint: string; highlight?: boolean }[];
  warning?: boolean;
}

const HINGLISH_STEPS: GuideStep[] = [
  {
    id: 'select-mode',
    startSec: 0,
    endSec: 8,
    timeLabel: '00:00 – 00:08',
    icon: <Wand2 className="w-4 h-4 text-[#7dd3fc]" />,
    badge: 'Step 1 · Design Chunein',
    title: 'Classic Studio (24) ya Dream 3D (10) Select Karein',
    desc: 'Custom section open karke apna favorite Classic design ya 5-Act animated Dream 3D palace invitation chunein.',
    fields: [
      { label: 'Classic Invitation', value: '24 Royal & 12-Month Designs', hint: 'Wedding, Shop Opening, Birthday, Eid, Diwali, Baby Born & more', highlight: true },
      { label: 'Dream 3D Wedding', value: '10 Unique 5-Act Models', hint: 'Muslim (#01–#05) · Hindu (#06–#10)' },
    ],
  },
  {
    id: 'ai-details',
    startSec: 8,
    endSec: 17,
    timeLabel: '00:08 – 00:17',
    icon: <Camera className="w-4 h-4 text-[#7dd3fc]" />,
    badge: 'Step 2 · Details & AI Card Scan',
    title: 'Card Upload Karein — AI Sab Auto-Fill Kar Dega!',
    desc: 'Printed card ya WhatsApp screenshot upload karke AI Smart Card Reader se dulha-dulhan, parents, host aur venue details auto-fill karwayein.',
    fields: [
      { label: 'AI Smart Card Reader', value: 'Upload Photo / Live Camera', hint: 'Naam, date, time aur venue khud fill hoga', highlight: true },
      { label: 'Event Details', value: 'Groom, Bride, Parents & Host', hint: 'Spelling ek baar carefully check kar lein' },
      { label: 'Venue & Address', value: 'Full address + Google Maps pin', hint: 'Guests ko seedha direction milega' },
    ],
  },
  {
    id: 'events-schedule',
    startSec: 17,
    endSec: 21,
    timeLabel: '00:17 – 00:21',
    icon: <Calendar className="w-4 h-4 text-[#7dd3fc]" />,
    badge: 'Step 3 · Functions Schedule',
    title: 'Apne Saare Wedding / Event Functions Add Karein',
    desc: 'Haldi, Mehendi, Nikah/Vivah, Walima/Reception ya Shop Opening Ribbon-Cutting timing & venue add karein.',
    fields: [
      { label: 'Event 1 · Primary', value: 'Nikah / Vivah / Opening', hint: 'Date, exact time & venue title', highlight: true },
      { label: 'Event 2 · Next', value: 'Walima / Reception / Party', hint: 'Unlimited functions add kar sakte hain' },
    ],
  },
  {
    id: 'media-guest-info',
    startSec: 21,
    endSec: 25,
    timeLabel: '00:21 – 00:25',
    icon: <Music2 className="w-4 h-4 text-[#7dd3fc]" />,
    badge: 'Step 4 · Song, Photo & Travel Info',
    title: 'Favorite Song, Photo & Travel Details Bharein',
    desc: 'Built-in royal song ya apna MP3 upload karein, photo lagayein, aur guests ke liye parking/hotel/transport info add karein.',
    fields: [
      { label: 'Background Song', value: 'Theme Song or Custom MP3', hint: 'Gate open hote hi bajega', highlight: true },
      { label: 'Guest Travel Card', value: 'Transport, Parking & Stay Info', hint: '1-tap Google Maps + Ola/Uber guide' },
    ],
  },
  {
    id: 'lang-preview',
    startSec: 25,
    endSec: 33,
    timeLabel: '00:25 – 00:33',
    icon: <Languages className="w-4 h-4 text-[#7dd3fc]" />,
    badge: 'Step 5 · Language & Live Preview',
    title: 'English / Hindi / Urdu Chunein & Live Preview Dekhein',
    desc: 'Apni pasandida language select karein aur Live Preview kholkar door lock, 5-Act animation, countdown & saari spellings check karein.',
    fields: [
      { label: 'Display Languages', value: 'English · हिंदी · اردو', hint: 'Single ya mix languages choose karein', highlight: true },
      { label: 'Live Preview Check', value: 'Gate → Scroll → Calendar → Map', hint: 'Koi galti ho to turant sudhar lein' },
    ],
  },
  {
    id: 'payment-lock',
    startSec: 33,
    endSec: 999,
    timeLabel: '00:33 – End',
    icon: <Lock className="w-4 h-4 text-[#fda4af]" />,
    badge: 'Step 6 · ₹499 Payment & Final Lock',
    title: '₹499 Pay Karein → Submit Ke Baad Lock Ho Jayega!',
    desc: 'Details check karke GPay QR se ₹499 payment karein, 10-digit WhatsApp, 12-digit UTR & screenshot upload karke Submit dabayein.',
    fields: [
      { label: 'Fixed Fee & QR', value: '₹499 · SK Google Pay QR', hint: 'Kisi bhi UPI app se pay karein' },
      { label: 'Proof Upload', value: '12-digit UTR + Screenshot', hint: 'Order verification ke liye zaroori' },
      { label: 'IMPORTANT LOCK RULE', value: 'Submit ke baad koi change nahi hoga!', hint: 'Design aur saari details permanently confirm ho jayengi', highlight: true },
    ],
    warning: true,
  },
];

interface CustomGuideVideoModalProps {
  open: boolean;
  onClose: () => void;
  onProceedToCustom: () => void;
}

export const CustomGuideVideoModal: React.FC<CustomGuideVideoModalProps> = ({
  open,
  onClose,
  onProceedToCustom,
}) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoBuffering, setVideoBuffering] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
      setVideoError(false);
      setVideoBuffering(false);
    }
  }, [open]);

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setVideoError(false);
    if (vid.paused) {
      vid.play().catch(() => {
        setVideoError(false);
      });
    } else {
      vid.pause();
    }
  };

  const handleRetryVideo = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setVideoError(false);
    setVideoBuffering(true);
    vid.load();
    vid.play().catch(() => setVideoBuffering(false));
  };

  const jumpToSec = (sec: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = sec;
    vid.play().catch(() => {});
  };

  const handleSkipOrProceed = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (dontShowAgain) {
      try {
        localStorage.setItem('sk_hide_custom_guide_video', '1');
      } catch {
        // ignore
      }
    }
    onProceedToCustom();
  };

  if (!open) return null;

  const activeIdx = HINGLISH_STEPS.findIndex(
    (s) => currentTime >= s.startSec && currentTime < s.endSec,
  );
  const safeActiveIdx = activeIdx >= 0 ? activeIdx : 0;

  return (
    <div
      className="fixed inset-0 z-[130] bg-[#02081a]/92 backdrop-blur-lg flex items-start sm:items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Hinglish Demo Video — Royal Invite Studio SK"
    >
      <div className="relative my-auto w-full max-w-[840px] rounded-3xl border border-[#7dd3fc]/45 bg-[#05143a]/96 shadow-[0_0_65px_rgba(37,99,235,0.45),0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden text-[#eef6ff]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-[#0a2a6b] via-[#0d337e] to-[#081f52] border-b border-[#7dd3fc]/30 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#0284c7]/35 border border-[#bae6fd]/60 flex items-center justify-center shrink-0">
              <Play className="w-4 h-4 text-[#bae6fd] fill-[#bae6fd]/50 ml-0.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#93d7ff]">
                Hinglish Demo Video · Royal Invite Studio SK
              </p>
              <h2 className="font-display text-base sm:text-lg font-semibold text-white truncate">
                Custom Invitation Kaise Banayein (Full Step-by-Step Guide)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSkipOrProceed}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full glass-holo-btn-secondary text-[11px] font-bold cursor-pointer"
            >
              <SkipForward className="w-3 h-3" />
              <span>Skip Video</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demo video"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content: Real Uploaded Hinglish Video + Step-by-Step Breakdown */}
        <div className="max-h-[84dvh] overflow-y-auto p-3.5 sm:p-5 space-y-5">
          {/* Real Uploaded Hinglish Video Player */}
          <div className="space-y-2">
            <div className="relative rounded-2xl overflow-hidden border border-[#7dd3fc]/50 bg-black shadow-[0_18px_48px_rgba(0,0,0,0.72)]">
              <video
                ref={videoRef}
                src={HINGLISH_DEMO_VIDEO_URL}
                controls
                playsInline
                preload="auto"
                onPlay={() => {
                  setIsPlaying(true);
                  setVideoError(false);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onWaiting={() => setVideoBuffering(true)}
                onPlaying={() => setVideoBuffering(false)}
                onCanPlay={() => setVideoBuffering(false)}
                onError={() => {
                  setVideoError(true);
                  setVideoBuffering(false);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="w-full max-h-[52vh] bg-black block mx-auto"
              >
                <source src={HINGLISH_DEMO_VIDEO_URL} type="video/mp4" />
              </video>

              {!isPlaying && !videoError && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label="Play Hinglish Demo Video"
                  className="absolute inset-0 flex items-center justify-center bg-black/28 hover:bg-black/18 transition-colors cursor-pointer"
                >
                  <span className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0284c7] to-[#2563eb] border-2 border-[#bae6fd] shadow-[0_0_32px_rgba(56,189,248,0.65)] flex items-center justify-center">
                    <Play className="w-7 h-7 text-white fill-white ml-1" />
                  </span>
                </button>
              )}

              {videoBuffering && !videoError && (
                <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 border border-[#7dd3fc]/40 text-[10px] font-semibold text-[#bae6fd]">
                  Loading video…
                </div>
              )}

              {videoError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#041236]/95 p-5 text-center">
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    Video buffer hone mein dikkat aayi. Dubara try karein.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleRetryVideo}
                      className="px-4 py-2 rounded-full bg-[#0284c7] border border-[#bae6fd]/60 text-xs font-bold text-white cursor-pointer"
                    >
                      Reload Video
                    </button>
                    <a
                      href={HINGLISH_DEMO_VIDEO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-full bg-white/10 border border-white/25 text-xs font-semibold text-[#e0f2fe]"
                    >
                      Direct Video Link
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#b6d5f6] px-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#e0f2fe]">
                <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
                Official Hinglish Walkthrough — Neeche kisi bhi step par click karke seedha wahan jump karein
              </span>
              <span className="font-mono text-[#93d7ff]">
                Active: Step {safeActiveIdx + 1}/6
              </span>
            </div>
          </div>

          {/* Step-by-Step Hinglish Checklist synced with video */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#7dd3fc]/25">
            {HINGLISH_STEPS.map((step, idx) => {
              const isActive = idx === safeActiveIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => jumpToSec(step.startSec)}
                  className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer space-y-2 ${
                    step.warning
                      ? isActive
                        ? 'bg-[#4d1129]/90 border-[#fb7185] shadow-[0_0_24px_rgba(244,63,94,0.35)]'
                        : 'bg-[#340d1d]/75 border-[#fb7185]/45 hover:border-[#fda4af]'
                      : isActive
                        ? 'bg-[#0c3580]/90 border-[#7dd3fc] shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                        : 'bg-[#061844]/75 border-[#7dd3fc]/25 hover:border-[#7dd3fc]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                          step.warning
                            ? 'bg-[#631734] border-[#fb7185]/60'
                            : 'bg-[#04143a] border-[#7dd3fc]/45'
                        }`}
                      >
                        {step.icon}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${
                            step.warning ? 'text-[#fda4af]' : 'text-[#7dd3fc]'
                          }`}
                        >
                          {step.badge}
                        </p>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                          {step.title}
                        </h3>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-black/45 border border-white/15 text-[9.5px] font-mono text-[#bae6fd] shrink-0">
                      {step.timeLabel}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#cbe4ff] leading-relaxed">{step.desc}</p>

                  <div className="space-y-1.5">
                    {step.fields.map((f) => (
                      <div
                        key={f.label}
                        className={`rounded-xl px-2.5 py-1.5 border ${
                          f.highlight
                            ? step.warning
                              ? 'bg-[#6e1637]/80 border-[#fb7185]/70'
                              : 'bg-[#0d4196]/65 border-[#7dd3fc]/50'
                            : 'bg-[#030e2b]/65 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[9.5px] font-bold uppercase tracking-wider ${
                              f.highlight && step.warning ? 'text-[#fecdd3]' : 'text-[#93d7ff]'
                            }`}
                          >
                            {f.label}
                          </span>
                          {step.warning && f.highlight ? (
                            <AlertTriangle className="w-3 h-3 text-[#fda4af] shrink-0" />
                          ) : f.highlight ? (
                            <CheckCircle2 className="w-3 h-3 text-[#7dd3fc] shrink-0" />
                          ) : step.id === 'payment-lock' ? (
                            <QrCode className="w-3 h-3 text-[#bae6fd] shrink-0" />
                          ) : null}
                        </div>
                        <p className="text-[11.5px] font-semibold text-white">{f.value}</p>
                        <p className="text-[10px] text-[#bfd9f8]/85">{f.hint}</p>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Bar */}
          <div className="pt-3 border-t border-[#7dd3fc]/20 flex flex-col sm:flex-row items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-[11px] text-[#b6d5f6] cursor-pointer">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="rounded border-[#7dd3fc]/40 accent-[#38bdf8]"
              />
              <span>Agli baar apne aap mat dikhao</span>
            </label>

            <button
              type="button"
              onClick={handleSkipOrProceed}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0284c7] to-[#2563eb] border border-[#bae6fd]/65 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 transition shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Samajh Gaya · Custom Section Kholo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
