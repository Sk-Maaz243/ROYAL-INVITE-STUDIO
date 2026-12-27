import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Camera,
  Check,
  CreditCard,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CINEMATIC_3D_PRESETS,
  getDefaultEventsForTradition,
  VENUE_PHOTO_LABELS,
  type AIPhotoAnalysis,
  type Scene3DPresetId,
  type VenuePhotoLabel,
  type VenuePhotoRef,
  type WeddingTraditionChoice,
} from '../types/cinematic3d';
import { getPresetCinemaVisual } from '../lib/cinematicAssets';
import type { GreetingStyle, InviteData, WeddingEvent } from '../types/invite';
import { AIDetailCardScanner } from './AIDetailCardScanner';

interface Dream3DWizardProps {
  invite: InviteData;
  onChangeInvite: React.Dispatch<React.SetStateAction<InviteData>>;
  customerWhatsapp: string;
  onWhatsappChange: (value: string) => void;
  onOpen3DPreview: () => void;
  onProceedToPay: () => void;
  paying: boolean;
}

type Step3D = 'tradition' | 'photos' | 'details' | 'events' | 'review';

const STEPS_3D: {
  key: Step3D;
  shortLabel: string;
  title: string;
  icon: React.ReactNode;
}[] = [
  { key: 'tradition', shortLabel: 'Style', title: '1. Style & 3D Scene', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { key: 'photos', shortLabel: 'Photos', title: '2. Real Photos', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { key: 'details', shortLabel: 'Details', title: '3. Couple & AI Text', icon: <FileText className="w-3.5 h-3.5" /> },
  { key: 'events', shortLabel: 'Events', title: '4. Wedding Functions', icon: <Calendar className="w-3.5 h-3.5" /> },
  { key: 'review', shortLabel: 'Pay', title: '5. Demo & Pay ₹499', icon: <CreditCard className="w-3.5 h-3.5" /> },
];

export const Dream3DWizard: React.FC<Dream3DWizardProps> = ({
  invite,
  onChangeInvite,
  customerWhatsapp,
  onWhatsappChange,
  onOpen3DPreview,
  onProceedToPay,
  paying,
}) => {
  const [step, setStep] = useState<Step3D>('tradition');
  const [photoLabel, setPhotoLabel] = useState<VenuePhotoLabel>('couple');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const tradition = invite.weddingTraditionChoice;
  const activePresetId = (invite.scene3DPreset || 'grand-courtyard-arch') as Scene3DPresetId;
  const venuePhotos = (invite.venuePhotos || []) as VenuePhotoRef[];
  const analysis = invite.aiPhotoAnalysis as AIPhotoAnalysis | undefined;

  const currentIdx = STEPS_3D.findIndex((s) => s.key === step);

  const selectTradition = (choice: WeddingTraditionChoice) => {
    const greetingStyle: GreetingStyle =
      choice === 'muslim' ? 'arabic' : choice === 'hindu' ? 'sanskrit' : 'universal';
    onChangeInvite((prev) => ({
      ...prev,
      is3D: true,
      weddingTraditionChoice: choice,
      tradition: choice === 'hindu' ? 'hindu' : 'nikah',
      eventCategory: choice === 'hindu' ? 'wedding-hindu' : 'wedding-nikah',
      greetingStyle,
      events: getDefaultEventsForTradition(choice),
    }));
    setErrorMsg('');
  };

  const applyAiCardPatch = (
    patch: Partial<InviteData>,
    filledFields: string[],
    summary: string,
  ) => {
    onChangeInvite((prev) => ({
      ...prev,
      ...patch,
      is3D: true,
    }));
    if (patch.whatsapp && !customerWhatsapp.trim()) {
      const digits = patch.whatsapp.replace(/\D/g, '').slice(-10);
      if (digits.length === 10) onWhatsappChange(digits);
    }
    setErrorMsg('');
    setStatusMsg(`${summary} (${filledFields.join(', ')})`);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload JPG, PNG, or WebP images only.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Each photo must be under 5 MB.');
      return;
    }

    setUploadingPhoto(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read selected file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/uploads/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Upload failed.');
      }
      const nextPhoto: VenuePhotoRef = {
        id: `vp_${Date.now()}`,
        label: photoLabel,
        url: json.url,
        name: file.name,
      };
      onChangeInvite((prev) => ({
        ...prev,
        is3D: true,
        venuePhotos: [...((prev.venuePhotos || []) as VenuePhotoRef[]), nextPhoto].slice(0, 8),
      }));
      setStatusMsg('Photo uploaded and linked to your 3D/2.5D scene preview!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAnalyzePhotos = async () => {
    if (venuePhotos.length === 0) {
      setErrorMsg('Please upload at least 1 location photo first.');
      return;
    }
    setAnalyzing(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/3d/analyze-photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: venuePhotos.slice(0, 4),
          tradition: tradition || 'custom wedding',
        }),
      });
      const json = (await res.json()) as { analysis?: AIPhotoAnalysis; error?: string };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || 'AI photo analysis failed.');
      }
      onChangeInvite((prev) => ({
        ...prev,
        aiPhotoAnalysis: json.analysis,
      }));
      setStatusMsg('AI analysis complete! Your real photo details are saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not analyze photos.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateCopy = async () => {
    if (!invite.bride.trim() || !invite.groom.trim()) {
      setErrorMsg('Please enter both Bride and Groom names first.');
      return;
    }
    setGeneratingCopy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/3d/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tradition: tradition || 'other',
          bride: invite.bride,
          groom: invite.groom,
          brideParents: invite.bride_of,
          groomParents: invite.groom_of,
          venue: invite.venue,
          date: invite.date,
          events: (invite.events || []).map((e) => e.name),
        }),
      });
      const json = (await res.json()) as {
        copy?: {
          welcomeTitle?: string;
          message?: string;
          familyMessage?: string;
          weddingStory?: string;
          closingMessage?: string;
          eventDescriptions?: { name: string; subtitle: string }[];
        };
        error?: string;
      };
      if (!res.ok || !json.copy) {
        throw new Error(json.error || 'AI text generation failed.');
      }
      const c = json.copy;
      onChangeInvite((prev) => {
        const updatedEvents = (prev.events || []).map((ev) => {
          const hit = c.eventDescriptions?.find(
            (d) => d.name.toLowerCase() === ev.name.toLowerCase(),
          );
          return hit ? { ...ev, subtitle: hit.subtitle } : ev;
        });
        return {
          ...prev,
          welcomeTitle: c.welcomeTitle || prev.welcomeTitle,
          message: c.message || prev.message,
          familyMessage: c.familyMessage || prev.familyMessage,
          weddingStory: c.weddingStory || prev.weddingStory,
          closingMessage: c.closingMessage || prev.closingMessage,
          events: updatedEvents,
        };
      });
      setStatusMsg('Personalized invitation wording generated! You can edit any line below.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not generate AI wording.');
    } finally {
      setGeneratingCopy(false);
    }
  };

  const updateEvent = (idx: number, patch: Partial<WeddingEvent>) => {
    onChangeInvite((prev) => ({
      ...prev,
      events: (prev.events || []).map((ev, i) => (i === idx ? { ...ev, ...patch } : ev)),
    }));
  };

  const moveEvent = (idx: number, dir: -1 | 1) => {
    onChangeInvite((prev) => {
      const list = [...(prev.events || [])];
      const next = idx + dir;
      if (next < 0 || next >= list.length) return prev;
      [list[idx], list[next]] = [list[next], list[idx]];
      return { ...prev, events: list };
    });
  };

  return (
    <div className="glass-holo-card rounded-3xl p-4 sm:p-6 space-y-5">
      {/* Header matching Sapphire Crystal Studio */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
            Step {currentIdx + 1} of {STEPS_3D.length} · AI-Powered 3D Cinematic Studio
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white truncate">
            {STEPS_3D[currentIdx].title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpen3DPreview}
          className="px-4 py-2 rounded-xl glass-holo-active hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4 text-[#e0f2fe]" />
          Live 3D Preview
        </button>
      </div>

      {/* CLEAN SINGLE-ROW 5-COLUMN ICON + SHORT-LABEL GLASS STEPPER (Zero Clipping!) */}
      <div className="grid grid-cols-5 gap-1 p-1 sm:p-1.5 glass-holo-tabbar rounded-2xl w-full min-w-0">
        {STEPS_3D.map((st, idx) => {
          const isActive = step === st.key;
          const isDone = idx < currentIdx;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => {
                setStep(st.key);
                setErrorMsg('');
              }}
              className={`py-2 px-0.5 sm:px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer min-w-0 ${
                isActive
                  ? 'glass-holo-active'
                  : isDone
                    ? 'bg-[#0b316b]/75 text-[#bae6fd] border border-[#7dd3fc]/40'
                    : 'text-[#bddcff] hover:text-white hover:bg-[#38bdf8]/15 border border-transparent'
              }`}
            >
              <span className="leading-none shrink-0">
                {isDone && !isActive ? (
                  <Check className="w-3.5 h-3.5 text-[#7dd3fc]" />
                ) : (
                  st.icon
                )}
              </span>
              <span className="text-[9px] sm:text-[10.5px] font-semibold leading-none tracking-tight text-center truncate w-full px-0.5">
                {idx + 1}. {st.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* AI Photo / Live Camera Card Auto-Filler — Always accessible right in Step 1 & Step 3 */}
      {(step === 'tradition' || step === 'details') && (
        <AIDetailCardScanner
          mode="3d"
          hintCategory={invite.eventCategory || 'wedding-nikah'}
          onApplyPatch={applyAiCardPatch}
        />
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#3a1622]/90 border border-[#f2859b]/45 text-xs font-medium text-[#ffd2db]">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="p-3 rounded-xl bg-[#0b346e]/85 border border-[#7dd3fc]/45 text-xs font-medium text-[#e0f2fe]">
          {statusMsg}
        </div>
      )}

      {/* STEP 1: Tradition Choice & 3D Architectural Design */}
      {step === 'tradition' && (
        <div className="space-y-5">
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
              Step A — Choose Your Wedding Category
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'muslim' as const, title: 'Muslim Wedding / Nikah', desc: 'Bismillah, Salam, Masjid zoom-out, Nikah & Walima flow' },
                { key: 'hindu' as const, title: 'Hindu Wedding', desc: 'Mandir zoom-out, Haldi, Mehendi, Baraat & Pheras' },
                { key: 'other' as const, title: 'Other Traditions', desc: 'Universal elegant welcome & custom ceremony list' },
              ].map((opt) => {
                const active = tradition === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => selectTradition(opt.key)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer backdrop-blur-md ${
                      active
                        ? 'glass-holo-active shadow-lg'
                        : 'glass-holo-btn-secondary'
                    }`}
                  >
                    <p className={`font-display text-xl font-semibold flex items-center justify-between gap-2 ${active ? 'text-white' : 'text-[#eef6ff]'}`}>
                      <span>{opt.title}</span>
                      {active && <Check className="w-4 h-4 text-[#bae6fd]" />}
                    </p>
                    <p className={`text-[11px] mt-1 leading-relaxed ${active ? 'text-[#e0f2fe]' : 'text-[#bfd9f8]'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
              Step B — Choose a 3D Regional Theme (#1 – #10)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {CINEMATIC_3D_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                const visual = getPresetCinemaVisual(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onChangeInvite((prev) => ({
                        ...prev,
                        is3D: true,
                        scene3DPreset: p.id,
                      }))
                    }
                    className={`rounded-2xl border overflow-hidden text-left transition cursor-pointer backdrop-blur-md shadow-sm ${
                      active
                        ? 'border-[#bae6fd] ring-2 ring-[#38bdf8]/75 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                        : 'border-[#7dd3fc]/30 bg-[#071a47]/70 hover:border-[#bae6fd]/65'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-[#041030]">
                      <img
                        src={visual.heroImage}
                        alt={`#${p.number} ${p.title}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                        style={{ filter: visual.heroFilter }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <span className="absolute bottom-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#03112b]/85 border border-[#7dd3fc]/40 text-[#bae6fd]">
                        #{p.number}
                      </span>
                    </div>
                    <div className="p-2 bg-[#061844]/90">
                      <p className="text-[11px] font-semibold text-white line-clamp-1">
                        {p.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Upload Real Location Photos + AI Image Analysis */}
      {step === 'photos' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl border border-[#7dd3fc]/32 bg-[#071a47]/65 backdrop-blur-md shadow-sm space-y-3">
            <div className="flex items-start gap-2.5">
              <Camera className="w-5 h-5 text-[#7dd3fc] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-2xl font-semibold text-white">
                  Upload Your Real Photographs (Couple · Baby · Venue)
                </h3>
                <p className="text-xs text-[#cfe7ff]/85 leading-relaxed">
                  Apni real Couple, Newborn Baby, Home, Hall, Mandap, Masjid, Temple, ya Stage ki photos upload karein (JPG/PNG/WebP, max 5 MB). Ye directly aapke 3D invitation ke andar dikhengi.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={photoLabel}
                onChange={(e) => setPhotoLabel(e.target.value as VenuePhotoLabel)}
                className="glass-input rounded-xl px-3 py-2 text-xs font-medium"
              >
                {VENUE_PHOTO_LABELS.map((l) => (
                  <option key={l.key} value={l.key} className="bg-[#051438] text-white">
                    {l.label}
                  </option>
                ))}
              </select>

              <label className="px-4 py-2 rounded-xl glass-holo-active hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                {uploadingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#e0f2fe]" />
                )}
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handlePhotoUpload(e)}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={analyzing || venuePhotos.length === 0}
                onClick={() => void handleAnalyzePhotos()}
                className="px-4 py-2 rounded-xl glass-holo-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                {analyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7dd3fc]" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
                )}
                {analyzing ? 'Analyzing with AI...' : 'Analyze Photos with AI'}
              </button>
            </div>

            {venuePhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {venuePhotos.map((p) => (
                  <div
                    key={p.id}
                    className="relative rounded-xl overflow-hidden border border-[#7dd3fc]/35 bg-[#051438]/90 shadow-sm"
                  >
                    <img src={p.url} alt={p.label} className="w-full h-28 object-cover" />
                    <div className="px-2 py-1.5 flex items-center justify-between text-[10px]">
                      <span className="capitalize font-semibold text-[#e0f2fe] truncate">
                        {p.label}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeInvite((prev) => ({
                            ...prev,
                            venuePhotos: ((prev.venuePhotos || []) as VenuePhotoRef[]).filter(
                              (x) => x.id !== p.id,
                            ),
                          }))
                        }
                        className="text-[#fca5a5] hover:text-[#fecaca] cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {analysis && (
            <div className="p-4 rounded-2xl border border-[#7dd3fc]/38 bg-[#08255d]/80 space-y-1.5 text-xs text-[#e0f2fe]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                AI Architectural Analysis (Real Uploaded Reference)
              </p>
              <p><strong className="text-[#bae6fd]">Structure:</strong> {analysis.buildingStructure}</p>
              <p><strong className="text-[#bae6fd]">Entrance:</strong> {analysis.entranceDesign}</p>
              <p><strong className="text-[#bae6fd]">Colors:</strong> {analysis.dominantColors.join(', ')}</p>
              <p><strong className="text-[#bae6fd]">Lighting &amp; Decor:</strong> {analysis.lightingMood} · {analysis.decorationStyle}</p>
              <p><strong className="text-[#bae6fd]">Scene Note:</strong> {analysis.sceneRecommendation}</p>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: Couple, Family, Venue & AI Personalized Copy */}
      {step === 'details' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputRow label="Bride's Full Name *" value={invite.bride} onChange={(v) => onChangeInvite((p) => ({ ...p, bride: v }))} />
            <InputRow label="Groom's Full Name *" value={invite.groom} onChange={(v) => onChangeInvite((p) => ({ ...p, groom: v }))} />
            <InputRow label="Bride's Parents" value={invite.bride_of} onChange={(v) => onChangeInvite((p) => ({ ...p, bride_of: v }))} />
            <InputRow label="Groom's Parents" value={invite.groom_of} onChange={(v) => onChangeInvite((p) => ({ ...p, groom_of: v }))} />
            <InputRow label="Wedding Date *" type="date" value={invite.date} onChange={(v) => onChangeInvite((p) => ({ ...p, date: v }))} />
            <InputRow label="Wedding Time" value={invite.time} placeholder="7:30 PM" onChange={(v) => onChangeInvite((p) => ({ ...p, time: v }))} />
            <InputRow label="Marriage Hall / Venue Name *" value={invite.venue} onChange={(v) => onChangeInvite((p) => ({ ...p, venue: v }))} />
            <InputRow label="Google Maps Link" value={invite.maps} placeholder="https://maps.google.com/..." onChange={(v) => onChangeInvite((p) => ({ ...p, maps: v }))} />
          </div>
          <InputRow label="Complete Address" value={invite.address} onChange={(v) => onChangeInvite((p) => ({ ...p, address: v }))} />

          <div className="p-4 rounded-2xl border border-[#7dd3fc]/32 bg-[#071a47]/65 backdrop-blur-md shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                Personalized Invitation Text (Editable)
              </p>
              <button
                type="button"
                disabled={generatingCopy}
                onClick={() => void handleGenerateCopy()}
                className="px-3.5 py-1.5 rounded-xl glass-holo-active hover:brightness-110 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {generatingCopy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#e0f2fe]" />}
                {generatingCopy ? 'Generating...' : 'Generate AI Invitation Text'}
              </button>
            </div>
            <InputRow label="Welcome Heading" value={invite.welcomeTitle || ''} onChange={(v) => onChangeInvite((p) => ({ ...p, welcomeTitle: v }))} />
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1">Invitation Message</span>
              <textarea rows={2} value={invite.message} onChange={(e) => onChangeInvite((p) => ({ ...p, message: e.target.value }))} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1">Wedding Story</span>
              <textarea rows={2} value={invite.weddingStory || ''} onChange={(e) => onChangeInvite((p) => ({ ...p, weddingStory: e.target.value }))} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
            </label>
            <InputRow label="Family Message" value={invite.familyMessage || ''} onChange={(v) => onChangeInvite((p) => ({ ...p, familyMessage: v }))} />
            <InputRow label="Closing Thank You Message" value={invite.closingMessage || ''} onChange={(v) => onChangeInvite((p) => ({ ...p, closingMessage: v }))} />
          </div>
        </div>
      )}

      {/* STEP 4: Customizable Events / Functions */}
      {step === 'events' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#cfe7ff]/85">
              Rename, reorder, remove, or add ceremonies for your wedding.
            </p>
            <button
              type="button"
              onClick={() =>
                onChangeInvite((prev) => ({
                  ...prev,
                  events: [
                    ...(prev.events || []),
                    { name: 'New Ceremony', date: prev.date, time: '7:00 PM', subtitle: '' },
                  ],
                }))
              }
              className="px-3.5 py-1.5 rounded-xl glass-holo-active text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>
          {(invite.events || []).map((ev, idx) => (
            <div
              key={idx}
              className="p-3 rounded-2xl bg-[#071a47]/68 border border-[#7dd3fc]/28 backdrop-blur-md shadow-sm space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  value={ev.name}
                  onChange={(e) => updateEvent(idx, { name: e.target.value })}
                  placeholder="Event name"
                  className="glass-input flex-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
                />
                <button type="button" onClick={() => moveEvent(idx, -1)} className="p-1.5 rounded-lg bg-[#0d2a69] hover:bg-[#153c8f] text-[#e0f2fe] cursor-pointer" aria-label="Move up"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => moveEvent(idx, 1)} className="p-1.5 rounded-lg bg-[#0d2a69] hover:bg-[#153c8f] text-[#e0f2fe] cursor-pointer" aria-label="Move down"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeInvite((prev) => ({
                      ...prev,
                      events: (prev.events || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-1.5 rounded-lg text-[#fca5a5] hover:bg-[#3f1622] cursor-pointer"
                  aria-label="Delete event"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input value={ev.date} onChange={(e) => updateEvent(idx, { date: e.target.value })} placeholder="Date" className="glass-input rounded-xl px-2.5 py-1.5 text-[11px]" />
                <input value={ev.time} onChange={(e) => updateEvent(idx, { time: e.target.value })} placeholder="Time" className="glass-input rounded-xl px-2.5 py-1.5 text-[11px]" />
                <input value={ev.subtitle || ''} onChange={(e) => updateEvent(idx, { subtitle: e.target.value })} placeholder="Location / note" className="glass-input rounded-xl px-2.5 py-1.5 text-[11px]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 5: Demo Side-by-Side with Pay ₹499 */}
      {step === 'review' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#7dd3fc]/42 bg-gradient-to-br from-[#0b2764]/80 via-[#071b4a]/82 to-[#0e2d72]/78 backdrop-blur-md p-5 space-y-2.5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
              Ready to Preview &amp; Book · ₹499
            </p>
            <h3 className="font-display text-3xl font-semibold text-white">
              {invite.bride || 'Your Wedding'} {invite.groom ? `& ${invite.groom}` : ''}
            </h3>
            <p className="text-xs text-[#dbeafe]/90 leading-relaxed">
              Your complete 3D wedding invitation website is ready! Click <strong>Demo</strong> below to see exactly how it will look before paying.
              <br />
              <span className="text-[#93d7ff] font-medium">
                Aapki poori website is tarah dikhegi — pehle <strong>Demo</strong> button par click karke dekhein, phir payment karein. Payment ke baad 1–2 din mein aapko Chats aur Orders mein final link mil jayega!
              </span>
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
              Your 10-Digit WhatsApp Number *
            </label>
            <input
              type="tel"
              inputMode="tel"
              placeholder="e.g. 9876543210"
              value={customerWhatsapp}
              onChange={(e) => onWhatsappChange(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpen3DPreview}
              className="py-3.5 px-4 rounded-xl glass-holo-btn-secondary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#93d7ff]" />
              Demo (See Your Website)
            </button>
            <button
              type="button"
              disabled={paying}
              onClick={onProceedToPay}
              className="py-3.5 px-4 rounded-xl glass-holo-active hover:brightness-110 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <QrCode className="w-4 h-4 text-white" />
              {paying ? 'Opening Payment...' : 'Pay ₹499 & Book'}
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="pt-3 border-t border-[#7dd3fc]/24 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setStep(STEPS_3D[Math.max(0, currentIdx - 1)].key)}
          className="px-4 py-2 rounded-xl glass-holo-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
        {currentIdx < STEPS_3D.length - 1 && (
          <button
            type="button"
            onClick={() => setStep(STEPS_3D[currentIdx + 1].key)}
            className="px-5 py-2 rounded-xl glass-holo-active text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Next Step
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

const InputRow: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}> = ({ label, value, onChange, type = 'text', placeholder }) => (
  <label className="block">
    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1">
      {label}
    </span>
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="glass-input w-full rounded-xl px-3 py-2 text-xs"
    />
  </label>
);
