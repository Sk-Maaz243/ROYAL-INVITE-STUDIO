import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Box,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Copy,
  CreditCard,
  Crown,
  Droplets,
  ExternalLink,
  Eye,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  Languages,
  Loader2,
  Lock,
  Maximize2,
  Menu,
  MessageSquare,
  Moon,
  Music,
  Package,
  Palette,
  PenTool,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Upload,
  User,
  Utensils,
  Wand2,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  BISMILLAH_ARABIC,
  BISMILLAH_ENGLISH,
  buildCategoryDemoInvite,
  BUILTIN_SONGS,
  CATEGORY_DEMO_PAIRS,
  CREATOR_AUTHOR,
  CREATOR_SIGNATURE,
  DEFAULT_SONG_URL,
  DEMO_INVITE,
  EVENT_CATEGORIES,
  getCategoryMeta,
  getCategorySampleInvite,
  getDefaultSongForTheme,
  HINDU_MANTRA_ENGLISH,
  HINDU_MANTRA_SANSKRIT,
  LANGUAGE_PRESETS,
  OWNER_GPAY_QR_IMAGE,
  resolveThemeKey,
  STUDIO_WHATSAPP_NUMBER,
  THEME_LIST,
  THEMES,
  UNIVERSAL_GREETING_SUBTITLE,
  UNIVERSAL_GREETING_TITLE,
  type CategoryDemoCard,
  type EventCategory,
  type GreetingStyle,
  type InviteData,
  type LangCode,
  type ThemeKey,
} from '../types/invite';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { AccountPanel } from './AccountPanel';
import { InvitationView } from './InvitationView';
import { OwnerDashboard } from './OwnerDashboard';
import { SecureScreenshotImg } from './SecureScreenshotImg';
import { StudioAssistant } from './StudioAssistant';
import { SupportChatsPanel } from './SupportChatsPanel';
import { Cinematic3DInvite } from './Cinematic3DInvite';

const Interactive3DInviteModel = lazy(() => import('./Interactive3DInviteModel'));
import { Dream3DWizard } from './Dream3DWizard';
import { AIDetailCardScanner } from './AIDetailCardScanner';
import {
  build3DDemoInvite,
  CINEMATIC_3D_PRESETS,
  type Scene3DPresetId,
} from '../types/cinematic3d';
import { getPresetCinemaVisual } from '../lib/cinematicAssets';
import { getDream3DTheme } from './dream3d/designThemes';
import { SapphireHoloBackdrop } from './SapphireHoloBackdrop';
import { CustomGuideVideoModal } from './CustomGuideVideoModal';
import { YearRoundToolsPanel } from './YearRoundToolsPanel';

interface StudioBuilderProps {
  initialInvite?: InviteData;
  editingSlug?: string;
  editingKey?: string;
  adminMode?: boolean;
  onOpenDemo?: (theme: ThemeKey) => void;
}

type AppSection = 'home' | 'demos' | 'customize' | 'account' | 'chats' | 'owner';
type WizardStep = 'details' | 'events' | 'media' | 'lang' | 'pay';
type DemoFilter = 'all' | '3d' | 'weddings' | Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>;
type WeddingStyleFilter = 'all' | 'nikah' | 'hindu';

const DRAFT_STORAGE_KEY = 'ris_custom_draft_v1';
const PAYMENT_DRAFT_STORAGE_KEY = 'ris_payment_draft_v1';

