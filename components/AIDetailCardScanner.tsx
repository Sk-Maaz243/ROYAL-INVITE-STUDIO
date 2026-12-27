import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { EventCategory, InviteData, WeddingEvent } from '../types/invite';

export interface ExtractedInviteFields {
  eventCategory?: string;
  weddingTraditionChoice?: 'muslim' | 'hindu' | 'other' | '';
  bride?: string;
  groom?: string;
  bride_of?: string;
  groom_of?: string;
  date?: string;
  time?: string;
  venue?: string;
  address?: string;
  phone?: string;
  maps?: string;
  welcomeTitle?: string;
  message?: string;
  familyMessage?: string;
  closingMessage?: string;
  babyTitle?: string;
  babyParents?: string;
  babyGrandparents?: string;
  babyWeight?: string;
  houseTitle?: string;
  houseHosts?: string;
  houseTagline?: string;
  campTitle?: string;
  campOrganizer?: string;
  campEligibility?: string;
  campNotes?: string;
  festivalTitle?: string;
  festivalHost?: string;
  events?: Array<{ name: string; date: string; time: string; subtitle: string }>;
  summary?: string;
}

interface AIDetailCardScannerProps {
  mode: 'classic' | '3d';
  hintCategory?: EventCategory | string;
  onApplyPatch: (patch: Partial<InviteData>, filledFields: string[], summary: string) => void;
}