const WIZARD_STEPS: { key: WizardStep; shortLabel: string; title: string; icon: React.ReactNode }[] = [
  { key: 'details', shortLabel: 'Details', title: '1. Event Details & Venue', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { key: 'events', shortLabel: 'Events', title: '2. Programme Schedule', icon: <Calendar className="w-3.5 h-3.5" /> },
  { key: 'media', shortLabel: 'Media', title: '3. Song & Guest Info', icon: <Music className="w-3.5 h-3.5" /> },
  { key: 'lang', shortLabel: 'Lang', title: '4. Extra Languages', icon: <Languages className="w-3.5 h-3.5" /> },
  { key: 'pay', shortLabel: 'Pay', title: '5. Review & Pay ₹499', icon: <CreditCard className="w-3.5 h-3.5" /> },
];

const DEMO_NAV_ITEMS: { key: DemoFilter; label: string; anchorId: string }[] = [
  { key: 'all', label: 'All Demos', anchorId: 'demo-top' },
  { key: '3d', label: '3D Cinematic (10)', anchorId: 'demo-3d' },
  { key: 'shop-opening', label: 'Shop Opening', anchorId: 'demo-shop-opening' },
  { key: 'blood-donation', label: 'Blood Donation', anchorId: 'demo-blood-donation' },
  { key: 'house-opening', label: 'House Opening', anchorId: 'demo-house-opening' },
  { key: 'baby-born', label: 'Baby Born', anchorId: 'demo-baby-born' },
  { key: 'muslim-festival', label: 'Eid & Festive', anchorId: 'demo-muslim-festival' },
  { key: 'hindu-festival', label: 'Diwali & Lights', anchorId: 'demo-hindu-festival' },
  { key: 'dawat', label: 'Dawat', anchorId: 'demo-dawat' },
  { key: 'celebration', label: 'Birthday', anchorId: 'demo-celebration' },
  { key: 'weddings', label: 'Weddings (24)', anchorId: 'demo-weddings' },
];

const OCCASION_SECTION_ORDER: Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>[] = [
  'shop-opening',
  'blood-donation',
  'house-opening',
  'baby-born',
  'muslim-festival',
  'hindu-festival',
  'dawat',
  'celebration',
];

const CATEGORY_ACCENT_STYLES: Record<EventCategory, string> = {
  'wedding-nikah': 'from-[#0284c7]/65 to-[#0b2764]/65 text-[#bae6fd] border-[#7dd3fc]/50',
  'wedding-hindu': 'from-[#7c3aed]/60 to-[#1e2a78]/65 text-[#e9d5ff] border-[#c4b5fd]/50',
  'shop-opening': 'from-[#f59e0b]/60 via-[#0284c7]/55 to-[#0b2256]/70 text-[#fef08a] border-[#fcd34d]/55',
  'muslim-festival': 'from-[#0ea5e9]/65 to-[#0a235e]/65 text-[#bae6fd] border-[#7dd3fc]/55',
  'hindu-festival': 'from-[#d97706]/60 to-[#1e2c7a]/65 text-[#fde68a] border-[#fcd34d]/50',
  dawat: 'from-[#b45309]/55 to-[#0c2668]/65 text-[#fef08a] border-[#fbbf24]/45',
  'baby-born': 'from-[#0ea5e9]/55 via-[#ec4899]/45 to-[#0b245e]/65 text-[#f5d0fe] border-[#f9a8d4]/55',
  'house-opening': 'from-[#14b8a6]/60 to-[#0a2e68]/65 text-[#99f6e4] border-[#5eead4]/55',
  'blood-donation': 'from-[#e11d48]/60 to-[#172554]/70 text-[#fecdd3] border-[#fda4af]/55',
  celebration: 'from-[#9333ea]/60 via-[#0284c7]/50 to-[#121e58]/65 text-[#e9d5ff] border-[#c084fc]/55',
};

interface PublishedResult {
  slug: string;
  url: string;
  editUrl: string;
  editKey: string;
  priceInr: number;
  neverExpires: boolean;
  createdBy: string;
}

interface QrCheckoutOrder {
  orderId: string;
  mode: 'upi_manual';
  keyId?: string;
  amount: number;
  amountInr: number;
  currency: string;
  receipt: string;
  orderToken: string;
  qrImageUrl?: string;
  qrDataUrl?: string;
  gpayQrImage?: string;
  upiMerchantName?: string;
  ownerNotifyUrl?: string;
  customerWhatsapp?: string;
}

interface SavedDraft {
  invite: InviteData;
  activeStep: WizardStep;
  savedSteps: WizardStep[];
  customerWhatsapp: string;
  updatedAt: number;
}

interface SavedPaymentDraft {
  qrOrder: QrCheckoutOrder;
  utrInput: string;
  uploadedScreenshotUrl: string;
  uploadedScreenshotName: string;
  updatedAt: number;
}

function readSavedPaymentDraft(): SavedPaymentDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PAYMENT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPaymentDraft>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.qrOrder ||
      !parsed.qrOrder.orderId ||
      !parsed.qrOrder.orderToken
    ) {
      return null;
    }
    return {
      qrOrder: parsed.qrOrder as QrCheckoutOrder,
      utrInput: typeof parsed.utrInput === 'string' ? parsed.utrInput : '',
      uploadedScreenshotUrl:
        typeof parsed.uploadedScreenshotUrl === 'string'
          ? parsed.uploadedScreenshotUrl
          : '',
      uploadedScreenshotName:
        typeof parsed.uploadedScreenshotName === 'string'
          ? parsed.uploadedScreenshotName
          : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function readSavedDraft(): SavedDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    if (!parsed || typeof parsed !== 'object' || !parsed.invite || typeof parsed.invite !== 'object') {
      return null;
    }
    const validSteps: WizardStep[] = ['details', 'events', 'media', 'lang', 'pay'];
    const activeStep: WizardStep = validSteps.includes(parsed.activeStep as WizardStep)
      ? (parsed.activeStep as WizardStep)
      : 'details';
    const savedSteps = Array.isArray(parsed.savedSteps)
      ? parsed.savedSteps.filter((s): s is WizardStep => validSteps.includes(s as WizardStep))
      : [];
    return {
      invite: parsed.invite as InviteData,
      activeStep,
      savedSteps,
      customerWhatsapp: typeof parsed.customerWhatsapp === 'string' ? parsed.customerWhatsapp : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function categoryIcon(cat: EventCategory) {
  switch (cat) {
    case 'wedding-nikah':
      return <Heart className="w-5 h-5" />;
    case 'wedding-hindu':
      return <Sun className="w-5 h-5" />;
    case 'muslim-festival':
      return <Moon className="w-5 h-5" />;
    case 'hindu-festival':
      return <Sparkles className="w-5 h-5" />;
    case 'dawat':
      return <Utensils className="w-5 h-5" />;
    case 'baby-born':
      return <Baby className="w-5 h-5" />;
    case 'house-opening':
      return <Home className="w-5 h-5" />;
    case 'shop-opening':
      return <Store className="w-5 h-5" />;
    case 'blood-donation':
      return <Droplets className="w-5 h-5" />;
    case 'celebration':
    default:
      return <Gift className="w-5 h-5" />;
  }
}

function createFreshInvite(): InviteData {
  return {
    ...DEMO_INVITE,
    eventCategory: 'wedding-nikah',
    greetingStyle: 'universal',
    backgroundMode: 'demo',
    customBackgroundUrl: '',
    musicMode: 'demo',
    musicLabel: getDefaultSongForTheme(DEMO_INVITE.theme).label,
  };
}

export const StudioBuilder: React.FC<StudioBuilderProps> = ({
  initialInvite,
  editingSlug,
  editingKey,
  adminMode = false,
  onOpenDemo,
}) => {
  const {
    user,
    isOwner,
    authError,
    clearAuthError,
    loginWithGoogle,
    openLoginModal,
    getToken,
    registerWorkspaceHandler,
  } = useAuth();

  const initialDraftRef = useRef<SavedDraft | null>(
    !initialInvite && !editingSlug ? readSavedDraft() : null,
  );
  const initialPaymentDraftRef = useRef<SavedPaymentDraft | null>(
    !initialInvite && !editingSlug ? readSavedPaymentDraft() : null,
  );

  const [section, setSection] = useState<AppSection>(() => {
    if (editingSlug) return 'customize';
    if (adminMode) return 'owner';
    return 'home';
  });

  const [invite, setInvite] = useState<InviteData>(() => {
    if (initialInvite) {
      const resolved = resolveThemeKey(initialInvite.theme);
      return {
        ...initialInvite,
        theme: resolved,
        greetingStyle: initialInvite.greetingStyle || 'universal',
        eventCategory:
          initialInvite.eventCategory ||
          (initialInvite.tradition === 'hindu' ? 'wedding-hindu' : 'wedding-nikah'),
        backgroundMode: initialInvite.backgroundMode || 'demo',
        musicMode: initialInvite.musicMode || 'demo',
        programmeStyle:
          initialInvite.programmeStyle || THEMES[resolved].programmeStyle,
        languages: initialInvite.languages?.length
          ? initialInvite.languages
          : initialInvite.tradition === 'hindu'
            ? ['en', 'hi']
            : ['en', 'ur'],
      };
    }
    if (initialDraftRef.current) {
      const d = initialDraftRef.current.invite;
      const resolved = resolveThemeKey(d.theme);
      return {
        ...createFreshInvite(),
        ...d,
        theme: resolved,
      };
    }
    return createFreshInvite();
  });

  const [activeStep, setActiveStep] = useState<WizardStep>(
    initialDraftRef.current?.activeStep || 'details',
  );
  const [savedSteps, setSavedSteps] = useState<WizardStep[]>(
    initialDraftRef.current?.savedSteps || [],
  );
  const [draftResumed, setDraftResumed] = useState<boolean>(
    Boolean(initialDraftRef.current),
  );
  const [saveToast, setSaveToast] = useState('');

  const [demoFilter, setDemoFilter] = useState<DemoFilter>('all');
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'classic' | '3d'>(() =>
    initialInvite?.is3D ? '3d' : 'classic',
  );
  const [customGuideOpen, setCustomGuideOpen] = useState(false);
  const [weddingFilter, setWeddingFilter] = useState<WeddingStyleFilter>('all');
  const [replayKey, setReplayKey] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenInvite, setFullscreenInvite] = useState<InviteData | null>(null);
  const [fullscreenIsDemo, setFullscreenIsDemo] = useState(false);
  const [fullscreenIs3D, setFullscreenIs3D] = useState(false);
  const [fullscreen3DPreset, setFullscreen3DPreset] = useState<Scene3DPresetId | null>(null);
  const [fullscreenReplayKey, setFullscreenReplayKey] = useState(0);
  const [unreadInboxCount, setUnreadInboxCount] = useState(0);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);
  const [isOffline, setIsOffline] = useState(
    () => (typeof navigator !== 'undefined' ? !navigator.onLine : false),
  );

  // Live unread badge count for the top-level Chats tab
  useEffect(() => {
    if (!user?.uid) {
      setUnreadChatsCount(0);
      return;
    }
    if (isOwner) {
      const q = query(collection(db, 'supportChats'), limit(50));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const total = snap.docs.reduce((sum, d) => {
            const val = Number((d.data() as { unreadForAdmin?: number }).unreadForAdmin ?? 0);
            return sum + (Number.isFinite(val) && val > 0 ? val : 0);
          }, 0);
          setUnreadChatsCount(total);
        },
        () => {
          // non-fatal for badge
        },
      );
      return () => unsub();
    }
    const unsub = onSnapshot(
      doc(db, 'supportChats', user.uid),
      (snap) => {
        if (!snap.exists()) {
          setUnreadChatsCount(0);
          return;
        }
        const val = Number((snap.data() as { unreadForCustomer?: number }).unreadForCustomer ?? 0);
        setUnreadChatsCount(Number.isFinite(val) && val > 0 ? val : 0);
      },
      () => {
        setUnreadChatsCount(0);
      },
    );
    return () => unsub();
  }, [user?.uid, isOwner]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!fullscreenOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreenOpen]);

  // Upload states
  const [bgUploading, setBgUploading] = useState(false);
  const [bgUploadError, setBgUploadError] = useState('');
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioUploadError, setAudioUploadError] = useState('');

  // Checkout / Order proof states (with full autosave across reloads & logins)
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [customerWhatsapp, setCustomerWhatsapp] = useState(
    initialDraftRef.current?.customerWhatsapp || '',
  );
  const [qrOrder, setQrOrder] = useState<QrCheckoutOrder | null>(
    initialPaymentDraftRef.current?.qrOrder || null,
  );
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [utrInput, setUtrInput] = useState(
    initialPaymentDraftRef.current?.utrInput || '',
  );
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [uploadedScreenshotUrl, setUploadedScreenshotUrl] = useState(
    initialPaymentDraftRef.current?.uploadedScreenshotUrl || '',
  );
  const [uploadedScreenshotName, setUploadedScreenshotName] = useState(
    initialPaymentDraftRef.current?.uploadedScreenshotName || '',
  );
  const [screenshotUploading, setScreenshotUploading] = useState(false);
  const [draftBearerToken, setDraftBearerToken] = useState('');
  const [proofSubmitting, setProofSubmitting] = useState(false);
  const [proofSubmitted, setProofSubmitted] = useState(false);
  const [proofError, setProofError] = useState('');

  useEffect(() => {
    if (!user) {
      setDraftBearerToken('');
      return;
    }
    let cancelled = false;
    getToken().then((t) => {
      if (!cancelled && t) setDraftBearerToken(t);
    });
    return () => {
      cancelled = true;
    };
  }, [user, getToken]);

  // Admin & Publish states
  const [adminToken, setAdminToken] = useState('');
  const [adminRefreshTick, setAdminRefreshTick] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [published, setPublished] = useState<PublishedResult | null>(null);
  const [copiedWhich, setCopiedWhich] = useState<'guest' | 'edit' | 'demo' | null>(null);

  // Draft cloud-sync state
  const [draftSyncState, setDraftSyncState] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');
  const lastCloudDraftHashRef = useRef<string>('');
  const draftRestoredUidRef = useRef<string>('');
  const skipNextCloudSaveRef = useRef<boolean>(false);

  // Restore latest cloud draft automatically upon login (never creates a submitted order)
  useEffect(() => {
    if (editingSlug || !user?.uid) {
      draftRestoredUidRef.current = '';
      return;
    }
    if (draftRestoredUidRef.current === user.uid) return;
    draftRestoredUidRef.current = user.uid;

    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid, 'drafts', 'current'));
        if (cancelled || !snap.exists()) return;
        const data = snap.data() as {
          inviteJson?: string;
          activeStep?: string;
          savedSteps?: unknown;
          customerWhatsapp?: string;
          paymentDraftJson?: string;
          clientUpdatedAt?: number;
        };
        if (typeof data.inviteJson !== 'string') return;
        const parsedInvite = JSON.parse(data.inviteJson) as InviteData;
        if (!parsedInvite || typeof parsedInvite !== 'object') return;

        const localUpdatedAt = readSavedDraft()?.updatedAt ?? 0;
        const cloudUpdatedAt =
          typeof data.clientUpdatedAt === 'number' ? data.clientUpdatedAt : 0;

        if (cloudUpdatedAt > localUpdatedAt || !initialDraftRef.current) {
          const validSteps: WizardStep[] = ['details', 'events', 'media', 'lang', 'pay'];
          const nextStep: WizardStep = validSteps.includes(data.activeStep as WizardStep)
            ? (data.activeStep as WizardStep)
            : 'details';
          const nextSaved = Array.isArray(data.savedSteps)
            ? data.savedSteps.filter((s): s is WizardStep =>
                validSteps.includes(s as WizardStep),
              )
            : [];
          const resolved = resolveThemeKey(parsedInvite.theme);
          skipNextCloudSaveRef.current = true;
          setInvite({ ...createFreshInvite(), ...parsedInvite, theme: resolved });
          setActiveStep(nextStep);
          setSavedSteps(nextSaved);
          if (typeof data.customerWhatsapp === 'string') {
            setCustomerWhatsapp(data.customerWhatsapp);
          }
          setDraftResumed(true);
          lastCloudDraftHashRef.current = data.inviteJson;
          setDraftSyncState('saved');
          showToast('Latest saved draft restored');
        }

        // Restore incomplete payment draft (QR order + entered UTR + uploaded screenshot ref) without submitting!
        if (typeof data.paymentDraftJson === 'string' && data.paymentDraftJson.trim()) {
          try {
            const parsedPay = JSON.parse(data.paymentDraftJson) as Partial<SavedPaymentDraft>;
            const localPayTs = readSavedPaymentDraft()?.updatedAt ?? 0;
            const cloudPayTs = typeof parsedPay.updatedAt === 'number' ? parsedPay.updatedAt : 0;
            if (
              parsedPay?.qrOrder?.orderId &&
              parsedPay.qrOrder.orderToken &&
              (cloudPayTs >= localPayTs || !initialPaymentDraftRef.current)
            ) {
              setQrOrder(parsedPay.qrOrder as QrCheckoutOrder);
              setUtrInput(typeof parsedPay.utrInput === 'string' ? parsedPay.utrInput : '');
              setUploadedScreenshotUrl(
                typeof parsedPay.uploadedScreenshotUrl === 'string'
                  ? parsedPay.uploadedScreenshotUrl
                  : '',
              );
              setUploadedScreenshotName(
                typeof parsedPay.uploadedScreenshotName === 'string'
                  ? parsedPay.uploadedScreenshotName
                  : '',
              );
            }
          } catch {
            // ignore malformed payment draft
          }
        }
      } catch {
        // Fallback smoothly to localStorage draft if offline/unreachable
        if (!cancelled) setDraftSyncState('local');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.uid, editingSlug]);

  // Persist payment draft immediately to localStorage + debounced backend draft sync (NEVER submits the order!)
  useEffect(() => {
    if (editingSlug || proofSubmitted) return;
    if (!qrOrder) return;
    const payDraft: SavedPaymentDraft = {
      qrOrder,
      utrInput,
      uploadedScreenshotUrl,
      uploadedScreenshotName,
      updatedAt: Date.now(),
    };
    try {
      window.localStorage.setItem(PAYMENT_DRAFT_STORAGE_KEY, JSON.stringify(payDraft));
    } catch {
      // ignore storage quota errors
    }

    if (isOffline) return;
    const timer = window.setTimeout(async () => {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (user) {
          const tok = await getToken();
          if (tok) headers.Authorization = `Bearer ${tok}`;
        }
        await fetch('/api/checkout/save-draft-progress', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            orderId: qrOrder.orderId,
            orderToken: qrOrder.orderToken,
            utrNumber: utrInput.trim().replace(/\s+/g, '').toUpperCase(),
            screenshotUrl: uploadedScreenshotUrl || undefined,
            screenshotName: uploadedScreenshotName || undefined,
          }),
        });
      } catch {
        // localStorage + Firestore still retain draft
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    qrOrder,
    utrInput,
    uploadedScreenshotUrl,
    uploadedScreenshotName,
    proofSubmitted,
    editingSlug,
    isOffline,
    user,
    getToken,
  ]);

  // Persist wizard draft automatically (localStorage immediately + debounced Firestore cloud sync)
  useEffect(() => {
    if (editingSlug) return;
    const nowTs = Date.now();
    try {
      const payload: SavedDraft = {
        invite,
        activeStep,
        savedSteps,
        customerWhatsapp,
        updatedAt: nowTs,
      };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }

    if (!user?.uid || isOffline) {
      setDraftSyncState('local');
      return;
    }

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const inviteJson = JSON.stringify(invite);
    if (inviteJson.length > 44000) {
      setDraftSyncState('local');
      return;
    }
    const paymentDraftJson =
      qrOrder && !proofSubmitted
        ? JSON.stringify({
            qrOrder,
            utrInput,
            uploadedScreenshotUrl,
            uploadedScreenshotName,
            updatedAt: nowTs,
          })
        : '';
    const safePayJson = paymentDraftJson.length <= 3900 ? paymentDraftJson : '';

    const fingerprint = `${inviteJson}|${activeStep}|${savedSteps.join(',')}|${customerWhatsapp}|${safePayJson}`;
    if (fingerprint === lastCloudDraftHashRef.current) return;

    setDraftSyncState('saving');
    const timer = window.setTimeout(async () => {
      try {
        const draftDoc: Record<string, unknown> = {
          ownerUid: user.uid,
          inviteJson,
          activeStep,
          savedSteps: savedSteps.slice(0, 5),
          customerWhatsapp: customerWhatsapp.slice(0, 20),
          clientUpdatedAt: Date.now(),
          updatedAt: serverTimestamp(),
        };
        if (safePayJson) {
          draftDoc.paymentDraftJson = safePayJson;
        }
        await setDoc(doc(db, 'users', user.uid, 'drafts', 'current'), draftDoc);
        lastCloudDraftHashRef.current = fingerprint;
        setDraftSyncState('saved');
      } catch {
        setDraftSyncState('local');
      }
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [
    invite,
    activeStep,
    savedSteps,
    customerWhatsapp,
    qrOrder,
    utrInput,
    uploadedScreenshotUrl,
    uploadedScreenshotName,
    proofSubmitted,
    editingSlug,
    user?.uid,
    isOffline,
  ]);

  useEffect(() => {
    registerWorkspaceHandler((choice) => {
      if (choice === 'owner') setSection('owner');
      else setSection('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    return () => registerWorkspaceHandler(undefined);
  }, [registerWorkspaceHandler]);

  const selectedTheme = THEMES[resolveThemeKey(invite.theme)] || THEMES.emerald;
  const activeCategory: EventCategory =
    invite.eventCategory ||
    (invite.tradition === 'hindu' ? 'wedding-hindu' : 'wedding-nikah');
  const categoryMeta = getCategoryMeta(activeCategory);
  const greetingStyle: GreetingStyle = invite.greetingStyle || 'universal';
  const isWeddingCategory =
    activeCategory === 'wedding-nikah' || activeCategory === 'wedding-hindu';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const liveDemoUrl = `${origin}/demo/${invite.theme}`;

  const filteredWeddingThemes = useMemo(() => {
    if (weddingFilter === 'all') return THEME_LIST;
    return THEME_LIST.filter((t) => t.tradition === weddingFilter);
  }, [weddingFilter]);

  const activeLangPresetId = useMemo(() => {
    const langs = invite.languages || ['en'];
    const hasHi = langs.includes('hi');
    const hasUr = langs.includes('ur');
    if (hasHi && hasUr) return 'all-3';
    if (hasHi) return 'en-hi';
    if (hasUr) return 'en-ur';
    return 'en-only';
  }, [invite.languages]);

  const currentStepIdx = WIZARD_STEPS.findIndex((s) => s.key === activeStep);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => setSaveToast(''), 2200);
  };

  const goSection = (next: AppSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (next === 'customize' && !editingSlug) {
      let hideGuide = false;
      try {
        hideGuide = localStorage.getItem('sk_hide_custom_guide_video') === '1';
      } catch {
        hideGuide = false;
      }
      if (!hideGuide) {
        setCustomGuideOpen(true);
      }
    }
  };

  const jumpToDemoSection = (filter: DemoFilter, anchorId?: string) => {
    setDemoFilter(filter);
    setDemoMenuOpen(false);
    setSection('demos');
    window.setTimeout(() => {
      if (anchorId && anchorId !== 'demo-top') {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const updateField = <K extends keyof InviteData>(
    field: K,
    value: InviteData[K],
  ) => {
    setInvite((prev) => ({ ...prev, [field]: value }));
  };

  const handleChooseCategoryInWizard = (cat: EventCategory) => {
    const sample = getCategorySampleInvite(cat);
    setInvite({ ...sample, greetingStyle: 'universal' });
    setReplayKey((k) => k + 1);
    setActiveStep('details');
    setSavedSteps([]);
    setDraftResumed(false);
    showToast(`${getCategoryMeta(cat).label} loaded`);
  };

  const handleResetDraft = () => {
    const fresh = createFreshInvite();
    setInvite(fresh);
    setActiveStep('details');
    setSavedSteps([]);
    setCustomerWhatsapp('');
    setDraftResumed(false);
    setErrorMsg('');
    lastCloudDraftHashRef.current = '';
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (user?.uid) {
      void deleteDoc(doc(db, 'users', user.uid, 'drafts', 'current')).catch(() => {});
    }
    showToast('Fresh invitation started');
  };

  const handleSaveAndNext = () => {
    setErrorMsg('');
    if (activeStep === 'details') {
      if (!invite.bride.trim() || !invite.date.trim() || !invite.venue.trim()) {
        setErrorMsg('Please fill Title / Name, Event Date, and Venue before saving.');
        return;
      }
    }
    setSavedSteps((prev) => (prev.includes(activeStep) ? prev : [...prev, activeStep]));
    const nextStep = WIZARD_STEPS[currentStepIdx + 1]?.key;
    if (nextStep) {
      setActiveStep(nextStep);
      showToast(`Saved! Moved to ${WIZARD_STEPS[currentStepIdx + 1].shortLabel}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    const prevStep = WIZARD_STEPS[currentStepIdx - 1]?.key;
    if (prevStep) {
      setActiveStep(prevStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCustomizeCategoryCard = (card: CategoryDemoCard) => {
    const preset = buildCategoryDemoInvite(card);
    setInvite(preset);
    setReplayKey((k) => k + 1);
    setActiveStep('details');
    setSavedSteps([]);
    setDraftResumed(false);
    goSection('customize');
    showToast(`Customizing ${card.title}`);
  };

  const handlePlayCategoryDemo = (card: CategoryDemoCard) => {
    const demoData = buildCategoryDemoInvite(card);
    setFullscreenInvite(demoData);
    setFullscreenIsDemo(true);
    setFullscreenOpen(true);
    setFullscreenReplayKey((k) => k + 1);
  };

  const handleCustomizeTheme = (themeKey: ThemeKey) => {
    const meta = THEMES[themeKey];
    const song = getDefaultSongForTheme(themeKey);
    const nextCat: EventCategory =
      meta.tradition === 'hindu' ? 'wedding-hindu' : 'wedding-nikah';
    setInvite({
      ...getCategorySampleInvite(nextCat, themeKey),
      theme: themeKey,
      tradition: meta.tradition,
      greetingStyle: 'universal',
      programmeStyle: meta.programmeStyle,
      music: song.url,
      musicMode: 'demo',
      musicLabel: song.label,
      backgroundMode: 'demo',
      customBackgroundUrl: '',
    });
    setReplayKey((k) => k + 1);
    setActiveStep('details');
    setSavedSteps([]);
    setDraftResumed(false);
    goSection('customize');
  };

  const handleOpenWeddingDemo = (themeKey: ThemeKey) => {
    if (onOpenDemo) {
      onOpenDemo(themeKey);
      return;
    }
    const meta = THEMES[themeKey];
    const demoData: InviteData = {
      ...getCategorySampleInvite(meta.tradition === 'hindu' ? 'wedding-hindu' : 'wedding-nikah', themeKey),
      theme: themeKey,
      tradition: meta.tradition,
      music: getDefaultSongForTheme(themeKey).url,
    };
    setFullscreenInvite(demoData);
    setFullscreenIsDemo(true);
    setFullscreenOpen(true);
    setFullscreenReplayKey((k) => k + 1);
  };

  const handleGreetingSelect = (style: GreetingStyle) => {
    setInvite((prev) => ({
      ...prev,
      greetingStyle: style,
      tradition: style === 'sanskrit' ? 'hindu' : style === 'arabic' ? 'nikah' : prev.tradition,
    }));
  };

  const applyLanguagePreset = (langs: LangCode[]) => {
    updateField('languages', langs);
  };

  const updateEvent = (
    idx: number,
    key: 'name' | 'name_ur' | 'name_hi' | 'date' | 'time' | 'subtitle',
    value: string,
  ) => {
    setInvite((prev) => {
      const next = [...prev.events];
      next[idx] = { ...next[idx], [key]: value };
      return { ...prev, events: next };
    });
  };

  const addEvent = () => {
    if (invite.events.length >= 6) return;
    setInvite((prev) => ({
      ...prev,
      events: [
        ...prev.events,
        {
          name: isWeddingCategory ? 'Reception Dinner' : 'Main Gathering',
          name_ur: 'استقبالیہ',
          name_hi: 'प्रीतिभोज',
          date: prev.date,
          time: '19:30',
          subtitle: 'Warm celebration with family & friends',
          ritual: 'reception',
        },
      ],
    }));
  };

  const removeEvent = (idx: number) => {
    setInvite((prev) => ({
      ...prev,
      events: prev.events.filter((_, i) => i !== idx),
    }));
  };

  const handleBackgroundPhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setBgUploadError('');
    if (file.size > 5 * 1024 * 1024) {
      setBgUploadError('Please select an image smaller than 5 MB.');
      return;
    }
    setBgUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch('/api/uploads/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Could not upload photo.');
      }
      setInvite((prev) => ({
        ...prev,
        backgroundMode: 'custom',
        customBackgroundUrl: json.url,
      }));
    } catch (err) {
      setBgUploadError(
        err instanceof Error ? err.message : 'Unable to upload background photo.',
      );
    } finally {
      setBgUploading(false);
    }
  };

  const handlePrivateSongUpload = async (file: File | undefined) => {
    if (!file) return;
    setAudioUploadError('');
    if (file.size > 10 * 1024 * 1024) {
      setAudioUploadError('Please select an audio file (MP3/M4A/WAV) smaller than 10 MB.');
      return;
    }
    setAudioUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch('/api/uploads/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Could not upload song.');
      }
      setInvite((prev) => ({
        ...prev,
        music: json.url!,
        musicMode: 'upload',
        musicLabel: file.name.slice(0, 60),
      }));
    } catch (err) {
      setAudioUploadError(
        err instanceof Error ? err.message : 'Unable to upload private song.',
      );
    } finally {
      setAudioUploading(false);
    }
  };

  const handleDiscardPaymentDraft = (silent = false) => {
    setQrOrder(null);
    setQrModalOpen(false);
    setUtrInput('');
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUploadedScreenshotUrl('');
    setUploadedScreenshotName('');
    setProofSubmitted(false);
    setProofError('');
    try {
      window.localStorage.removeItem(PAYMENT_DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (!silent) showToast('Payment draft cleared');
  };

  const handleResumePaymentDraft = () => {
    if (!qrOrder) return;
    setProofError('');
    setProofSubmitted(false);
    setQrModalOpen(true);
  };

  const handleStartOrderCheckout = async () => {
    setErrorMsg('');
    setProofError('');
    setProofSubmitted(false);

    if (!invite.bride || !invite.date || !invite.venue) {
      setErrorMsg('Please complete Step 1 (Title, Date, and Venue) first.');
      setActiveStep('details');
      return;
    }
    const phoneCandidate = (customerWhatsapp || invite.whatsapp || '').replace(
      /\D/g,
      '',
    );
    if (phoneCandidate.length < 10) {
      setErrorMsg('Please enter your 10-digit WhatsApp number before proceeding.');
      return;
    }

    // Resume existing incomplete draft instead of discarding customer's saved UTR/screenshot!
    if (qrOrder) {
      setQrModalOpen(true);
      return;
    }

    setUtrInput('');
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUploadedScreenshotUrl('');
    setUploadedScreenshotName('');

    setPaying(true);
    try {
      const safeInvite: InviteData = {
        ...invite,
        groom: invite.groom || categoryMeta.label,
        eventCategory: activeCategory,
      };
      const createRes = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...safeInvite,
          customerWhatsapp: phoneCandidate,
        }),
      });
      const orderJson = (await createRes.json()) as QrCheckoutOrder & {
        error?: string;
      };
      if (!createRes.ok || !orderJson.orderId || !orderJson.orderToken) {
        throw new Error(
          orderJson.error || 'Could not start payment checkout right now.',
        );
      }
      setQrOrder(orderJson);
      setQrModalOpen(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to open payment QR.',
      );
    } finally {
      setPaying(false);
    }
  };

  const normalizedUtr = utrInput.trim().replace(/\s+/g, '').toUpperCase();
  const isUtrValid = /^[A-Z0-9]{8,30}$/.test(normalizedUtr);

  const hasUploadedScreenshot = Boolean(uploadedScreenshotUrl || screenshotFile);

  const handleScreenshotSelect = async (file: File | undefined) => {
    if (!file) return;
    const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = /\.(jpe?g|png|webp)$/.test(lowerName);
    if (!allowedMime.includes(file.type.toLowerCase()) && !hasValidExt) {
      setProofError('Only JPG, JPEG, PNG, or WebP payment screenshots are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofError('Payment screenshot must be under 5 MB.');
      return;
    }
    setProofError('');
    setScreenshotFile(file);
    setUploadedScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(String(reader.result || ''));
    reader.readAsDataURL(file);

    // Upload immediately to backend draft storage so closing/refreshing keeps the screenshot attached!
    if (user && qrOrder) {
      setScreenshotUploading(true);
      try {
        const idToken = await getToken();
        if (idToken) {
          setDraftBearerToken(idToken);
          const dataUrl = await fileToDataUrl(file);
          const upRes = await fetch('/api/uploads/screenshot', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              dataUrl,
              fileName: file.name,
              orderId: qrOrder.orderId,
              orderToken: qrOrder.orderToken,
            }),
          });
          const upJson = (await upRes.json()) as {
            url?: string;
            originalName?: string;
            error?: string;
          };
          if (upRes.ok && upJson.url) {
            setUploadedScreenshotUrl(upJson.url);
            setUploadedScreenshotName(upJson.originalName || file.name);
          } else if (upJson.error) {
            setProofError(upJson.error);
          }
        }
      } catch {
        // Fallback: will upload during final Submit Order
      } finally {
        setScreenshotUploading(false);
      }
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrOrder) return;
    setProofError('');

    if (!user) {
      setProofError('Please sign in first so we can save your order, chat, and shareable link.');
      return;
    }
    if (!isUtrValid) {
      setProofError('Please enter a valid UTR / UPI reference number (8–30 letters or digits).');
      return;
    }
    if (!screenshotFile && !uploadedScreenshotUrl) {
      setProofError('Payment screenshot upload is mandatory after entering your UTR.');
      return;
    }

    setProofSubmitting(true);
    try {
      const idToken = await getToken();
      if (!idToken) {
        throw new Error('Please sign in again and retry.');
      }

      let finalScreenshotUrl = uploadedScreenshotUrl;
      let finalScreenshotName = uploadedScreenshotName || screenshotFile?.name || 'screenshot';

      if (!finalScreenshotUrl && screenshotFile) {
        const dataUrl = await fileToDataUrl(screenshotFile);
        const upRes = await fetch('/api/uploads/screenshot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            dataUrl,
            fileName: screenshotFile.name,
            orderId: qrOrder.orderId,
            orderToken: qrOrder.orderToken,
          }),
        });
        const upJson = (await upRes.json()) as {
          url?: string;
          originalName?: string;
          error?: string;
        };
        if (!upRes.ok || !upJson.url) {
          throw new Error(upJson.error || 'Could not upload payment screenshot.');
        }
        finalScreenshotUrl = upJson.url;
        finalScreenshotName = upJson.originalName || screenshotFile.name;
        setUploadedScreenshotUrl(finalScreenshotUrl);
        setUploadedScreenshotName(finalScreenshotName);
      }

      const utrRes = await fetch('/api/checkout/submit-utr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          orderId: qrOrder.orderId,
          orderToken: qrOrder.orderToken,
          utrNumber: normalizedUtr,
          screenshotUrl: finalScreenshotUrl,
          screenshotName: finalScreenshotName,
        }),
      });
      const utrJson = (await utrRes.json()) as {
        ok?: boolean;
        utrNumber?: string;
        error?: string;
      };
      if (!utrRes.ok || !utrJson.utrNumber) {
        throw new Error(utrJson.error || 'Could not submit payment proof.');
      }

      const title = isWeddingCategory
        ? `${invite.bride} & ${invite.groom}`
        : `${invite.bride}${invite.groom ? ` — ${invite.groom}` : ''}`;

      const orderDocData: Record<string, unknown> = {
        receipt: qrOrder.receipt,
        ownerUid: user.uid,
        ownerEmail: user.email || '',
        ownerName: (user.displayName || user.email?.split('@')[0] || 'Guest').slice(0, 120),
        customerWhatsapp: (customerWhatsapp || invite.whatsapp || '').replace(/\D/g, '').slice(0, 20),
        utrNumber: utrJson.utrNumber,
        screenshotUrl: finalScreenshotUrl,
        screenshotName: finalScreenshotName.slice(0, 140),
        eventCategory: activeCategory,
        theme: invite.theme,
        title: title.slice(0, 140),
        eventDate: invite.date.slice(0, 20),
        backgroundMode: invite.backgroundMode || 'demo',
        musicMode: invite.musicMode || 'demo',
        musicLabel: (invite.musicLabel || '').slice(0, 120),
        amountInr: qrOrder.amountInr || 499,
        status: 'pending',
        tokenStatus: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (invite.backgroundMode === 'custom' && invite.customBackgroundUrl) {
        orderDocData.backgroundUrl = invite.customBackgroundUrl.slice(0, 300);
      }

      try {
        await setDoc(doc(db, 'orders', qrOrder.orderId), orderDocData);
        await setDoc(
          doc(db, 'users', user.uid, 'notifications', `${qrOrder.orderId}_received`),
          {
            orderId: qrOrder.orderId,
            ownerUid: user.uid,
            type: 'order_received',
            title: `Order Received — ${title.slice(0, 100)}`,
            message:
              'Payment screenshot & UTR received! Verification usually takes 1–2 days. Once confirmed, you will get a message and your shareable invitation link right here.',
            read: false,
            createdAt: serverTimestamp(),
          },
        );
      } catch (fsErr) {
        try {
          handleFirestoreError(fsErr, OperationType.CREATE, `orders/${qrOrder.orderId}`);
        } catch {
          // logged
        }
      }

      setProofSubmitted(true);
      setAdminRefreshTick((t) => t + 1);
      lastCloudDraftHashRef.current = '';
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        window.localStorage.removeItem(PAYMENT_DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      if (user?.uid) {
        void deleteDoc(doc(db, 'users', user.uid, 'drafts', 'current')).catch(() => {});
      }
    } catch (err) {
      setProofError(
        err instanceof Error ? err.message : 'Unable to submit payment proof.',
      );
    } finally {
      setProofSubmitting(false);
    }
  };

  const handleSaveEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlug) {
      if (activeStep !== 'pay') {
        handleSaveAndNext();
      } else {
        await handleStartOrderCheckout();
      }
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/invites/${editingSlug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...invite, editKey: editingKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update invitation.');
      setPublished({
        slug: data.slug,
        url: data.url,
        editUrl: data.editUrl,
        editKey: data.editKey,
        priceInr: data.priceInr ?? 499,
        neverExpires: true,
        createdBy: data.createdBy || CREATOR_SIGNATURE,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const copyText = async (text: string, which: 'guest' | 'edit' | 'demo') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWhich(which);
      window.setTimeout(() => setCopiedWhich(null), 2000);
    } catch {
      setErrorMsg('Copy failed — please copy manually.');
    }
  };

  const musicOption = useMemo(() => {
    if (invite.musicMode === 'off' || !invite.music) return 'off';
    if (invite.musicMode === 'upload') return 'upload';
    const matched = BUILTIN_SONGS.find((s) => s.url === invite.music);
    if (matched) return matched.id;
    return 'custom';
  }, [invite.music, invite.musicMode]);

  const waOrderHref = `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Royal Invite Studio (SK)! I'd like help with my ${categoryMeta.label} digital invitation (${invite.bride}).`,
  )}`;

  const showHindiFields = (invite.languages || []).includes('hi');
  const showUrduFields = (invite.languages || []).includes('ur');

  const navItems: { key: AppSection; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <Home className="w-[18px] h-[18px]" /> },
    { key: 'demos', label: 'Demos', icon: <Clapperboard className="w-[18px] h-[18px]" /> },
    { key: 'customize', label: 'Custom', icon: <Wand2 className="w-[18px] h-[18px]" /> },
    { key: 'account', label: 'Orders', icon: <Package className="w-[18px] h-[18px]" /> },
    { key: 'chats', label: 'Chats', icon: <MessageSquare className="w-[18px] h-[18px]" /> },
  ];

  const visibleOccasions = useMemo(() => {
    if (demoFilter === 'all') return OCCASION_SECTION_ORDER;
    if (demoFilter === 'weddings' || demoFilter === '3d') return [];
    return OCCASION_SECTION_ORDER.filter((k) => k === demoFilter);
  }, [demoFilter]);

  return (
    <div className="relative min-h-[100dvh] text-[#eef6ff] overflow-x-clip pt-[calc(98px+env(safe-area-inset-top,0px))] lg:pt-[calc(76px+env(safe-area-inset-top,0px))] flex flex-col">
      {/* Living Sapphire Crystal Palace + Rotating SK Orbital Rings + Bluish AI Couple Jodi */}
      <SapphireHoloBackdrop />

      {/* ADAPTIVE FIXED HEADER — Luminous Sapphire Holographic Crystal Glass */}
      <header className="fixed top-0 inset-x-0 z-40 pt-safe">
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-10 pt-2">
          <div className="glass-holo-capsule rounded-2xl lg:rounded-full px-3 sm:px-5 lg:px-6">
            {/* Desktop Single-Row + Mobile/Tablet Row 1 */}
            <div className="h-[46px] lg:h-[60px] flex items-center justify-between gap-3 border-b border-[#7dd3fc]/20 lg:border-b-0">
              <button
                type="button"
                onClick={() => goSection('home')}
                className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer shrink-0 group"
              >
                <span className="relative flex flex-col items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-[#0ea5e9]/30 via-[#1d4ed8]/40 to-[#0c1e4a]/70 border border-[#bae6fd]/60 shadow-[0_0_16px_rgba(56,189,248,0.45)] shrink-0">
                  <Crown className="w-2.5 h-2.5 text-[#bae6fd] -mb-0.5" />
                  <span className="font-display text-sm font-bold leading-none text-white tracking-tight">
                    SK
                  </span>
                </span>
                <span className="flex items-baseline gap-2 min-w-0">
                  <span className="font-display text-base sm:text-xl font-semibold tracking-tight text-white truncate drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]">
                    Royal <span className="text-[#93d7ff]">Invite</span> Studio
                  </span>
                  <span className="hidden sm:inline font-script text-xl leading-none text-[#bae6fd] whitespace-nowrap -rotate-2">
                    {CREATOR_AUTHOR}
                  </span>
                </span>
              </button>

              {/* Desktop Centered Icon-Over-Tiny-Label Nav */}
              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex items-center justify-center gap-1.5 xl:gap-3"
              >
                {navItems.map((item) => {
                  const active = section === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => goSection(item.key)}
                      className={`relative w-[84px] xl:w-[92px] h-[44px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'glass-holo-active'
                          : 'text-[#cde6ff] hover:text-white hover:bg-[#38bdf8]/15 border border-transparent'
                      }`}
                    >
                      <span className="relative leading-none">
                        {item.icon}
                        {item.key === 'account' && unreadInboxCount > 0 && (
                          <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#38bdf8] text-[#03112b] text-[9px] font-bold flex items-center justify-center leading-none">
                            {unreadInboxCount}
                          </span>
                        )}
                        {item.key === 'chats' && unreadChatsCount > 0 && (
                          <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#38bdf8] text-[#03112b] text-[9px] font-bold flex items-center justify-center leading-none">
                            {unreadChatsCount}
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide leading-none">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="flex items-center gap-2 shrink-0">
                {user ? (
                  <button
                    type="button"
                    onClick={() => goSection('account')}
                    className="inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full glass-holo-btn-secondary text-[11px] font-semibold cursor-pointer max-w-[140px] sm:max-w-[180px]"
                  >
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Account'}
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 rounded-full object-cover shrink-0 border border-[#7dd3fc]/70"
                      />
                    ) : (
                      <User className="w-3.5 h-3.5 text-[#93d7ff] shrink-0" />
                    )}
                    <span className="truncate">
                      {user.displayName?.split(' ')[0] || 'Account'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openLoginModal()}
                    className="px-3.5 sm:px-4 py-1.5 rounded-full glass-holo-active hover:brightness-110 text-[11px] font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>Login / Register</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mobile & Tablet Row 2: Full-Width Centered Single-Row Icon-Over-Tiny-Label Nav */}
            <nav
              aria-label="Mobile navigation"
              className="lg:hidden h-[48px] flex items-center justify-center gap-1 sm:gap-4"
            >
              {navItems.map((item) => {
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => goSection(item.key)}
                    className={`relative flex-1 sm:flex-none sm:w-[92px] h-[40px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'glass-holo-active'
                        : 'text-[#cde6ff] hover:text-white hover:bg-[#38bdf8]/15 border border-transparent'
                    }`}
                  >
                    <span className="relative leading-none">
                      {item.icon}
                      {item.key === 'account' && unreadInboxCount > 0 && (
                        <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#38bdf8] text-[#03112b] text-[9px] font-bold flex items-center justify-center leading-none">
                          {unreadInboxCount}
                        </span>
                      )}
                      {item.key === 'chats' && unreadChatsCount > 0 && (
                        <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#38bdf8] text-[#03112b] text-[9px] font-bold flex items-center justify-center leading-none">
                          {unreadChatsCount}
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] font-semibold tracking-wide leading-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Subtle Offline Warning Banner */}
      {isOffline && (
        <div
          role="status"
          className="bg-[#0a2352]/90 border-b border-[#7dd3fc]/40 text-[#e0f2fe] px-4 py-2 text-center text-xs font-medium mt-2"
        >
          You appear to be offline. Your draft is safely saved on this device until you reconnect.
        </div>
      )}

      {/* Auth Error Banner */}
      {authError && (
        <div
          role="alert"
          className="max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 lg:px-10 pt-3"
        >
          <div className="rounded-xl border border-[#f2859b]/40 bg-[#2d161b]/90 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#ffd2db]">
            <span className="min-w-0 break-words">{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss sign-in error"
              className="p-1 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle Saved Toast */}
      {saveToast && (
        <div className="fixed top-[calc(114px+env(safe-area-inset-top,0px))] lg:top-[calc(84px+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full glass-holo-active text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-[#bae6fd]" />
          {saveToast}
        </div>
      )}

      <div className="flex-1">
        {/* SECTION 1: HOME — SAPPHIRE CRYSTAL HOLOGRAPHIC 3D MODE */}
        {section === 'home' && (
          <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-10 sm:space-y-12">
            {/* Hero Centerpiece — Floating Crowned SK + Orbital 3D Ring + Couple Backdrop + 3 Action Buttons */}
            <section className="relative flex flex-col items-center text-center pt-4 sm:pt-8 pb-2 sm:pb-6">
              {/* Crowned 3D Crystal SK Monogram with Orbiting Metallic Ice Ring */}
              <div className="relative flex flex-col items-center justify-center mb-3 sm:mb-4 [perspective:900px]">
                <Crown
                  className="w-10 h-10 sm:w-14 sm:h-14 text-[#bae6fd] drop-shadow-[0_0_20px_rgba(56,189,248,0.85)] -mb-3 sm:-mb-4 animate-soft-float"
                  strokeWidth={1.6}
                />
                <div className="relative px-10 sm:px-14 py-1 flex items-center justify-center">
                  {/* Tilted 3D Orbital Ring */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[-18px] sm:inset-x-[-34px] top-1/2 -translate-y-1/2 h-[48px] sm:h-[68px] rounded-[100%] border-[2px] border-[#e0f2fe]/80 shadow-[0_0_28px_rgba(56,189,248,0.75),inset_0_0_16px_rgba(125,211,252,0.45)] animate-hero-ring"
                  />
                  <span className="relative font-display font-bold text-[78px] sm:text-[118px] lg:text-[138px] leading-[0.88] tracking-[-0.04em] sk-crystal-monogram select-none">
                    SK
                  </span>
                </div>
              </div>

              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.34em] text-[#bae6fd]/95 drop-shadow-[0_2px_10px_rgba(2,10,32,0.9)]">
                You&apos;re Cordially Invited To
              </p>

              <h1 className="mt-2 font-display font-semibold text-4xl sm:text-6xl xl:text-[68px] leading-[1.04] holo-text-sapphire [text-wrap:balance] max-w-4xl">
                Our Wedding{' '}
                <span className="font-script font-normal text-5xl sm:text-7xl xl:text-[84px] text-[#e0f2fe] drop-shadow-[0_0_26px_rgba(56,189,248,0.68)] inline-block px-1">
                  Celebration
                </span>
              </h1>

              <p className="mt-2.5 text-xs sm:text-base text-[#dbeafe]/92 max-w-2xl leading-relaxed drop-shadow-[0_2px_12px_rgba(2,10,32,0.85)]">
                Two hearts · One timeless story — holographic 3D invitations with music, scratch-to-reveal foil, AI card-photo auto-fill &amp; permanent shareable links.
              </p>

              {/* Glowing Sapphire Divider with Heart Crest */}
              <div aria-hidden="true" className="mt-4 flex items-center justify-center gap-3 w-full max-w-md">
                <span className="flex-1 h-px bg-gradient-to-r from-transparent to-[#7dd3fc]/80" />
                <Heart className="w-4 h-4 text-[#bae6fd] fill-[#38bdf8]/45 drop-shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
                <span className="flex-1 h-px bg-gradient-to-l from-transparent to-[#7dd3fc]/80" />
              </div>

              {/* Glass Info Capsule (Clean Sapphire Glass matching reference date/venue strip) */}
              <div className="mt-5 glass-holo-capsule rounded-full px-5 sm:px-7 py-2.5 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#e0f2fe]">
                <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                  <Calendar className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span>10 3D + 24 Classic Demos</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline-block w-px h-4 bg-[#7dd3fc]/40" />
                <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                  <Sparkles className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span>₹499 · Permanent Shareable Link</span>
                </span>
              </div>

              {/* EXACT 3 REQUESTED ACTION BUTTONS BELOW */}
              <div className="mt-6 w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 px-2">
                <button
                  type="button"
                  onClick={() => jumpToDemoSection('all', 'demo-top')}
                  className="py-3.5 px-4 rounded-full glass-holo-active hover:brightness-115 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-all hover:-translate-y-0.5"
                >
                  <Play className="w-4 h-4 text-white fill-white/30 shrink-0" />
                  <span>Watch Demo Videos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (user) goSection('account');
                    else openLoginModal();
                  }}
                  className="py-3.5 px-4 rounded-full glass-holo-btn-secondary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-all hover:-translate-y-0.5"
                >
                  <User className="w-4 h-4 text-[#93d7ff] shrink-0" />
                  <span>{user ? 'My Orders' : 'Login / Register'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goSection('customize')}
                  className="py-3.5 px-4 rounded-full glass-holo-btn-secondary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-all hover:-translate-y-0.5"
                >
                  <Sparkles className="w-4 h-4 text-[#bae6fd] shrink-0" />
                  <span>{draftResumed ? 'Resume' : 'Resume / Custom'}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>

              {/* 3 Sapphire Crystal Step Capsules matching the reference bottom bar */}
              <div className="mt-8 w-full grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4 text-left">
                {[
                  {
                    step: '01',
                    title: 'Choose Your Theme',
                    desc: '10 3D cinematic & 24 classic designs',
                    icon: <Palette className="w-6 h-6 text-[#bae6fd]" />,
                    onClick: () => jumpToDemoSection('all', 'demo-top'),
                  },
                  {
                    step: '02',
                    title: 'Personalize Invitation',
                    desc: 'AI photo auto-fill, songs & real photos',
                    icon: <PenTool className="w-6 h-6 text-[#bae6fd]" />,
                    onClick: () => goSection('customize'),
                  },
                  {
                    step: '03',
                    title: 'Share with Loved Ones',
                    desc: 'Pay ₹499 last · permanent link',
                    icon: <Share2 className="w-6 h-6 text-[#bae6fd]" />,
                    onClick: () => (user ? goSection('account') : openLoginModal()),
                  },
                ].map((item) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={item.onClick}
                    className="group glass-holo-capsule rounded-2xl px-4 sm:px-5 py-4 flex items-center justify-between gap-3.5 hover:-translate-y-0.5 hover:border-[#bae6fd]/85 transition-all cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] border border-[#bae6fd]/80 shadow-[0_0_18px_rgba(56,189,248,0.55)] flex items-center justify-center font-mono text-sm font-bold text-white shrink-0 tabular-nums">
                        {item.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#93d7ff]">
                          Step {item.step}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight truncate">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-[#cfe7ff]/85 truncate mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:flex opacity-85 group-hover:opacity-100 transition-opacity">
                        {item.icon}
                      </span>
                      <span className="w-7 h-7 rounded-full border border-[#bae6fd]/60 flex items-center justify-center text-[#e0f2fe] group-hover:bg-[#38bdf8]/25 transition-colors">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Interactive Three.js 3D Sapphire Envelope Showcase */}
            <section className="glass-holo-card rounded-3xl p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-10 items-center">
              <div className="space-y-4 text-center lg:text-left">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#7dd3fc]">
                  Interactive 3D Crystal Preview
                </p>
                <h2 className="font-display text-3xl sm:text-4xl xl:text-5xl font-semibold holo-text-sapphire leading-tight [text-wrap:balance]">
                  Touch, rotate &amp; open your luxury 3D invitation.
                </h2>
                <p className="text-sm text-[#dbeafe]/88 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  Every demo opens with a unique royal gate animation, full-screen scroll slides on phone &amp; laptop, scratch-to-reveal heart calendar, live venue QR map, and RSVP form inside the slides.
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => jumpToDemoSection('3d', 'demo-3d')}
                    className="px-5 py-2.5 rounded-full glass-holo-active text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Box className="w-4 h-4" />
                    Explore 10 3D Demos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateMode('3d');
                      goSection('customize');
                    }}
                    className="px-5 py-2.5 rounded-full glass-holo-btn-secondary text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4 text-[#93d7ff]" />
                    Build Dream 3D Invite
                  </button>
                </div>
              </div>

              <div className="w-full max-w-[460px] mx-auto lg:ml-auto lg:mr-0 rounded-3xl border border-[#7dd3fc]/45 bg-[#030e2b]/75 overflow-hidden shadow-[0_0_38px_rgba(37,99,235,0.38),0_28px_72px_rgba(0,0,0,0.6)]">
                <Suspense
                  fallback={
                    <div className="h-[320px] sm:h-[380px] flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full border-2 border-[#7dd3fc]/30 border-t-[#7dd3fc] animate-spin" />
                    </div>
                  }
                >
                  <Interactive3DInviteModel
                    title="Royal Celebration"
                    subtitle="Sapphire Holographic Edition"
                    dateText="Touch · Rotate · Open"
                    venueText="Your Real Photo & Details Inside"
                    monogram="SK"
                    category="wedding"
                    envelopeHex="#0b2a6b"
                    accentHex="#9bd8ff"
                    heightClass="h-[320px] sm:h-[380px]"
                    initialOpen={true}
                    scrollDriven={true}
                  />
                </Suspense>
              </div>
            </section>

            {/* Occasion Overview Cards (Sapphire Frosted Crystal Glass) */}
            <section className="space-y-5">
              <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#7dd3fc]">
                  All Celebrations &amp; Events
                </p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-white drop-shadow-[0_0_16px_rgba(56,189,248,0.32)]">
                  Explore Demos by Occasion
                </h2>
                <p className="text-xs sm:text-sm text-[#cfe7ff]/85 mt-1">
                  Tap any occasion card to jump directly into its demo video previews.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                {EVENT_CATEGORIES.map((cat) => {
                  const isWed =
                    cat.key === 'wedding-nikah' || cat.key === 'wedding-hindu';
                  const targetFilter: DemoFilter =
                    cat.key === 'wedding-nikah' || cat.key === 'wedding-hindu'
                      ? 'weddings'
                      : cat.key;
                  const targetAnchor = isWed ? 'demo-weddings' : `demo-${cat.key}`;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => jumpToDemoSection(targetFilter, targetAnchor)}
                      className="group text-left p-4 sm:p-5 rounded-2xl glass-holo-card hover:border-[#bae6fd]/80 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-2.5">
                        <div
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.22)] ${CATEGORY_ACCENT_STYLES[cat.key]}`}
                        >
                          {categoryIcon(cat.key)}
                        </div>
                        <h3 className="font-display text-lg sm:text-2xl font-semibold text-white leading-tight">
                          {cat.label}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-[#cfe7ff]/85 leading-relaxed line-clamp-2">
                          {cat.shortDesc}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#7dd3fc]/25 flex items-center justify-between text-[11px] font-semibold text-[#93d7ff]">
                        <span>{isWed ? '24 Demo Videos' : '4 Demo Videos'}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </main>
        )}

        {/* SECTION 2: DEMOS (Clickable Category Header + 2 Video Invitations Per Row) */}
        {section === 'demos' && (
          <main id="demo-top" className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-7">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#7dd3fc]">
                  Live Video Demos · Auto-Playing Fixed Songs
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  Tap an Occasion &amp; Watch Demos
                </h1>
              </div>
            </div>

            {/* Sticky Fixed 3-Line Menu Bar — Sapphire Holographic Crystal Glass */}
            <div className="sticky top-[calc(104px+env(safe-area-inset-top,0px))] lg:top-[calc(78px+env(safe-area-inset-top,0px))] z-30 -mx-1 px-1 pt-1">
              <div className="relative">
                <div className="rounded-2xl glass-holo-card px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setDemoMenuOpen((o) => !o)}
                      aria-expanded={demoMenuOpen}
                      aria-label="Open demos category menu"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass-holo-active hover:brightness-110 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {demoMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                      <span>Menu</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${demoMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#93d7ff] leading-none">
                        Showing
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-white truncate mt-0.5">
                        {DEMO_NAV_ITEMS.find((i) => i.key === demoFilter)?.label || 'All Demos'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (demoFilter === '3d') jumpToDemoSection('all', 'demo-top');
                      else jumpToDemoSection('3d', 'demo-3d');
                    }}
                    className={`px-3.5 py-2 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                      demoFilter === '3d'
                        ? 'glass-holo-active'
                        : 'glass-holo-btn-secondary'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {demoFilter === '3d' ? 'Hide 3D Demos' : '3D Cinematic (10)'}
                    </span>
                    <span className="sm:hidden">{demoFilter === '3d' ? 'All Demos' : '3D (10)'}</span>
                  </button>
                </div>

                {/* Dropdown placed OUTSIDE .glass-holo-card so it expands cleanly below full-width */}
                {demoMenuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close menu"
                      onClick={() => setDemoMenuOpen(false)}
                      className="fixed inset-0 z-10 cursor-default bg-black/25"
                    />
                    <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 max-h-[65vh] overflow-y-auto rounded-2xl bg-[#041236]/96 backdrop-blur-xl border border-[#7dd3fc]/45 shadow-[0_22px_60px_rgba(0,0,0,0.8)] p-2.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {DEMO_NAV_ITEMS.map((item) => {
                        const active = demoFilter === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => jumpToDemoSection(item.key, item.anchorId)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-[11.5px] sm:text-xs font-semibold border flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                              active
                                ? 'glass-holo-active'
                                : 'bg-[#0a2154]/85 text-[#d5eaff] border-[#7dd3fc]/25 hover:text-white hover:border-[#7dd3fc]/60'
                            }`}
                          >
                            <span className="leading-tight break-words">{item.label}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0 text-[#bae6fd]" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 10 Separate 3D Cinematic Website Demos — Shown ONLY when user clicks 3D Cinematic (10) button */}
            {demoFilter === '3d' && (
              <section id="demo-3d" className="scroll-mt-[170px] lg:scroll-mt-[140px] space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3 pb-2 border-b border-[#7dd3fc]/30">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl glass-holo-active flex items-center justify-center shrink-0">
                      <Box className="w-5 h-5 text-white" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7dd3fc]">
                        Cinematic 3D Film &amp; Interactive Experiences
                      </p>
                      <h2 className="font-display text-xl sm:text-3xl font-semibold text-white leading-tight">
                        10 Cinematic 3D Website Demos
                      </h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => jumpToDemoSection('all', 'demo-top')}
                      className="px-3.5 py-2 rounded-xl glass-holo-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to All Demos
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateMode('3d');
                        goSection('customize');
                      }}
                      className="px-3.5 py-2 rounded-xl glass-holo-active text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Create Your Dream 3D Invite
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
                  {CINEMATIC_3D_PRESETS.map((preset) => {
                    const visual = getPresetCinemaVisual(preset.id);
                    const dreamTheme = getDream3DTheme(preset.id);
                    return (
                    <article
                      key={preset.id}
                      className="rounded-2xl glass-holo-card hover:-translate-y-1 transition-all flex flex-col overflow-hidden"
                      style={{
                        borderColor: `${dreamTheme.accentHex}80`,
                        boxShadow: `0 12px 34px rgba(1,6,22,0.52), 0 0 22px ${dreamTheme.accentHex}28`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFullscreenInvite(build3DDemoInvite(preset.id));
                          setFullscreen3DPreset(preset.id);
                          setFullscreenIsDemo(true);
                          setFullscreenIs3D(true);
                          setFullscreenOpen(true);
                        }}
                        className="relative aspect-[4/5] w-full overflow-hidden group cursor-pointer text-left bg-[#051232]/48 backdrop-blur-md"
                        aria-label={`Preview 3D design ${String(preset.number).padStart(2, '0')} ${preset.title}`}
                      >
                        <img
                          src={dreamTheme.doorImage}
                          alt={`3D #${preset.number} ${preset.title}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
                          style={{ filter: visual.heroFilter }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20 pointer-events-none" />

                        <span
                          className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-black/70 border text-[10px] font-mono font-bold tracking-wider"
                          style={{
                            borderColor: `${dreamTheme.accentHex}90`,
                            color: dreamTheme.accentSoft,
                          }}
                        >
                          {String(preset.number).padStart(2, '0')} · {dreamTheme.tradition === 'muslim' ? 'Nikah' : 'Vivah'}
                        </span>
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span
                            className="w-11 h-11 rounded-full shadow-xl flex items-center justify-center transition-transform group-hover:scale-110"
                            style={{
                              backgroundColor: `${visual.accentHex}ee`,
                              color: '#18100a',
                            }}
                          >
                            <Play className="w-4 h-4 ml-0.5 fill-current" />
                          </span>
                        </span>
                        <span
                          className="absolute bottom-2 left-2 right-2 text-[9.5px] font-bold uppercase tracking-[0.18em] truncate drop-shadow"
                          style={{ color: visual.accentHex }}
                        >
                          {visual.formatLabel}
                        </span>
                      </button>

                      <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <h3 className="font-display text-sm sm:text-base font-semibold text-[#f0f9ff] truncate leading-tight">
                            {String(preset.number).padStart(2, '0')}. {preset.title}
                          </h3>
                          <p className="text-[10px] text-[#b6d5f6] line-clamp-2 leading-snug">
                            {preset.subtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#7dd3fc]/18">
                          <button
                            type="button"
                            onClick={() => {
                              setFullscreenInvite(build3DDemoInvite(preset.id));
                              setFullscreen3DPreset(preset.id);
                              setFullscreenIsDemo(true);
                              setFullscreenIs3D(true);
                              setFullscreenOpen(true);
                            }}
                            className="py-1.5 rounded-lg border border-[#7dd3fc]/35 bg-[#0d2c6e]/52 backdrop-blur-md hover:bg-[#123b8c] text-[10px] sm:text-[11px] font-semibold text-[#bae6fd] inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-2.5 h-2.5" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setInvite(build3DDemoInvite(preset.id));
                              setCreateMode('3d');
                              goSection('customize');
                            }}
                            className="py-1.5 rounded-lg bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] hover:from-[#0482cf] hover:to-[#0864c4] border border-[#7dd3fc]/40 text-[#f0f9ff] text-[10px] sm:text-[11px] font-semibold inline-flex items-center justify-center cursor-pointer"
                          >
                            Customize
                          </button>
                        </div>
                      </div>
                    </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Occasion Demo Pairs — STRICTLY 2 VIDEO INVITATIONS IN ONE ROW (grid-cols-2) */}
            {visibleOccasions.map((catKey) => {
              const catMeta = getCategoryMeta(catKey);
              const pair = CATEGORY_DEMO_PAIRS[catKey];
              return (
                <section
                  key={catKey}
                  id={`demo-${catKey}`}
                  className="scroll-mt-[170px] lg:scroll-mt-[140px] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[#7dd3fc]/25">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 rounded-lg bg-gradient-to-br border flex items-center justify-center shrink-0 ${CATEGORY_ACCENT_STYLES[catKey]}`}
                      >
                        {categoryIcon(catKey)}
                      </span>
                      <div>
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight">
                          {catMeta.label}
                        </h2>
                        <p className="text-[11px] text-[#cfe7ff]/80">
                          {catMeta.supportsOwnBgHint}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 4 Compact Occasion-Matched Invitations in 1 Row on PC, 2x2 on Phone/Tablet */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
                    {pair.map((card, cardIdx) => {
                      const fixedSong = getDefaultSongForTheme(card.theme);
                      const designNo = cardIdx + 1;
                      return (
                        <article
                          key={card.id}
                          className="rounded-xl bg-[#092256]/48 backdrop-blur-md border border-[#7dd3fc]/22 hover:border-[#7dd3fc]/50 overflow-hidden shadow-md transition-colors flex flex-col"
                        >
                          <div className="relative aspect-[3/4] bg-[#06163c]/48 backdrop-blur-md overflow-hidden group">
                            <img
                              src={card.artwork}
                              alt={`#${designNo} ${card.title}`}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.opacity = '0';
                              }}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <span
                              aria-label={`Invitation number ${designNo}`}
                              className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-black/72 backdrop-blur-sm border border-[#7dd3fc]/45 text-[10px] font-mono font-bold text-[#bae6fd] leading-tight pointer-events-none"
                            >
                              #{designNo}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePlayCategoryDemo(card)}
                              className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent hover:via-black/25 transition-colors flex items-center justify-center cursor-pointer"
                              aria-label={`Play demo #${designNo} ${card.title}`}
                            >
                              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#7dd3fc]/95 text-[#051438] shadow-lg flex items-center justify-center transition-transform group-hover:scale-110">
                                <Play className="w-4 h-4 ml-0.5 fill-current" />
                              </span>
                            </button>
                          </div>

                          <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <h3 className="font-display text-sm sm:text-base lg:text-[17px] font-semibold text-[#f0f9ff] truncate leading-tight">
                                {designNo}. {card.title}
                              </h3>
                              <p className="text-[10px] text-[#b6d5f6] truncate">
                                {card.subtitle}
                              </p>
                              <p className="text-[10px] font-medium text-[#7dd3fc] truncate">
                                ♪ {fixedSong.label}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#7dd3fc]/14">
                              <button
                                type="button"
                                onClick={() => handlePlayCategoryDemo(card)}
                                className="py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#0d2c6e]/48 backdrop-blur-md hover:bg-[#123b8c] text-[10px] sm:text-[11px] font-semibold text-[#bae6fd] inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Play className="w-2.5 h-2.5" />
                                Demo
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCustomizeCategoryCard(card)}
                                className="py-1.5 rounded-lg bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] hover:from-[#0482cf] hover:to-[#0864c4] border border-[#7dd3fc]/35 text-[#f0f9ff] text-[10px] sm:text-[11px] font-semibold inline-flex items-center justify-center cursor-pointer"
                              >
                                Custom
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* 24 Wedding Demo Themes (2 per row mobile, 4 desktop) */}
            {(demoFilter === 'all' || demoFilter === 'weddings') && (
              <section id="demo-weddings" className="scroll-mt-[170px] lg:scroll-mt-[140px] space-y-4 pt-2">
                <div className="flex flex-wrap items-end justify-between gap-3 pb-2 border-b border-[#7dd3fc]/30">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7dd3fc]">
                      Royal &amp; Heritage Collections
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      24 Wedding Invitation Demos
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 p-1 glass-holo-tabbar rounded-xl">
                    {(
                      [
                        ['all', 'All (24)'],
                        ['nikah', 'Royal Palace (12)'],
                        ['hindu', 'Heritage Mandap (12)'],
                      ] as [WeddingStyleFilter, string][]
                    ).map(([fKey, label]) => (
                      <button
                        key={fKey}
                        type="button"
                        onClick={() => setWeddingFilter(fKey)}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          weddingFilter === fKey
                            ? 'glass-holo-active'
                            : 'text-[#cde6ff] hover:text-white hover:bg-[#38bdf8]/15'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
                  {filteredWeddingThemes.map((item, wIdx) => {
                    const fixedSong = getDefaultSongForTheme(item.key);
                    const designNo = wIdx + 1;
                    return (
                      <article
                        key={item.key}
                        className="rounded-xl bg-[#092256]/48 backdrop-blur-md border border-[#7dd3fc]/22 hover:border-[#7dd3fc]/50 overflow-hidden shadow-md transition-colors flex flex-col"
                      >
                        <div className="relative aspect-[3/4] bg-[#06163c]/48 backdrop-blur-md overflow-hidden group">
                          <img
                            src={item.gatePreview || item.artwork}
                            alt={`#${designNo} ${item.name}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.opacity = '0';
                            }}
                            style={item.artFilter ? { filter: item.artFilter } : undefined}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <span
                            aria-label={`Invitation number ${designNo}`}
                            className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-black/72 backdrop-blur-sm border border-[#7dd3fc]/45 text-[10px] font-mono font-bold text-[#bae6fd] leading-tight pointer-events-none"
                          >
                            #{designNo}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenWeddingDemo(item.key)}
                            className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent hover:via-black/25 transition-colors flex items-center justify-center cursor-pointer"
                            aria-label={`Play demo #${designNo} ${item.name}`}
                          >
                            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#7dd3fc]/95 text-[#051438] shadow-lg flex items-center justify-center transition-transform group-hover:scale-110">
                              <Play className="w-4 h-4 ml-0.5 fill-current" />
                            </span>
                          </button>
                        </div>

                        <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#7dd3fc] truncate">
                              {item.categoryLabel}
                            </p>
                            <h3 className="font-display text-sm sm:text-base lg:text-[17px] font-semibold text-[#f0f9ff] truncate leading-tight">
                              {designNo}. {item.name}
                            </h3>
                            <p className="text-[10px] text-[#b6d5f6] truncate">
                              {item.openingLabel}
                            </p>
                            <p className="text-[10px] font-medium text-[#7dd3fc] truncate">
                              ♪ {fixedSong.label}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#7dd3fc]/14">
                            <button
                              type="button"
                              onClick={() => handleOpenWeddingDemo(item.key)}
                              className="py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#0d2c6e]/48 backdrop-blur-md hover:bg-[#123b8c] text-[10px] sm:text-[11px] font-semibold text-[#bae6fd] inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Play className="w-2.5 h-2.5" />
                              Demo
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCustomizeTheme(item.key)}
                              className="py-1.5 rounded-lg bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] hover:from-[#0482cf] hover:to-[#0864c4] border border-[#7dd3fc]/35 text-[#f0f9ff] text-[10px] sm:text-[11px] font-semibold inline-flex items-center justify-center cursor-pointer"
                            >
                              Custom
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Year-Round Hub: Festival Wishes, Guest Links, Memory Album, RSVP & Dua Wall */}
            <YearRoundToolsPanel />
          </main>
        )}

        {/* SECTION 3: STEP-BY-STEP CUSTOMIZE WIZARD (Classic OR Dream 3D Wedding AI) */}
        {section === 'customize' && (
          <main className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-5 sm:py-8 space-y-5">
            {/* Compact AI Training Guide Video Trigger (EN / हिंदी) */}
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl glass-holo-card border border-[#7dd3fc]/30">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#38bdf8]/20 border border-[#7dd3fc]/40 flex items-center justify-center shrink-0">
                  <Play className="w-3.5 h-3.5 text-[#bae6fd] fill-[#bae6fd]" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#eef6ff] truncate">
                    Official Hinglish Demo Video
                  </p>
                  <p className="text-[11px] text-[#b9d9f6] truncate">
                    Step-by-step live walkthrough + exact fields &amp; ₹499 lock rules below
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomGuideOpen(true)}
                className="px-3.5 py-2 rounded-full glass-holo-btn-secondary text-[11px] font-semibold text-[#eef6ff] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#38bdf8]/25 transition-colors shrink-0"
              >
                <Play className="w-3 h-3 fill-current" />
                Watch Hinglish Video
              </button>
            </div>

            {/* Mode Switch: Classic Invitation vs Dream 3D Wedding (AI) — Sapphire Glass Capsule */}
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 p-1.5 rounded-2xl glass-holo-tabbar">
              <button
                type="button"
                onClick={() => setCreateMode('classic')}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  createMode === 'classic'
                    ? 'glass-holo-active'
                    : 'text-[#cde6ff] hover:text-white hover:bg-[#38bdf8]/15'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                Classic Invitation Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateMode('3d');
                  if (!invite.is3D) {
                    setInvite((prev) => ({
                      ...prev,
                      is3D: true,
                      scene3DPreset: prev.scene3DPreset || 'grand-courtyard-arch',
                    }));
                  }
                }}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  createMode === '3d'
                    ? 'glass-holo-active'
                    : 'text-[#cde6ff] hover:text-white hover:bg-[#38bdf8]/15'
                }`}
              >
                <Box className="w-4 h-4 shrink-0" />
                Dream 3D Wedding (AI)
              </button>
            </div>

            {createMode === '3d' ? (
              <div className="max-w-4xl mx-auto space-y-3">
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#3a1820] border border-[#f2859b]/45 px-4 py-3 text-xs font-medium text-[#ffd2db]"
                  >
                    {errorMsg}
                  </div>
                )}
                <Dream3DWizard
                  invite={invite}
                  onChangeInvite={setInvite}
                  customerWhatsapp={customerWhatsapp}
                  onWhatsappChange={setCustomerWhatsapp}
                  onOpen3DPreview={() => {
                    setFullscreenInvite(invite);
                    setFullscreen3DPreset(
                      (invite.scene3DPreset || 'grand-courtyard-arch') as Scene3DPresetId,
                    );
                    setFullscreenIsDemo(false);
                    setFullscreenIs3D(true);
                    setFullscreenOpen(true);
                  }}
                  onProceedToPay={() => void handleStartOrderCheckout()}
                  paying={paying}
                />
              </div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] xl:grid-cols-[minmax(0,1.25fr)_400px] gap-6 lg:gap-8 items-start">
            <form
              onSubmit={handleSaveEditSubmit}
              className="min-w-0 max-w-3xl lg:max-w-none mx-auto w-full glass-holo-card rounded-3xl p-4 sm:p-6 space-y-5"
            >
              {/* Draft Resumed Strip */}
              {!editingSlug && draftResumed && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#0e3074] border border-[#38bdf8]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#bae6fd] font-medium">
                    <Save className="w-3.5 h-3.5 shrink-0" />
                    Draft resumed · Step {currentStepIdx + 1} ({WIZARD_STEPS[currentStepIdx].shortLabel})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="text-[11px] font-semibold text-[#bae6fd] hover:underline cursor-pointer"
                  >
                    Start Fresh
                  </button>
                </div>
              )}

              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc] flex items-center gap-2">
                    <span>Step {currentStepIdx + 1} of {WIZARD_STEPS.length}</span>
                    {!editingSlug && (
                      <span className="text-[9px] font-semibold tracking-wider text-[#93d7ff] opacity-90">
                        · {draftSyncState === 'saving'
                          ? 'Saving draft...'
                          : draftSyncState === 'saved'
                            ? 'Cloud Draft Saved'
                            : 'Saved on Device'}
                      </span>
                    )}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#f0f9ff] truncate">
                    {WIZARD_STEPS[currentStepIdx].title}
                  </h1>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('live-preview-aside')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="lg:hidden text-xs font-semibold text-[#7dd3fc] hover:underline cursor-pointer"
                  >
                    Preview ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => goSection('demos')}
                    className="text-xs font-semibold text-[#bae6fd] hover:underline cursor-pointer"
                  >
                    Change Demo
                  </button>
                </div>
              </div>

              {/* SINGLE-ROW 5-STEP SAPPHIRE GLASS STEPPER — Matched to Dream 3D, Zero Clipping */}
              <div className="grid grid-cols-5 gap-1 p-1 sm:p-1.5 glass-holo-tabbar rounded-2xl w-full min-w-0">
                {WIZARD_STEPS.map((st, idx) => {
                  const isActive = activeStep === st.key;
                  const isDone = savedSteps.includes(st.key);
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setActiveStep(st.key);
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

              {/* STEP 1: DETAILS & VENUE */}
              {activeStep === 'details' && (
                <div className="space-y-4">
                  {/* AI Card Photo & Live Camera Auto-Filler */}
                  <AIDetailCardScanner
                    mode="classic"
                    hintCategory={activeCategory}
                    onApplyPatch={(patch, filledFields, summary) => {
                      setInvite((prev) => ({
                        ...prev,
                        ...patch,
                      }));
                      if (patch.whatsapp && !customerWhatsapp.trim()) {
                        const digits = patch.whatsapp.replace(/\D/g, '').slice(-10);
                        if (digits.length === 10) setCustomerWhatsapp(digits);
                      }
                      setErrorMsg('');
                      setSaveToast(`${summary} (${filledFields.length} fields)`);
                      window.setTimeout(() => setSaveToast(''), 3800);
                    }}
                  />

                  {/* Category Picker */}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-2">
                      Occasion Type
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {EVENT_CATEGORIES.map((cat) => (
                        <button
                          key={cat.key}
                          type="button"
                          onClick={() => handleChooseCategoryInWizard(cat.key)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            activeCategory === cat.key
                              ? 'bg-[#0369c9] text-[#bae6fd] border-[#7dd3fc]/55'
                              : 'bg-[#0b2762]/48 backdrop-blur-md text-[#b6d5f6] border-[#7dd3fc]/20 hover:border-[#7dd3fc]/45'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Numbered Invitation Design Selector (#1, #2, #3, #4...) */}
                  <div>
                    <label
                      htmlFor="design-number-select"
                      className="block text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5"
                    >
                      Select Invitation Number
                    </label>
                    {!isWeddingCategory ? (
                      <select
                        id="design-number-select"
                        value={
                          CATEGORY_DEMO_PAIRS[
                            activeCategory as Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>
                          ]?.find(
                            (c) =>
                              c.theme === invite.theme &&
                              c.artwork === invite.customBackgroundUrl,
                          )?.id ||
                          CATEGORY_DEMO_PAIRS[
                            activeCategory as Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>
                          ]?.[0]?.id ||
                          ''
                        }
                        onChange={(e) => {
                          const list =
                            CATEGORY_DEMO_PAIRS[
                              activeCategory as Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>
                            ] || [];
                          const picked = list.find((c) => c.id === e.target.value);
                          if (!picked) return;
                          const song = getDefaultSongForTheme(picked.theme);
                          setInvite((prev) => ({
                            ...prev,
                            theme: picked.theme,
                            backgroundMode: 'custom',
                            customBackgroundUrl: picked.artwork,
                            music: prev.musicMode === 'upload' || prev.musicMode === 'custom' ? prev.music : song.url,
                            musicLabel: prev.musicMode === 'upload' || prev.musicMode === 'custom' ? prev.musicLabel : song.label,
                          }));
                          setReplayKey((k) => k + 1);
                        }}
                        className="w-full rounded-xl border border-[#7dd3fc]/30 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-base sm:text-sm text-[#f0f9ff] focus:outline-none focus:border-[#7dd3fc] cursor-pointer"
                      >
                        {(
                          CATEGORY_DEMO_PAIRS[
                            activeCategory as Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>
                          ] || []
                        ).map((card, i) => (
                          <option key={card.id} value={card.id}>
                            #{i + 1} — {card.title} ({card.subtitle})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        id="design-number-select"
                        value={invite.theme}
                        onChange={(e) => {
                          const nextTheme = resolveThemeKey(e.target.value);
                          const song = getDefaultSongForTheme(nextTheme);
                          setInvite((prev) => ({
                            ...prev,
                            theme: nextTheme,
                            programmeStyle: THEMES[nextTheme].programmeStyle,
                            backgroundMode: prev.backgroundMode === 'custom' ? 'custom' : 'demo',
                            music: prev.musicMode === 'upload' || prev.musicMode === 'custom' ? prev.music : song.url,
                            musicLabel: prev.musicMode === 'upload' || prev.musicMode === 'custom' ? prev.musicLabel : song.label,
                          }));
                          setReplayKey((k) => k + 1);
                        }}
                        className="w-full rounded-xl border border-[#7dd3fc]/30 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-base sm:text-sm text-[#f0f9ff] focus:outline-none focus:border-[#7dd3fc] cursor-pointer"
                      >
                        {THEME_LIST.map((item, i) => (
                          <option key={item.key} value={item.key}>
                            #{i + 1} — {item.name} ({item.categoryLabel})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Background Mode */}
                  <div className="p-3.5 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22 space-y-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Background Style Choice
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setInvite((prev) => ({
                            ...prev,
                            backgroundMode: 'demo',
                          }))
                        }
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          invite.backgroundMode !== 'custom'
                            ? 'border-[#7dd3fc]/60 bg-[#10347c]'
                            : 'border-[#7dd3fc]/20 bg-[#081e4e]/48 backdrop-blur-md hover:border-[#7dd3fc]/40'
                        }`}
                      >
                        <span className="block text-xs font-semibold text-[#f0f9ff]">
                          Same as Demo Background
                        </span>
                        <span className="block text-[10px] text-[#b6d5f6] mt-0.5">
                          Use artwork from {selectedTheme.name}
                        </span>
                      </button>

                      <label
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer block ${
                          invite.backgroundMode === 'custom'
                            ? 'border-[#7dd3fc]/60 bg-[#10347c]'
                            : 'border-[#7dd3fc]/20 bg-[#081e4e]/48 backdrop-blur-md hover:border-[#7dd3fc]/40'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            void handleBackgroundPhotoUpload(e.target.files?.[0])
                          }
                        />
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f0f9ff]">
                          {bgUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7dd3fc]" />
                          ) : (
                            <Upload className="w-3.5 h-3.5 text-[#7dd3fc]" />
                          )}
                          {bgUploading ? 'Uploading...' : 'Upload Own Background'}
                        </span>
                        <span className="block text-[10px] text-[#b6d5f6] mt-0.5">
                          {categoryMeta.supportsOwnBgHint}
                        </span>
                      </label>
                    </div>

                    {invite.backgroundMode === 'custom' && invite.customBackgroundUrl && (
                      <div className="flex items-center gap-3 pt-1">
                        <img
                          src={invite.customBackgroundUrl}
                          alt="Uploaded background preview"
                          className="w-12 h-12 rounded-lg object-cover border border-[#7dd3fc]/40"
                        />
                        <div className="text-xs text-[#7dd3fc] font-semibold">
                          Background active in preview
                          <button
                            type="button"
                            onClick={() =>
                              setInvite((prev) => ({
                                ...prev,
                                backgroundMode: 'demo',
                                customBackgroundUrl: '',
                              }))
                            }
                            className="block text-[11px] text-[#f2859b] underline font-normal mt-0.5 cursor-pointer"
                          >
                            Remove photo
                          </button>
                        </div>
                      </div>
                    )}
                    {bgUploadError && (
                      <p className="text-xs font-medium text-[#f2859b]">{bgUploadError}</p>
                    )}
                  </div>

                  {/* Neutral Greeting Style Selector */}
                  <div className="p-3.5 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22 space-y-2.5">
                    <div className="text-xs">
                      {greetingStyle === 'universal' ? (
                        <>
                          <p className="font-semibold text-[#bae6fd]">
                            {UNIVERSAL_GREETING_TITLE}
                          </p>
                          <p className="text-[11px] italic text-[#b6d5f6]">
                            {UNIVERSAL_GREETING_SUBTITLE}
                          </p>
                        </>
                      ) : greetingStyle === 'sanskrit' ? (
                        <>
                          <p className="font-bold text-[#93d7ff]">
                            {HINDU_MANTRA_SANSKRIT}
                          </p>
                          <p className="text-[11px] italic text-[#b6d5f6]">
                            {HINDU_MANTRA_ENGLISH}
                          </p>
                        </>
                      ) : (
                        <>
                          <p dir="rtl" lang="ar" className="font-arabic font-bold text-[#bae6fd]">
                            {BISMILLAH_ARABIC}
                          </p>
                          <p className="text-[11px] italic text-[#b6d5f6]">
                            {BISMILLAH_ENGLISH}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['universal', 'Simple Welcome'],
                          ['arabic', 'Arabic Dua'],
                          ['sanskrit', 'Sanskrit Blessing'],
                        ] as [GreetingStyle, string][]
                      ).map(([gKey, gLabel]) => (
                        <button
                          key={gKey}
                          type="button"
                          onClick={() => handleGreetingSelect(gKey)}
                          className={`py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-semibold border cursor-pointer whitespace-nowrap truncate ${
                            greetingStyle === gKey
                              ? 'bg-[#0369c9] text-[#bae6fd] border-[#7dd3fc]/55'
                              : 'bg-[#081e4e]/48 backdrop-blur-md text-[#b6d5f6] border-[#7dd3fc]/20 hover:text-[#f0f9ff]'
                          }`}
                        >
                          {gLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Form Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <FieldInput
                      label={`${categoryMeta.primaryLabel} *`}
                      value={invite.bride}
                      required
                      onChange={(v) => updateField('bride', v)}
                    />
                    <FieldInput
                      label={`${categoryMeta.secondaryLabel}${isWeddingCategory ? ' *' : ''}`}
                      value={invite.groom}
                      required={isWeddingCategory}
                      onChange={(v) => updateField('groom', v)}
                    />
                    <FieldInput
                      label="Event Date *"
                      type="date"
                      value={invite.date}
                      required
                      onChange={(v) => updateField('date', v)}
                    />
                    <FieldInput
                      label="Start Time"
                      type="time"
                      value={invite.time}
                      onChange={(v) => updateField('time', v)}
                    />
                    <FieldInput
                      label={isWeddingCategory ? 'First Subtitle / Parents' : 'Subtitle Line 1'}
                      value={invite.bride_of}
                      onChange={(v) => updateField('bride_of', v)}
                    />
                    <FieldInput
                      label={isWeddingCategory ? 'Second Subtitle / Parents' : 'Subtitle Line 2'}
                      value={invite.groom_of}
                      onChange={(v) => updateField('groom_of', v)}
                    />
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Hosted / Invited By"
                        value={invite.host}
                        onChange={(v) => updateField('host', v)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
                        Invitation Message
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={invite.message}
                        onChange={(e) => updateField('message', e.target.value)}
                        className="w-full rounded-xl border border-[#7dd3fc]/25 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-sm text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldInput
                        label={`${categoryMeta.venueLabel} *`}
                        value={invite.venue}
                        required
                        onChange={(v) => updateField('venue', v)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Full Address"
                        value={invite.address}
                        onChange={(v) => updateField('address', v)}
                      />
                    </div>
                    <FieldInput
                      label="Google Maps Link (optional)"
                      placeholder="https://maps.google.com/..."
                      value={invite.maps}
                      onChange={(v) => updateField('maps', v)}
                    />
                    <FieldInput
                      label="RSVP WhatsApp Number"
                      placeholder="919876543210"
                      value={invite.whatsapp}
                      onChange={(v) => updateField('whatsapp', v)}
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: PROGRAMME SCHEDULE */}
              {activeStep === 'events' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[#b6d5f6]">Add up to 6 functions / schedule slots</p>
                    <button
                      type="button"
                      onClick={addEvent}
                      disabled={invite.events.length >= 6}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d4ea8] border border-[#7dd3fc]/35 text-xs font-semibold text-[#bae6fd] cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Event
                    </button>
                  </div>
                  <div className="space-y-3">
                    {invite.events.map((ev, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-[#7dd3fc]/22 bg-[#0b2762]/48 backdrop-blur-md space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_0.9fr_0.8fr_auto] gap-2.5 items-end">
                          <FieldInput
                            label="Event Name"
                            value={ev.name}
                            onChange={(v) => updateEvent(idx, 'name', v)}
                          />
                          <FieldInput
                            label="Date"
                            type="date"
                            value={ev.date}
                            onChange={(v) => updateEvent(idx, 'date', v)}
                          />
                          <FieldInput
                            label="Time"
                            type="time"
                            value={ev.time}
                            onChange={(v) => updateEvent(idx, 'time', v)}
                          />
                          <button
                            type="button"
                            onClick={() => removeEvent(idx)}
                            className="h-10 w-10 rounded-lg border border-[#c24d66]/45 bg-[#2a161b] flex items-center justify-center text-[#f7a8b8] cursor-pointer"
                            aria-label="Remove event"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <FieldInput
                          label="Short Note"
                          value={ev.subtitle || ''}
                          onChange={(v) => updateEvent(idx, 'subtitle', v)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: SONG & GUEST INFO */}
              {activeStep === 'media' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-[#7dd3fc]/25 bg-[#0b2762]/48 backdrop-blur-md space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
                      <Music className="w-4 h-4" />
                      <span>Studio Song or Private Song Upload</span>
                    </div>
                    <p className="text-[11px] text-[#b6d5f6]">
                      Your uploaded song plays <strong className="text-[#f0f9ff]">only inside your own invitation link</strong> — it is never shown publicly to others.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {BUILTIN_SONGS.map((song) => {
                        const active = musicOption === song.id;
                        return (
                          <button
                            key={song.id}
                            type="button"
                            onClick={() =>
                              setInvite((prev) => ({
                                ...prev,
                                music: song.url,
                                musicMode: 'library',
                                musicLabel: song.label,
                              }))
                            }
                            className={`px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0369c9] text-[#f0f9ff] border-[#7dd3fc]/60'
                                : 'bg-[#081e4e]/48 backdrop-blur-md text-[#f0f9ff] border-[#7dd3fc]/20 hover:border-[#7dd3fc]/45'
                            }`}
                          >
                            <span className="block text-xs font-semibold truncate">
                              {song.label}
                            </span>
                            <span className="block text-[10px] mt-0.5 truncate text-[#b6d5f6]">
                              {song.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3.5 py-2 rounded-lg bg-[#0369c9] hover:bg-[#0688d4] border border-[#7dd3fc]/40 text-[#f0f9ff] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="file"
                          accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/wav,audio/ogg"
                          className="hidden"
                          onChange={(e) =>
                            void handlePrivateSongUpload(e.target.files?.[0])
                          }
                        />
                        {audioUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        {audioUploading
                          ? 'Uploading...'
                          : 'Upload Private Song (≤ 10MB)'}
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          setInvite((prev) => ({
                            ...prev,
                            music: musicOption === 'custom' ? prev.music : 'https://',
                            musicMode: 'custom',
                            musicLabel: 'Custom URL',
                          }))
                        }
                        className={`px-3 py-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          musicOption === 'custom'
                            ? 'bg-[#0369c9] text-[#bae6fd] border-[#7dd3fc]/55'
                            : 'bg-[#081e4e]/48 backdrop-blur-md text-[#b6d5f6] border-[#7dd3fc]/22'
                        }`}
                      >
                        Custom MP3 Link
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInvite((prev) => ({
                            ...prev,
                            music: '',
                            musicMode: 'off',
                            musicLabel: 'Off',
                          }))
                        }
                        className={`px-3 py-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          musicOption === 'off'
                            ? 'bg-[#4f1d28] text-[#f7a8b8] border-[#c24d66]/55'
                            : 'bg-[#081e4e]/48 backdrop-blur-md text-[#b6d5f6] border-[#7dd3fc]/22'
                        }`}
                      >
                        No Music
                      </button>
                    </div>

                    {audioUploadError && (
                      <p className="text-xs font-medium text-[#f2859b]">{audioUploadError}</p>
                    )}

                    {musicOption === 'upload' && (
                      <p className="text-xs font-semibold text-[#7dd3fc]">
                        Private song attached: {invite.musicLabel || 'Uploaded Audio'}
                      </p>
                    )}

                    {musicOption === 'custom' && (
                      <FieldInput
                        label="Direct HTTPS MP3 URL"
                        placeholder="https://example.com/song.mp3"
                        value={invite.music}
                        onChange={(v) => updateField('music', v)}
                      />
                    )}

                    {invite.music && musicOption !== 'off' && (
                      <audio
                        key={invite.music}
                        controls
                        src={invite.music || DEFAULT_SONG_URL}
                        className="w-full h-9"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Small Card Photo URL (optional)"
                        placeholder="https://..."
                        value={invite.photo}
                        onChange={(v) => updateField('photo', v)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Transportation Note"
                        value={invite.transport}
                        onChange={(v) => updateField('transport', v)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Accommodation Note"
                        value={invite.accommodation}
                        onChange={(v) => updateField('accommodation', v)}
                      />
                    </div>
                    <div>
                      <FieldInput
                        label="Parking Info (optional)"
                        placeholder="Valet parking at Gate 2"
                        value={invite.parkingInfo || ''}
                        onChange={(v) => updateField('parkingInfo', v)}
                      />
                    </div>
                    <div>
                      <FieldInput
                        label="Nearby Hotel Info (optional)"
                        placeholder="Hotel Taj · 5 mins away"
                        value={invite.hotelInfo || ''}
                        onChange={(v) => updateField('hotelInfo', v)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldInput
                        label="Gifts / Note"
                        value={invite.gifts}
                        onChange={(v) => updateField('gifts', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: EXTRA LANGUAGES */}
              {activeStep === 'lang' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {LANGUAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyLanguagePreset(preset.languages)}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          activeLangPresetId === preset.id
                            ? 'bg-[#0369c9] text-[#bae6fd] border-[#7dd3fc]/60'
                            : 'bg-[#0b2762]/48 backdrop-blur-md text-[#f0f9ff] border-[#7dd3fc]/22 hover:border-[#7dd3fc]/45'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{preset.label}</span>
                        <span className="block text-[10px] text-[#b6d5f6] mt-0.5">{preset.hint}</span>
                      </button>
                    ))}
                  </div>

                  {!showHindiFields && !showUrduFields && (
                    <p className="text-xs text-[#b6d5f6] p-4 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/20">
                      English Only selected. Choose a bilingual preset above if you&apos;d like to add Hindi or Urdu text.
                    </p>
                  )}

                  {showHindiFields && (
                    <div className="p-3.5 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldInput
                        label="Title (हिन्दी)"
                        value={invite.bride_hi || ''}
                        onChange={(v) => updateField('bride_hi', v)}
                      />
                      <FieldInput
                        label="Second Title (हिन्दी)"
                        value={invite.groom_hi || ''}
                        onChange={(v) => updateField('groom_hi', v)}
                      />
                      <FieldInput
                        label="Venue (हिन्दी)"
                        value={invite.venue_hi || ''}
                        onChange={(v) => updateField('venue_hi', v)}
                      />
                      <FieldInput
                        label="Address (हिन्दी)"
                        value={invite.address_hi || ''}
                        onChange={(v) => updateField('address_hi', v)}
                      />
                    </div>
                  )}

                  {showUrduFields && (
                    <div className="p-3.5 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldInput
                        label="Title (اردو)"
                        dir="rtl"
                        value={invite.bride_ur}
                        onChange={(v) => updateField('bride_ur', v)}
                      />
                      <FieldInput
                        label="Second Title (اردو)"
                        dir="rtl"
                        value={invite.groom_ur}
                        onChange={(v) => updateField('groom_ur', v)}
                      />
                      <FieldInput
                        label="Venue (اردو)"
                        dir="rtl"
                        value={invite.venue_ur}
                        onChange={(v) => updateField('venue_ur', v)}
                      />
                      <FieldInput
                        label="Address (اردو)"
                        dir="rtl"
                        value={invite.address_ur}
                        onChange={(v) => updateField('address_ur', v)}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* STEP 5: REVIEW & PAYMENT (Strictly LAST Step!) */}
              {activeStep === 'pay' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#7dd3fc]/35 bg-gradient-to-br from-[#0e3278] to-[#092052] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
                          {editingSlug ? 'Update Saved Invitation' : 'Final Step · Order Summary'}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#f0f9ff]">
                          {invite.bride || 'Your Event'}
                          {invite.groom ? ` · ${invite.groom}` : ''}
                        </h3>
                        <p className="text-xs text-[#b6d5f6] mt-0.5">
                          {categoryMeta.label} · {selectedTheme.name} · {invite.date}
                        </p>
                      </div>
                      <div className="font-display text-4xl font-semibold text-[#bae6fd] tabular-nums">
                        ₹499
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#7dd3fc]/20 text-[11px] text-[#c6e0fc]">
                      <div>
                        <span className="text-[#9fc4ec]">Background:</span>{' '}
                        <strong className="text-[#f0f9ff]">
                          {invite.backgroundMode === 'custom' ? 'Own Photo' : 'Demo Art'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#9fc4ec]">Song:</span>{' '}
                        <strong className="text-[#f0f9ff]">
                          {invite.musicMode === 'upload'
                            ? 'Private Upload'
                            : invite.musicLabel || 'Studio Song'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#9fc4ec]">Greeting:</span>{' '}
                        <strong className="text-[#f0f9ff]">
                          {greetingStyle === 'universal'
                            ? 'Simple Welcome'
                            : greetingStyle === 'arabic'
                              ? 'Arabic Dua'
                              : 'Sanskrit Blessing'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#9fc4ec]">Languages:</span>{' '}
                        <strong className="text-[#f0f9ff]">
                          {(invite.languages || ['en']).map((l) => l.toUpperCase()).join(' + ')}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {!editingSlug && qrOrder && !proofSubmitted && (
                    <div className="rounded-xl border border-[#7dd3fc]/50 bg-[#091e48] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-bold text-[#bae6fd] text-[11px] uppercase tracking-wider">
                          Incomplete Payment Draft Saved
                        </p>
                        <p className="text-[#c6e0fc] text-[11px]">
                          Ref: <span className="font-mono">{qrOrder.receipt}</span> · UTR:{' '}
                          <span className="font-mono text-[#93d7ff]">
                            {utrInput.trim() || 'Pending'}
                          </span>{' '}
                          · Screenshot:{' '}
                          <span className={hasUploadedScreenshot ? 'text-[#93d7ff]' : 'text-[#7dd3fc]'}>
                            {hasUploadedScreenshot ? uploadedScreenshotName || 'Uploaded' : 'Required'}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDiscardPaymentDraft(false)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#7dd3fc]/25 text-[#b6d5f6] hover:text-[#f0f9ff] text-[11px] font-semibold cursor-pointer"
                      >
                        Start Fresh
                      </button>
                    </div>
                  )}

                  {!editingSlug && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
                        Your 10-Digit WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        placeholder="e.g. 9876543210"
                        value={customerWhatsapp}
                        onChange={(e) => setCustomerWhatsapp(e.target.value)}
                        className="w-full rounded-xl border border-[#7dd3fc]/30 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-sm text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                      />
                      <p className="mt-1 text-[11px] text-[#b6d5f6]">
                        After paying ₹499 via GPay, PhonePe, Paytm or QR, attach your screenshot &amp; UTR. Once confirmed (1–2 days), your permanent shareable link appears in your Orders Inbox.
                      </p>
                    </div>
                  )}

                  {/* Preview-First English + Hinglish Notice right above Demo & Pay */}
                  {!editingSlug && (
                    <div className="rounded-xl bg-[#061840]/48 backdrop-blur-md border border-[#7dd3fc]/30 p-3 space-y-1 text-[11px] leading-relaxed">
                      <p className="font-semibold text-[#bae6fd]">
                        Your complete invitation website is ready to preview!
                      </p>
                      <p className="text-[#cde5ff]">
                        Click <span className="font-semibold text-[#f0f9ff]">Demo</span> right next to the payment button to check how your full website will look before paying. After payment, your final shareable link will be delivered within 1–2 days in Chats &amp; Orders.
                      </p>
                      <p className="text-[#bae6fd]">
                        Aapki poori website is tarike se dikhegi — pehle <span className="font-semibold text-[#bae6fd]">Demo</span> button par click karke dekhein, phir payment karein. Payment confirm hone ke baad 1–2 din mein aapko Chats aur Orders mein aapki final link mil jayegi.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    {!editingSlug && (
                      <button
                        type="button"
                        onClick={() => {
                          setFullscreenInvite(null);
                          setFullscreenIsDemo(false);
                          setFullscreenIs3D(false);
                          setFullscreenOpen(true);
                          setFullscreenReplayKey((k) => k + 1);
                        }}
                        className="py-3.5 px-4 rounded-xl bg-[#0c2a68]/48 backdrop-blur-md hover:bg-[#123b8c] border border-[#7dd3fc]/55 text-[#bae6fd] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-md"
                      >
                        <Eye className="w-4 h-4 text-[#7dd3fc]" />
                        Demo
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={saving || paying}
                      className="flex-1 py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] hover:from-[#0ea5e9] hover:to-[#0767c8] border border-[#7dd3fc]/55 disabled:opacity-60 text-[#f0f9ff] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      {editingSlug ? (
                        saving ? 'Saving...' : 'Save Changes to Link'
                      ) : (
                        <>
                          <QrCode className="w-4 h-4 text-[#bae6fd]" />
                          {paying
                            ? 'Opening Payment...'
                            : qrOrder && !proofSubmitted
                              ? 'Resume Incomplete Payment & Submit'
                              : 'Pay ₹499 & Upload Screenshot Proof'}
                        </>
                      )}
                    </button>
                    <a
                      href={waOrderHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Help via WhatsApp"
                      aria-label="Help via WhatsApp"
                      className="h-12 sm:w-12 rounded-xl bg-[#1f7a44] hover:bg-[#248e4f] text-white inline-flex items-center justify-center shrink-0 gap-2 text-xs font-semibold sm:text-[0px]"
                    >
                      <WhatsAppIcon className="w-6 h-6" />
                      <span className="sm:hidden">WhatsApp Help</span>
                    </a>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-medium text-[#f2859b]">{errorMsg}</p>
              )}

              {/* Bottom Back / Save & Next Bar (Steps 1–4) */}
              <div className="pt-3 border-t border-[#7dd3fc]/18 flex items-center justify-between gap-3">
                {currentStepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="px-4 py-2.5 rounded-xl border border-[#7dd3fc]/30 bg-[#0b2762]/48 backdrop-blur-md hover:bg-[#113782] text-xs font-semibold text-[#f0f9ff] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                ) : (
                  <span className="text-[11px] text-[#9fc4ec]">Progress auto-saved</span>
                )}

                {activeStep !== 'pay' && (
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] hover:from-[#0ea5e9] hover:to-[#0767c8] border border-[#7dd3fc]/50 text-xs font-semibold text-[#bae6fd] inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <span>Save &amp; Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {published && (
                <div className="rounded-2xl border border-[#38bdf8]/40 bg-[#0c2b68] p-4 space-y-3 text-xs">
                  <p className="font-semibold text-[#bae6fd] text-sm">
                    Changes Saved! Your link is live:
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={published.url}
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#7dd3fc]/25 bg-[#071a46]/48 backdrop-blur-md text-[#f0f9ff]"
                    />
                    <button
                      type="button"
                      onClick={() => void copyText(published.url, 'guest')}
                      className="px-3 py-2 rounded-lg bg-[#0369c9] border border-[#7dd3fc]/40 font-semibold text-[#bae6fd] cursor-pointer"
                    >
                      {copiedWhich === 'guest' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Live Mobile Preview Column */}
            <aside
              id="live-preview-aside"
              className="scroll-mt-[110px] lg:scroll-mt-[84px] min-w-0 max-w-md lg:max-w-none mx-auto w-full lg:sticky lg:top-[84px] rounded-2xl border border-[#7dd3fc]/25 bg-[#081c4a]/64 p-4 sm:p-5 text-center shadow-2xl"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#7dd3fc]">
                Live Custom Preview
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-medium text-[#f0f9ff]">
                {selectedTheme.name}
              </h2>
              <p className="text-xs text-[#b6d5f6]">
                {invite.backgroundMode === 'custom'
                  ? 'Showing your uploaded photo background'
                  : 'Showing demo background'}
              </p>

              <div className="relative mx-auto mt-3.5 w-full max-w-[340px] h-[520px] sm:h-[580px] lg:h-[min(590px,calc(100dvh-235px))] min-h-[430px] rounded-[34px] border-[6px] sm:border-[8px] border-[#030d26] bg-[#030d26]/48 backdrop-blur-md overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-[#7dd3fc]/25">
                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-4 rounded-full bg-[#030d26]/48 backdrop-blur-md z-50 pointer-events-none" />
                <InvitationView
                  invite={invite}
                  contained={true}
                  isDemo={false}
                  gateReplayKey={replayKey}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setReplayKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/25 text-xs font-semibold text-[#f0f9ff] hover:border-[#7dd3fc]/55 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFullscreenInvite(null);
                    setFullscreenIsDemo(false);
                    setFullscreenOpen(true);
                    setFullscreenReplayKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/25 text-xs font-semibold text-[#f0f9ff] hover:border-[#7dd3fc]/55 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  Fullscreen
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(liveDemoUrl, 'demo')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/25 text-xs font-semibold text-[#f0f9ff] hover:border-[#7dd3fc]/55 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  {copiedWhich === 'demo' ? 'Copied' : 'Copy Link'}
                </button>
                <a
                  href={liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0369c9]/70 border border-[#7dd3fc]/40 text-xs font-semibold text-white hover:bg-[#0284c7] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Demo
                </a>
              </div>
            </aside>
            </div>
            )}
          </main>
        )}

        {/* SECTION 4: CUSTOMER ACCOUNT & INBOX */}
        {section === 'account' && (
          <AccountPanel
            onOpenOwnerBackend={() => goSection('owner')}
            onStartCustomize={() => goSection('customize')}
            onUnreadCountChange={setUnreadInboxCount}
            savedPaymentDraft={
              qrOrder && !proofSubmitted
                ? {
                    receipt: qrOrder.receipt,
                    amountInr: qrOrder.amountInr || 499,
                    utrNumber: utrInput.trim().toUpperCase(),
                    screenshotUploaded: hasUploadedScreenshot,
                    screenshotName: uploadedScreenshotName || screenshotFile?.name,
                  }
                : null
            }
            onResumePaymentDraft={handleResumePaymentDraft}
            onDiscardPaymentDraft={() => handleDiscardPaymentDraft(false)}
          />
        )}

        {/* SECTION 5: DIRECT CHATS (Customer <-> SK & Admin Inbox) */}
        {section === 'chats' && (
          <SupportChatsPanel
            onOpenLogin={() => openLoginModal()}
            onUnreadChatsChange={setUnreadChatsCount}
          />
        )}

        {/* SECTION 6: HIDDEN OWNER BACKEND */}
        {section === 'owner' && (
          <OwnerDashboard
            token={adminToken}
            onTokenChange={setAdminToken}
            refreshTick={adminRefreshTick}
            onBackToStudio={() => goSection('home')}
            onOpenChats={() => goSection('chats')}
          />
        )}
      </div>

      {/* Footer — Midnight Sapphire Crystal Glass + Hidden Owner Lock Icon */}
      <footer className="border-t border-[#7dd3fc]/28 bg-[#020a22]/82 backdrop-blur-xl py-7 px-6 text-center text-xs text-[#cfe7ff]/85 space-y-2 mt-10">
        <div className="inline-flex items-center justify-center gap-2 mb-0.5">
          <Crown className="w-4 h-4 text-[#7dd3fc]" />
          <p className="font-display text-lg font-semibold text-white">
            {CREATOR_SIGNATURE}
          </p>
        </div>
        <p className="font-script text-3xl leading-none text-[#93d7ff] drop-shadow-[0_0_14px_rgba(56,189,248,0.55)]">
          {CREATOR_AUTHOR}
        </p>
        <div className="pt-1 flex items-center justify-center gap-3">
          <span className="text-[11px] opacity-85">
            Digital Invitations · ₹499
          </span>
          <a
            href={waOrderHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp contact"
            className="w-8 h-8 rounded-full bg-[#1f7a44] hover:bg-[#248e4f] text-white inline-flex items-center justify-center shadow-sm"
          >
            <WhatsAppIcon className="w-4 h-4" />
          </a>
        </div>
        <div className="flex justify-end max-w-[1440px] mx-auto pt-1">
          <button
            type="button"
            onClick={() => {
              if (isOwner) goSection('owner');
              else void loginWithGoogle({ promptOwnerChoice: true });
            }}
            aria-label="Owner access"
            className="p-1.5 rounded-full text-[#31558a] hover:text-[#7dd3fc] transition-colors cursor-pointer"
          >
            {isOwner ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#7dd3fc]" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </footer>

      {/* Direct UPI QR + Screenshot Proof Checkout Modal */}
      {qrOrder && qrModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 pb-safe bg-black/80 backdrop-blur-sm overflow-y-auto overscroll-contain">
          <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain my-auto rounded-2xl border border-[#7dd3fc]/35 bg-[#081e4e]/48 backdrop-blur-md shadow-2xl text-[#f0f9ff]">
            <div className="bg-gradient-to-r from-[#0f4698] via-[#0d53b2] to-[#0e3880] px-5 py-4 border-b border-[#7dd3fc]/25 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#bae6fd] truncate">
                  {CREATOR_SIGNATURE} · Verified QR Pay
                </p>
                <p className="text-sm font-semibold truncate text-[#f0f9ff] flex items-center gap-1.5">
                  <span className="font-script text-xl text-[#bae6fd] leading-none">
                    SK
                  </span>
                  <span>· ₹{qrOrder.amountInr}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  // Keep draft saved so customer can resume anytime!
                  setQrModalOpen(false);
                  if (proofSubmitted) {
                    handleDiscardPaymentDraft(true);
                  }
                  setPaying(false);
                }}
                aria-label="Close payment gateway"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {proofSubmitted ? (
                <div className="py-5 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#0f489c] text-[#7dd3fc] flex items-center justify-center border border-[#38bdf8]/40">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl font-semibold text-[#f0f9ff]">
                      Payment Proof Submitted!
                    </h3>
                    <p className="text-xs text-[#b6d5f6] leading-relaxed">
                      We received your UTR (<span className="font-mono font-bold text-[#7dd3fc]">{utrInput}</span>) and payment screenshot. Confirmation takes <strong className="text-[#f0f9ff]">1–2 days</strong> — once approved, you will receive a message &amp; permanent shareable link right inside your <strong className="text-[#bae6fd]">Orders</strong> inbox.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleDiscardPaymentDraft(true);
                        goSection('account');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#0369c9] hover:bg-[#0688d4] border border-[#7dd3fc]/45 text-[#f0f9ff] text-xs font-semibold cursor-pointer"
                    >
                      Open My Orders &amp; Inbox
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDiscardPaymentDraft(true)}
                      className="px-4 py-2.5 rounded-xl border border-[#7dd3fc]/30 text-xs font-semibold text-[#b6d5f6] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* STEP 1: Single Verified SK Google Pay QR Only */}
                  {(qrOrder.gpayQrImage || OWNER_GPAY_QR_IMAGE) ? (
                    <div className="flex flex-col items-center p-4 rounded-2xl bg-white border-2 border-[#7dd3fc]/55 shadow-inner space-y-2">
                      <img
                        src={qrOrder.gpayQrImage || OWNER_GPAY_QR_IMAGE}
                        alt="Verified SK Google Pay QR Code"
                        className="w-52 h-52 sm:w-56 sm:h-56 object-contain rounded-xl select-none"
                        draggable={false}
                      />
                      <div className="text-center space-y-0.5 text-[#092052]">
                        <p className="text-xs font-bold flex items-center justify-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#0472cc]" />
                          <span>SK Verified Google Pay QR · Pay ₹{qrOrder.amountInr}</span>
                        </p>
                        <p className="text-[10px] text-[#5b82b2]">
                          Scan with GPay, PhonePe, Paytm or any UPI app · Manual verification by SK
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-[#3a1820] border border-[#f2859b]/50 text-xs text-[#ffd2db] text-center">
                      SK Google Pay QR is not configured yet. Please contact SK support before making any payment.
                    </div>
                  )}

                  {/* Direct App Open Buttons (GPay / PhonePe / Paytm) */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] text-center">
                      Or Tap to Open Payment App (₹{qrOrder.amountInr})
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <a
                        href={`/api/payments/open/gpay?orderId=${encodeURIComponent(qrOrder.orderId)}&token=${encodeURIComponent(qrOrder.orderToken)}`}
                        className="py-2.5 px-2 rounded-xl bg-[#1a73e8] hover:bg-[#1565d1] border border-white/20 text-white text-xs font-bold text-center shadow-md transition-colors flex flex-col items-center justify-center gap-0.5"
                      >
                        <span>GPay</span>
                        <span className="text-[9px] font-normal opacity-90">Pay ₹{qrOrder.amountInr}</span>
                      </a>
                      <a
                        href={`/api/payments/open/phonepe?orderId=${encodeURIComponent(qrOrder.orderId)}&token=${encodeURIComponent(qrOrder.orderToken)}`}
                        className="py-2.5 px-2 rounded-xl bg-[#5f259f] hover:bg-[#4e1d84] border border-white/20 text-white text-xs font-bold text-center shadow-md transition-colors flex flex-col items-center justify-center gap-0.5"
                      >
                        <span>PhonePe</span>
                        <span className="text-[9px] font-normal opacity-90">Pay ₹{qrOrder.amountInr}</span>
                      </a>
                      <a
                        href={`/api/payments/open/paytm?orderId=${encodeURIComponent(qrOrder.orderId)}&token=${encodeURIComponent(qrOrder.orderToken)}`}
                        className="py-2.5 px-2 rounded-xl bg-[#00baf2] hover:bg-[#00a2d4] border border-white/20 text-[#052a3d] text-xs font-bold text-center shadow-md transition-colors flex flex-col items-center justify-center gap-0.5"
                      >
                        <span>Paytm</span>
                        <span className="text-[9px] font-semibold opacity-90">Pay ₹{qrOrder.amountInr}</span>
                      </a>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmitProof}
                    className="pt-3 border-t border-[#7dd3fc]/20 space-y-3"
                  >
                    {!user ? (
                      <div className="p-3 rounded-xl bg-[#0b2454] border border-[#7dd3fc]/35 flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#bae6fd]">
                          Sign in to submit your order &amp; track verification:
                        </span>
                        <button
                          type="button"
                          onClick={() => openLoginModal({ promptOwnerChoice: false })}
                          className="px-3 py-1.5 rounded-lg bg-[#0369c9] text-[#f0f9ff] font-semibold whitespace-nowrap cursor-pointer border border-[#7dd3fc]/40"
                        >
                          Login / OTP
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#7dd3fc] font-semibold flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        Signed in as {user.email}
                      </p>
                    )}

                    {/* Step 2: Enter UTR / Reference Number */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                          Step 1 · Enter UTR / Reference No. *
                        </label>
                        {utrInput.trim().length > 0 && (
                          <span className={`text-[10px] font-semibold ${isUtrValid ? 'text-[#93d7ff]' : 'text-[#f2859b]'}`}>
                            {isUtrValid ? 'Valid format' : '8–30 letters/digits'}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        minLength={8}
                        maxLength={30}
                        placeholder="e.g. 435218907654"
                        value={utrInput}
                        onChange={(e) => {
                          setUtrInput(e.target.value);
                          setProofError('');
                        }}
                        className="w-full rounded-xl border border-[#7dd3fc]/28 bg-[#071a46]/48 backdrop-blur-md px-3 py-2 text-xs font-mono uppercase text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                      />
                    </div>

                    {/* Step 3: Mandatory Screenshot Upload (unlocked after UTR entry) */}
                    <div className={!isUtrValid ? 'opacity-60' : ''}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                          Step 2 · Payment Screenshot (Mandatory) *
                        </label>
                        {!isUtrValid && (
                          <span className="text-[10px] text-[#7dd3fc]">Enter UTR first</span>
                        )}
                      </div>
                      <label
                        className={`flex items-center gap-3 p-2.5 rounded-xl border-2 border-dashed text-xs transition-colors ${
                          isUtrValid
                            ? 'border-[#7dd3fc]/55 bg-[#0b2762]/48 backdrop-blur-md hover:border-[#93d7ff] cursor-pointer'
                            : 'border-[#7dd3fc]/20 bg-[#081b46]/48 backdrop-blur-md cursor-not-allowed'
                        }`}
                      >
                        <input
                          type="file"
                          disabled={!isUtrValid}
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleScreenshotSelect(e.target.files?.[0])}
                        />
                        {screenshotPreview ? (
                          <img
                            src={screenshotPreview}
                            alt="Selected screenshot"
                            className="w-12 h-12 rounded-lg object-cover border border-[#7dd3fc]/40 shrink-0"
                          />
                        ) : uploadedScreenshotUrl && draftBearerToken ? (
                          <SecureScreenshotImg
                            src={uploadedScreenshotUrl}
                            bearerToken={draftBearerToken}
                            alt="Saved screenshot draft"
                            className="w-12 h-12 rounded-lg object-cover border border-[#7dd3fc]/40 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#081e4e]/48 backdrop-blur-md border border-[#7dd3fc]/25 flex items-center justify-center text-[#7dd3fc] shrink-0">
                            {screenshotUploading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="block font-semibold text-[#f0f9ff] truncate">
                            {screenshotUploading
                              ? 'Saving screenshot to draft...'
                              : screenshotFile
                                ? screenshotFile.name
                                : uploadedScreenshotUrl
                                  ? uploadedScreenshotName || 'Saved screenshot attached'
                                  : isUtrValid
                                    ? 'Tap to upload payment screenshot'
                                    : 'Enter UTR above to unlock upload'}
                          </span>
                          <span className="block text-[10px] text-[#b6d5f6]">
                            {uploadedScreenshotUrl
                              ? 'Auto-saved · JPG, JPEG, PNG or WebP (max 5 MB)'
                              : 'JPG, JPEG, PNG or WebP (max 5 MB)'}
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Step 4: Order Review Summary before explicit SUBMIT ORDER */}
                    <div className="rounded-xl bg-[#06163c]/48 backdrop-blur-md border border-[#7dd3fc]/25 p-3 text-[11px] space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] pb-0.5">
                        Step 3 · Review Order Before Submitting
                      </p>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9fc4ec]">Invitation:</span>
                        <span className="font-semibold text-[#f0f9ff] text-right truncate">
                          {invite.bride}{invite.groom ? ` · ${invite.groom}` : ''}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9fc4ec]">Design / Amount:</span>
                        <span className="font-semibold text-[#bae6fd]">
                          {selectedTheme.name} · ₹{qrOrder.amountInr}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9fc4ec]">Order Ref:</span>
                        <span className="font-mono text-[#b6d5f6]">{qrOrder.receipt}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9fc4ec]">UTR Number:</span>
                        <span className={`font-mono ${isUtrValid ? 'text-[#93d7ff]' : 'text-[#7fa8d8]'}`}>
                          {isUtrValid ? normalizedUtr : 'Pending'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9fc4ec]">Screenshot:</span>
                        <span className={`truncate max-w-[170px] ${hasUploadedScreenshot ? 'text-[#93d7ff]' : 'text-[#7fa8d8]'}`}>
                          {hasUploadedScreenshot
                            ? screenshotFile?.name || uploadedScreenshotName || 'Saved'
                            : 'Required'}
                        </span>
                      </div>
                    </div>

                    {proofError && (
                      <div
                        role="alert"
                        className="p-2.5 rounded-lg bg-[#3a1820] border border-[#f2859b]/45 text-xs font-medium text-[#ffd2db]"
                      >
                        {proofError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={
                        proofSubmitting ||
                        screenshotUploading ||
                        !user ||
                        !isUtrValid ||
                        !hasUploadedScreenshot
                      }
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] border border-[#7dd3fc]/55 disabled:opacity-45 disabled:cursor-not-allowed text-[#f0f9ff] text-xs font-bold uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-2 shadow-lg"
                    >
                      {proofSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Submitting Order...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#bae6fd]" />
                          Submit Order
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-center text-[#9fc4ec]">
                      Your invitation stays saved as a Draft until you click Submit Order. Payment verification is done manually by SK.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Live Card / Demo Modal (Classic 2D OR Cinematic 3D) */}
      {fullscreenOpen && (
        <div className="fixed inset-0 z-[100] h-[100dvh] w-full bg-black overflow-hidden overscroll-none">
          {fullscreenIs3D ? (
            <Cinematic3DInvite
              invite={fullscreenInvite || invite}
              presetId={
                fullscreen3DPreset ||
                ((fullscreenInvite || invite).scene3DPreset as Scene3DPresetId) ||
                'grand-courtyard-arch'
              }
              isDemo={fullscreenIsDemo}
              fullscreenModal
              onBack={() => {
                setFullscreenOpen(false);
                setFullscreenIs3D(false);
              }}
              onUseThisDesign={(pid) => {
                setFullscreenOpen(false);
                setFullscreenIs3D(false);
                setInvite(build3DDemoInvite(pid));
                setCreateMode('3d');
                goSection('customize');
              }}
            />
          ) : (
            <>
              <InvitationView
                invite={fullscreenInvite || invite}
                fullscreenModal
                isDemo={fullscreenIsDemo}
                gateReplayKey={fullscreenReplayKey}
                onBack={() => {
                  setFullscreenOpen(false);
                  setFullscreenIs3D(false);
                }}
              />
              {!fullscreenIsDemo && (
                <button
                  type="button"
                  onClick={() => {
                    setFullscreenOpen(false);
                    setFullscreenIs3D(false);
                  }}
                  className="absolute top-3 left-3 z-[105] w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Close fullscreen preview"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* AI-Narrated Training Video Walkthrough Popup (English / हिंदी) */}
      <CustomGuideVideoModal
        open={customGuideOpen}
        onClose={() => setCustomGuideOpen(false)}
        onProceedToCustom={() => {
          setCustomGuideOpen(false);
          setSection('customize');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Multilingual SK Guide AI Assistant */}
      <StudioAssistant />
    </div>
  );
};

interface FieldInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  dir?: 'ltr' | 'rtl';
}

const FieldInput: React.FC<FieldInputProps> = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
  dir = 'ltr',
}) => (
  <label className="block">
    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
      {label}
    </span>
    <input
      type={type}
      value={value}
      required={required}
      placeholder={placeholder}
      dir={dir}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-[#7dd3fc]/25 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-base sm:text-sm text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
    />
  </label>
);

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.46 0 .09 5.37.09 11.97c0 2.11.55 4.17 1.6 5.99L0 24l6.21-1.63a11.94 11.94 0 0 0 5.85 1.49h.01c6.6 0 11.97-5.37 11.97-11.97 0-3.2-1.25-6.21-3.52-8.41ZM12.07 21.84h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.69.97.98-3.6-.23-.37a9.87 9.87 0 0 1-1.51-5.28c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.86-9.94 9.86Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);