async function compressImageToDataUrl(source: File | HTMLCanvasElement): Promise<string> {
  if (source instanceof HTMLCanvasElement) {
    return source.toDataURL('image/jpeg', 0.88);
  }
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(source);
  });

  // Downscale very large phone camera photos for fast, reliable AI reading
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && rawUrl.length < 2_200_000) {
        resolve(rawUrl);
        return;
      }
      const scale = Math.min(1, maxDim / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

function buildInvitePatch(
  ex: ExtractedInviteFields,
  mode: 'classic' | '3d',
): { patch: Partial<InviteData>; filled: string[] } {
  const patch: Partial<InviteData> = {};
  const filled: string[] = [];

  const cat = ex.eventCategory as EventCategory | undefined;
  const allowedCats: EventCategory[] = [
    'wedding-nikah',
    'wedding-hindu',
    'shop-opening',
    'muslim-festival',
    'hindu-festival',
    'baby-born',
    'house-opening',
    'blood-donation',
    'dawat',
    'celebration',
  ];

  if (mode === '3d') {
    patch.is3D = true;
    if (ex.weddingTraditionChoice === 'muslim' || ex.weddingTraditionChoice === 'hindu' || ex.weddingTraditionChoice === 'other') {
      patch.weddingTraditionChoice = ex.weddingTraditionChoice;
      patch.tradition = ex.weddingTraditionChoice === 'hindu' ? 'hindu' : 'nikah';
      patch.eventCategory = ex.weddingTraditionChoice === 'hindu' ? 'wedding-hindu' : 'wedding-nikah';
      patch.greetingStyle =
        ex.weddingTraditionChoice === 'muslim'
          ? 'arabic'
          : ex.weddingTraditionChoice === 'hindu'
            ? 'sanskrit'
            : 'universal';
      filled.push('Tradition');
    } else if (cat === 'wedding-hindu' || cat === 'wedding-nikah') {
      patch.eventCategory = cat;
      patch.tradition = cat === 'wedding-hindu' ? 'hindu' : 'nikah';
      patch.weddingTraditionChoice = cat === 'wedding-hindu' ? 'hindu' : 'muslim';
      filled.push('Tradition');
    }
  } else if (cat && allowedCats.includes(cat)) {
    patch.eventCategory = cat;
    if (cat === 'wedding-hindu') patch.tradition = 'hindu';
    if (cat === 'wedding-nikah') patch.tradition = 'nikah';
    filled.push('Occasion');
  }

  // Primary names (with smart fallback for non-wedding cards)
  const primaryA = ex.bride || ex.babyTitle || ex.houseTitle || ex.campTitle || ex.festivalTitle || '';
  const primaryB = ex.groom || '';
  const parentsA = ex.bride_of || ex.babyParents || ex.houseHosts || ex.campOrganizer || ex.festivalHost || '';
  const parentsB = ex.groom_of || ex.babyGrandparents || '';

  if (primaryA) {
    patch.bride = primaryA;
    filled.push(ex.bride ? 'Bride' : 'Title');
  }
  if (primaryB) {
    patch.groom = primaryB;
    filled.push('Groom');
  }
  if (parentsA) {
    patch.bride_of = parentsA;
    patch.host = ex.houseHosts || ex.campOrganizer || ex.festivalHost || parentsA;
    filled.push('Family / Host');
  }
  if (parentsB) {
    patch.groom_of = parentsB;
    filled.push('Parents / Grandparents');
  }
  if (ex.date) {
    patch.date = ex.date;
    filled.push('Date');
  }
  if (ex.time) {
    patch.time = ex.time;
    filled.push('Time');
  }
  if (ex.venue) {
    patch.venue = ex.venue;
    filled.push('Venue');
  }
  if (ex.address) {
    patch.address = ex.address;
    filled.push('Address');
  }
  if (ex.maps) {
    patch.maps = ex.maps;
    filled.push('Maps');
  }
  if (ex.phone) {
    const cleanDigits = ex.phone.replace(/[^\d+]/g, '');
    if (cleanDigits) {
      patch.whatsapp = cleanDigits;
      filled.push('Phone / WhatsApp');
    }
  }
  if (ex.welcomeTitle) {
    patch.welcomeTitle = ex.welcomeTitle;
    filled.push('Heading');
  }
  const combinedMsg =
    ex.message ||
    [ex.houseTagline, ex.babyWeight, ex.campEligibility, ex.campNotes].filter(Boolean).join(' · ');
  if (combinedMsg) {
    patch.message = combinedMsg;
    filled.push('Message');
  }
  if (ex.familyMessage) {
    patch.familyMessage = ex.familyMessage;
    filled.push('Family Line');
  }
  if (ex.closingMessage) {
    patch.closingMessage = ex.closingMessage;
    filled.push('Closing');
  }

  if (Array.isArray(ex.events) && ex.events.length > 0) {
    patch.events = ex.events.map((ev): WeddingEvent => ({
      name: ev.name,
      date: ev.date || ex.date || '',
      time: ev.time || '',
      subtitle: ev.subtitle || '',
    }));
    filled.push(`${ex.events.length} Events`);
  }

  return { patch, filled };
}

export const AIDetailCardScanner: React.FC<AIDetailCardScannerProps> = ({
  mode,
  hintCategory,
  onApplyPatch,
}) => {
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [filledTags, setFilledTags] = useState<string[]>([]);

  // Live Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startLiveCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    setErrorMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      nativeCameraInputRef.current?.click();
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setCameraFacing(facing);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      }, 60);
    } catch {
      // Fallback cleanly to mobile native camera input
      nativeCameraInputRef.current?.click();
    }
  };

  const scanDataUrl = async (dataUrl: string) => {
    setPreviewUrl(dataUrl);
    setScanning(true);
    setErrorMsg('');
    setSuccessMsg('');
    setFilledTags([]);

    try {
      const res = await fetch('/api/ai/extract-invite-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: dataUrl,
          mode,
          hintCategory: hintCategory || 'auto-detect',
        }),
      });
      const json = (await res.json()) as {
        extracted?: ExtractedInviteFields;
        error?: string;
      };
      if (!res.ok || !json.extracted) {
        throw new Error(json.error || 'AI photo scan complete nahi ho paaya.');
      }

      const { patch, filled } = buildInvitePatch(json.extracted, mode);
      if (filled.length === 0) {
        setErrorMsg('Photo mein clear text nahi mila. Please seedhi aur roshan photo upload ya capture karein.');
        return;
      }
      const summary =
        json.extracted.summary ||
        `AI ne ${filled.length} fields auto-fill kar diye hain.`;
      setFilledTags(filled);
      setSuccessMsg(summary);
      onApplyPatch(patch, filled, summary);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to scan this photo right now.',
      );
    } finally {
      setScanning(false);
    }
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Sirf JPG, PNG, ya WebP photo select karein.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Photo 10 MB se chhoti rakhein.');
      return;
    }
    const compressed = await compressImageToDataUrl(file);
    await scanDataUrl(compressed);
  };

  const handleCaptureSnapshot = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = await compressImageToDataUrl(canvas);
    stopCamera();
    setCameraOpen(false);
    await scanDataUrl(dataUrl);
  };

  return (
    <div className="glass-holo-card rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
            <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
            AI Smart Card Reader · Upload or Live Camera
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight">
            Photo Dein, AI Saari Details Khud Bhar Dega
          </h3>
          <p className="text-[11.5px] sm:text-xs text-[#cfe7ff]/88 leading-relaxed">
            Apne card, WhatsApp screenshot, ya haath se likhe note ki photo upload karein ya live camera se click karein. Naam, date, time, venue, address, aur saare functions khud auto-fill ho jayenge!
          </p>
        </div>

        {previewUrl && (
          <div className="relative w-16 h-20 rounded-xl overflow-hidden border border-[#7dd3fc]/55 shadow-md shrink-0 bg-[#051438]/80">
            <img src={previewUrl} alt="Scanned card preview" className="w-full h-full object-cover" />
            {scanning && (
              <div className="absolute inset-0 bg-[#02081a]/60 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-[#7dd3fc] animate-spin" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={scanning}
          onClick={() => uploadInputRef.current?.click()}
          className="px-4 py-2.5 rounded-xl glass-holo-active hover:brightness-110 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-55 transition"
        >
          {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#e0f2fe]" />}
          {scanning ? 'AI Reading Photo...' : 'Upload Detail Photo'}
        </button>

        <button
          type="button"
          disabled={scanning}
          onClick={() => void startLiveCamera('environment')}
          className="px-4 py-2.5 rounded-xl glass-holo-btn-secondary text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-55 transition"
        >
          <Camera className="w-4 h-4 text-[#93d7ff]" />
          Live Camera Click
        </button>

        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => void handleFilePicked(e)}
          className="hidden"
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFilePicked(e)}
          className="hidden"
        />
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#3a1622]/90 border border-[#f2859b]/45 px-3.5 py-2.5 text-xs font-medium text-[#ffd2db]"
        >
          {errorMsg}
        </div>
      )}

      {/* Success & Auto-Filled Summary */}
      {successMsg && (
        <div className="rounded-xl bg-[#0a306a]/85 border border-[#7dd3fc]/42 px-3.5 py-2.5 space-y-1.5">
          <p className="text-xs font-semibold text-[#e0f2fe] flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#7dd3fc] shrink-0" />
            {successMsg}
          </p>
          {filledTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {filledTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-[#041236]/80 border border-[#7dd3fc]/35 text-[10px] font-semibold text-[#bae6fd]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* In-App Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live camera card scanner"
          className="fixed inset-0 z-[180] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl overflow-hidden bg-[#1a1612] border border-[#e0b861]/45 shadow-2xl">
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <span className="text-xs font-semibold text-[#f8e7be] flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#e0b861]" />
                Card / Note ko Frame mein Rakhein
              </span>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setCameraOpen(false);
                }}
                aria-label="Close camera"
                className="p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative aspect-[3/4] bg-black overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {/* Subtle framing guide */}
              <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-dashed border-[#f5d88b]/70" />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                  <Loader2 className="w-7 h-7 text-[#f5d88b] animate-spin" />
                </div>
              )}
            </div>
            <div className="p-4 flex items-center justify-between gap-3 bg-[#15120f]">
              <button
                type="button"
                onClick={() =>
                  void startLiveCamera(cameraFacing === 'environment' ? 'user' : 'environment')
                }
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f6ead0] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Flip
              </button>
              <button
                type="button"
                disabled={!cameraReady}
                onClick={() => void handleCaptureSnapshot()}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#2c8060] to-[#1e5a44] border border-[#e0b861]/60 text-xs font-bold text-[#fff6e0] shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4 text-[#f5d88b]" />
                Click Photo &amp; Auto-Fill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
