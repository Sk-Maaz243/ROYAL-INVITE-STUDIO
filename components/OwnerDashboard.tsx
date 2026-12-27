import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageCircle,
  MessageSquare,
  Music,
  RefreshCw,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
} from '../lib/firebase';
import {
  EVENT_CATEGORIES,
  formatDesignLabel,
  getCategoryMeta,
  THEME_LIST,
  type EventCategory,
} from '../types/invite';
import { CINEMATIC_3D_PRESETS } from '../types/cinematic3d';
import { useAuth } from './AuthContext';
import { OrderChatModal } from './OrderChatModal';
import { SecureScreenshotImg } from './SecureScreenshotImg';

interface AdminStatus {
  adminConfigured: boolean;
  envLocked: boolean;
  paymentMode?: string;
  upiConfigured: boolean;
  upiMerchantName?: string;
  gpayQrImage?: string;
  priceInr: number;
}

interface AdminOrderRow {
  orderNumber?: string;
  designLabel?: string;
  receipt: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  mode?: string;
  customerWhatsapp?: string;
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  screenshotUrl?: string;
  screenshotName?: string;
  eventCategory?: EventCategory;
  backgroundMode?: 'demo' | 'custom';
  customBackgroundUrl?: string;
  musicMode?: string;
  musicLabel?: string;
  tokenStatus?: 'pending' | 'consumed' | 'revoked';
  utrNumber?: string;
  utrReleased?: boolean;
  rejectionReason?: string;
  rejectedAt?: string;
  approvedAt?: string;
  updatedAt?: string;
  submitted?: boolean;
  paymentStatus?: string;
  orderStatus?: string;
  invitationStatus?: string;
  excelSyncStatus?: string;
  excelSyncError?: string;
  whatsappAutoSent?: boolean;
  status: string;
  amountInr: number;
  bride: string;
  groom: string;
  date: string;
  venue?: string;
  theme: string;
  createdAt: string;
  paidAt?: string;
  url?: string;
  editUrl?: string;
  whatsappSendUrl?: string;
}

interface AdminInviteRow {
  slug: string;
  orderNumber?: string;
  designLabel?: string;
  bride: string;
  groom: string;
  date: string;
  theme: string;
  priceInr: number;
  paymentOrderId?: string;
  paymentId?: string;
  customerWhatsapp?: string;
  createdAt: string;
  url: string;
  editUrl: string;
  whatsappSendUrl?: string;
}

interface AdminSummary {
  totalOrders: number;
  totalDrafts?: number;
  submittedOrders?: number;
  pendingPayments?: number;
  paidOrders: number;
  rejectedOrders?: number;
  excelFailures?: number;
  excelFileName?: string;
  totalInvites: number;
  totalRevenueInr: number;
  orders: AdminOrderRow[];
  invites: AdminInviteRow[];
}

interface OwnerDashboardProps {
  token: string;
  onTokenChange: (token: string) => void;
  refreshTick: number;
  onBackToStudio?: () => void;
  onOpenChats?: () => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  token,
  onTokenChange,
  refreshTick,
  onBackToStudio,
  onOpenChats,
}) => {
  const { user, isOwner, getToken, loginWithGoogle } = useAuth();
  const [ownerGoogleToken, setOwnerGoogleToken] = useState('');
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [approvingId, setApprovingId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [releasingId, setReleasingId] = useState('');
  const [syncingExcel, setSyncingExcel] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [approveModalOrder, setApproveModalOrder] = useState<AdminOrderRow | null>(null);
  const [rejectModalOrder, setRejectModalOrder] = useState<AdminOrderRow | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [releaseUtrChecked, setReleaseUtrChecked] = useState(false);
  const [viewModalOrder, setViewModalOrder] = useState<AdminOrderRow | null>(null);
  const [chatOrder, setChatOrder] = useState<{
    orderId: string;
    orderNumber?: string;
    receipt: string;
    title: string;
    designLabel: string;
    status: string;
    customerUid?: string;
  } | null>(null);

  // Standalone Quick Link Generator state
  const [genOpen, setGenOpen] = useState(false);
  const [genCategory, setGenCategory] = useState<EventCategory>('wedding-nikah');
  const [genTheme, setGenTheme] = useState('emerald');
  const [genIs3D, setGenIs3D] = useState(false);
  const [gen3DPreset, setGen3DPreset] = useState('grand-courtyard-arch');
  const [genBride, setGenBride] = useState('');
  const [genGroom, setGenGroom] = useState('');
  const [genDate, setGenDate] = useState('2027-02-14');
  const [genVenue, setGenVenue] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState<{ url: string; editUrl: string; slug: string } | null>(null);
  const [genError, setGenError] = useState('');

  const handleGenerateStandaloneLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveBearer) return;
    setGenLoading(true);
    setGenError('');
    setGenResult(null);
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const isWed = genCategory === 'wedding-nikah' || genCategory === 'wedding-hindu';
      const payload = {
        eventCategory: genCategory,
        tradition: genCategory === 'wedding-hindu' || genCategory === 'hindu-festival' ? 'hindu' : 'nikah',
        theme: genTheme,
        bride: genBride.trim(),
        groom: isWed ? genGroom.trim() : genGroom.trim(),
        date: genDate,
        venue: genVenue.trim(),
        ...(genIs3D
          ? {
              is3D: true,
              scene3DPreset: gen3DPreset,
              weddingTraditionChoice: genCategory === 'wedding-hindu' ? 'hindu' : genCategory === 'wedding-nikah' ? 'muslim' : 'other',
            }
          : {}),
      };
      const res = await fetch('/api/invites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freshBearer}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        url?: string;
        editUrl?: string;
        slug?: string;
        error?: string;
      };
      if (!res.ok || !json.url || !json.editUrl || !json.slug) {
        throw new Error(json.error || 'Could not generate link.');
      }
      setGenResult({ url: json.url, editUrl: json.editUrl, slug: json.slug });
      setActionNotice(`Generated permanent link for ${genBride.trim()}!`);
      await loadOrders(freshBearer);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate link.');
    } finally {
      setGenLoading(false);
    }
  };

  const effectiveBearer = isOwner && ownerGoogleToken ? ownerGoogleToken : token;

  useEffect(() => {
    let cancelled = false;
    if (isOwner) {
      getToken().then((t) => {
        if (!cancelled && t) setOwnerGoogleToken(t);
      });
    } else {
      setOwnerGoogleToken('');
    }
    return () => {
      cancelled = true;
    };
  }, [isOwner, user, getToken]);



  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const json = (await res.json()) as AdminStatus;
        setStatus(json);
      }
    } catch {
      // ignore transient check
    }
  }, []);

  const loadOrders = useCallback(
    async (bearer: string) => {
      if (!bearer) return;
      setLoadingOrders(true);
      try {
        const res = await fetch('/api/admin/orders', {
          headers: { Authorization: `Bearer ${bearer}` },
        });
        if (res.status === 401 && !isOwner) {
          onTokenChange('');
          return;
        }
        if (res.ok) {
          const json = (await res.json()) as AdminSummary;
          setSummary(json);
        }
      } finally {
        setLoadingOrders(false);
      }
    },
    [onTokenChange, isOwner],
  );

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (!effectiveBearer) return;
    void loadOrders(effectiveBearer);
    const timer = window.setInterval(() => {
      void loadOrders(effectiveBearer);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [effectiveBearer, refreshTick, loadOrders]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const endpoint = status?.adminConfigured
        ? '/api/admin/login'
        : '/api/admin/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        throw new Error(json.error || 'Authentication failed.');
      }
      setPasscode('');
      onTokenChange(json.token);
      await loadStatus();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const syncFirestoreDecision = async (
    ord: AdminOrderRow,
    decision: 'paid' | 'rejected',
    payload?: {
      url?: string;
      editUrl?: string;
      slug?: string;
      rejectionReason?: string;
      utrReleased?: boolean;
    },
  ) => {
    if (!isOwner) return;
    try {
      const orderRef = doc(db, 'orders', ord.razorpayOrderId);
      const snap = await getDoc(orderRef);
      if (snap.exists()) {
        if (decision === 'paid') {
          await updateDoc(orderRef, {
            status: 'paid',
            tokenStatus: 'consumed',
            paymentStatus: 'Approved',
            orderStatus: 'Invitation Generated',
            invitationStatus: 'Generated',
            guestUrl: payload?.url || '',
            editUrl: payload?.editUrl || '',
            slug: payload?.slug || '',
            ownerNote: 'Payment verified by SK. Your permanent link is now active.',
            updatedAt: serverTimestamp(),
          });
        } else {
          const reason = (payload?.rejectionReason || 'Payment could not be matched with the entered UTR / screenshot.').slice(0, 300);
          await updateDoc(orderRef, {
            status: 'rejected',
            tokenStatus: 'revoked',
            paymentStatus: 'Rejected',
            orderStatus: 'Rejected',
            invitationStatus: 'Not Generated',
            rejectionReason: reason,
            utrReleased: Boolean(payload?.utrReleased),
            ownerNote: reason,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (ord.ownerUid) {
        const notifId = `${decision}_${Date.now()}`;
        const notifRef = doc(db, 'users', ord.ownerUid, 'notifications', notifId);
        if (decision === 'paid') {
          await setDoc(notifRef, {
            orderId: ord.razorpayOrderId,
            ownerUid: ord.ownerUid,
            type: 'payment_confirmed',
            title: `Payment Confirmed — ${ord.bride}${ord.groom ? ` · ${ord.groom}` : ''}`,
            message:
              'Aapka payment confirm ho chuka hai! Your invitation link has been generated permanently and your order token is now marked used. Share it with your guests anytime.',
            guestUrl: payload?.url || '',
            editUrl: payload?.editUrl || '',
            read: false,
            createdAt: serverTimestamp(),
          });
        } else {
          const reasonText =
            payload?.rejectionReason ||
            'We could not match your UTR / payment screenshot with a ₹499 credit yet. Please check your receipt details and submit again.';
          await setDoc(notifRef, {
            orderId: ord.razorpayOrderId,
            ownerUid: ord.ownerUid,
            type: 'payment_rejected',
            title: `Payment Rejected — ${ord.receipt}`,
            message: reasonText.slice(0, 500),
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `orders/${ord.razorpayOrderId}`);
      } catch {
        // already logged
      }
    }
  };

  const handleMarkPaid = async (ord: AdminOrderRow) => {
    if (!effectiveBearer) return;
    setApprovingId(ord.razorpayOrderId);
    setActionNotice('');
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(ord.razorpayOrderId)}/mark-paid`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${freshBearer}` },
        },
      );
      const data = (await res.json()) as {
        url?: string;
        editUrl?: string;
        slug?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not confirm order.');
      }
      await syncFirestoreDecision(ord, 'paid', data);
      setApproveModalOrder(null);
      setActionNotice(
        `Approved ${ord.bride} (${ord.receipt}) — link generated & synced to ${summary?.excelFileName || 'Royal_Invite_Orders.xlsx'}!`,
      );
      await loadOrders(freshBearer);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to confirm order.');
    } finally {
      setApprovingId('');
    }
  };

  const handleRejectOrder = async (
    ord: AdminOrderRow,
    rejectionReason: string,
    releaseUtr: boolean,
  ) => {
    if (!effectiveBearer) return;
    setRejectingId(ord.razorpayOrderId);
    setActionNotice('');
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(ord.razorpayOrderId)}/reject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${freshBearer}`,
          },
          body: JSON.stringify({
            rejectionReason: rejectionReason.trim(),
            releaseUtr,
          }),
        },
      );
      const data = (await res.json()) as {
        rejectionReason?: string;
        utrReleased?: boolean;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not reject order.');
      }
      await syncFirestoreDecision(ord, 'rejected', {
        rejectionReason: data.rejectionReason || rejectionReason.trim(),
        utrReleased: Boolean(data.utrReleased),
      });
      setRejectModalOrder(null);
      setRejectReasonInput('');
      setReleaseUtrChecked(false);
      setActionNotice(
        `Rejected order ${ord.receipt}${data.utrReleased ? ' (UTR released for reuse)' : ''} & notified customer.`,
      );
      await loadOrders(freshBearer);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to reject order.');
    } finally {
      setRejectingId('');
    }
  };

  const handleReleaseUtr = async (ord: AdminOrderRow) => {
    if (!effectiveBearer) return;
    setReleasingId(ord.razorpayOrderId);
    setActionNotice('');
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(ord.razorpayOrderId)}/release-utr`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${freshBearer}` },
        },
      );
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Could not release UTR.');
      }
      if (isOwner) {
        try {
          await updateDoc(doc(db, 'orders', ord.razorpayOrderId), {
            utrReleased: true,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // ignore if doc missing in Firestore
        }
      }
      setActionNotice(`Released UTR ${ord.utrNumber || ''} for rejected order ${ord.receipt}.`);
      await loadOrders(freshBearer);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to release UTR.');
    } finally {
      setReleasingId('');
    }
  };

  const handleSyncExcel = async () => {
    if (!effectiveBearer || syncingExcel) return;
    setSyncingExcel(true);
    setActionNotice('');
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const res = await fetch('/api/admin/orders/sync-excel', {
        method: 'POST',
        headers: { Authorization: `Bearer ${freshBearer}` },
      });
      const json = (await res.json()) as { fileName?: string; rowCount?: number; error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not sync Excel workbook.');
      }
      setActionNotice(
        `Synced ${json.rowCount ?? 0} submitted orders to ${json.fileName || 'Royal_Invite_Orders.xlsx'}!`,
      );
      await loadOrders(freshBearer);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Excel sync failed.');
    } finally {
      setSyncingExcel(false);
    }
  };

  const copyUrl = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // ignore clipboard blocked
    }
  };

  const handleExportExcel = async () => {
    if (!effectiveBearer || exportingExcel) return;
    setExportingExcel(true);
    setActionNotice('');
    try {
      const freshBearer = isOwner ? (await getToken()) || effectiveBearer : effectiveBearer;
      const res = await fetch('/api/admin/orders/export.xlsx', {
        headers: { Authorization: `Bearer ${freshBearer}` },
      });
      if (!res.ok) {
        throw new Error('Could not export Excel sheet right now.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = summary?.excelFileName || 'Royal_Invite_Orders.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActionNotice(
        `Downloaded ${summary?.excelFileName || 'Royal_Invite_Orders.xlsx'} (23 columns, drafts excluded)!`,
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Excel export failed.');
    } finally {
      setExportingExcel(false);
    }
  };

  const pendingOrders = (summary?.orders || []).filter((o) => o.status !== 'paid');
  const pendingReviewCount =
    summary?.pendingPayments ??
    pendingOrders.filter((o) => o.status === 'pending' && o.utrNumber).length;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-8">
      <div className="min-w-0 overflow-hidden rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-4 sm:p-6 shadow-2xl space-y-5 text-[#f0f9ff]">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Hidden Owner Backend ·</span>
              <span className="font-script text-lg normal-case tracking-normal text-[#bae6fd] leading-none">
                SK
              </span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f0f9ff]">
              Payment Verification, Screenshots, Chat &amp; Excel
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {effectiveBearer && (
              <>
                <span className="px-2.5 py-1 rounded-lg bg-[#051438]/48 backdrop-blur-md border border-[#7dd3fc]/30 text-[#bae6fd] font-mono text-[11px] inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#38bdf8]" />
                  {summary?.excelFileName || 'Royal_Invite_Orders.xlsx'}
                </span>
                {(summary?.excelFailures ?? 0) > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-[#4f1d28] border border-[#c24d66]/55 text-[#f7a8b8] text-[10px] font-bold">
                    {summary?.excelFailures} Excel Sync Failed
                  </span>
                )}
                <button
                  type="button"
                  disabled={syncingExcel}
                  onClick={() => void handleSyncExcel()}
                  className="px-3 py-1.5 rounded-lg bg-[#0b2762]/48 backdrop-blur-md hover:bg-[#123886] border border-[#7dd3fc]/40 text-[#bae6fd] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingExcel ? 'animate-spin' : ''}`} />
                  {syncingExcel ? 'Syncing...' : 'Sync Excel'}
                </button>
                <button
                  type="button"
                  disabled={exportingExcel}
                  onClick={() => void handleExportExcel()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0e4596] hover:bg-[#0b5dc0] border border-[#38bdf8]/45 text-[#bae6fd] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exportingExcel ? 'Exporting...' : 'Export Excel (.xlsx)'}
                </button>
              </>
            )}
            {isOwner && onOpenChats && (
              <button
                type="button"
                onClick={onOpenChats}
                className="px-3.5 py-1.5 rounded-lg bg-[#0d4ea8] hover:bg-[#0866c0] border border-[#7dd3fc]/50 text-[#bae6fd] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Customer Chats Inbox
              </button>
            )}
            {isOwner && (
              <span className="px-3 py-1 rounded-full bg-[#0e4596] border border-[#38bdf8]/40 text-[#93d7ff] font-semibold">
                Owner Verified: {OWNER_EMAIL}
              </span>
            )}
            {onBackToStudio && (
              <button
                type="button"
                onClick={onBackToStudio}
                className="px-3 py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#0d2c6e]/48 backdrop-blur-md text-xs font-medium text-[#f0f9ff] hover:border-[#7dd3fc]/60 cursor-pointer"
              >
                Back to Customer Studio
              </button>
            )}
            {token && !isOwner && (
              <button
                type="button"
                onClick={() => onTokenChange('')}
                className="px-3 py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#0d2c6e]/48 backdrop-blur-md text-xs font-medium text-[#f0f9ff] hover:border-[#7dd3fc]/60 cursor-pointer"
              >
                Lock Console
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div className="p-3 rounded-xl bg-[#0c3070] border border-[#38bdf8]/40 text-xs font-semibold text-[#bae6fd] flex items-center justify-between gap-2">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice('')}
              className="text-[#bae6fd] hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!effectiveBearer ? (
          <div className="space-y-4">
            <div className="p-5 rounded-xl bg-[#0c2c6c]/48 backdrop-blur-md border border-[#38bdf8]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Recommended: Sign in with Owner Google ID
                </p>
                <p className="mt-1 text-xs text-[#b6d5f6]">
                  Sign in with <span className="font-mono font-semibold text-[#f0f9ff]">{OWNER_EMAIL}</span> to open the complete backend, view customer payment screenshots, confirm payments, and send auto-generated links straight to each customer&apos;s inbox.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loginWithGoogle({ promptOwnerChoice: false })}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/45 text-[#f0f9ff] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>

            <form
              onSubmit={handleAuthSubmit}
              className="p-4 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
            >
              <label className="flex-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
                  {status?.adminConfigured ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5" />
                  )}
                  {status?.adminConfigured
                    ? 'Or Unlock with Owner Passcode'
                    : 'First-Run Setup: Create Owner Passcode (min 6 characters)'}
                </span>
                <input
                  type="password"
                  required
                  minLength={status?.adminConfigured ? 1 : 6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter owner passcode"
                  className="w-full rounded-xl border border-[#7dd3fc]/25 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-sm text-[#f0f9ff] placeholder:text-[#7fa8d8] focus:outline-none focus:border-[#7dd3fc]"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#7dd3fc]/50 text-[#bae6fd] hover:bg-[#7dd3fc] hover:text-[#071a46] text-xs font-semibold tracking-wide cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                {submitting ? 'Verifying...' : 'Unlock with Passcode'}
              </button>
            </form>
            {authError && (
              <p className="text-xs font-medium text-[#f2859b]">{authError}</p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* 8 KPI Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/22">
                <p className="text-[10px] uppercase tracking-wider text-[#b6d5f6] font-bold">
                  Total Orders
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#f0f9ff] tabular-nums">
                  {summary?.totalOrders ?? 0}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#1a2429] border border-[#6a8ea6]/30">
                <p className="text-[10px] uppercase tracking-wider text-[#a9c8dc] font-bold">
                  Total Drafts
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#dcecf7] tabular-nums">
                  {summary?.totalDrafts ?? 0}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0c2966]/48 backdrop-blur-md border border-[#38bdf8]/28">
                <p className="text-[10px] uppercase tracking-wider text-[#93d7ff] font-bold">
                  Submitted Orders
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#e0f2fe] tabular-nums">
                  {summary?.submittedOrders ?? 0}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0b2454] border border-[#7dd3fc]/35">
                <p className="text-[10px] uppercase tracking-wider text-[#7dd3fc] font-bold">
                  Pending Payments
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#bae6fd] tabular-nums">
                  {pendingReviewCount}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0c2b68] border border-[#38bdf8]/38">
                <p className="text-[10px] uppercase tracking-wider text-[#7dd3fc] font-bold">
                  Approved Payments
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#bae6fd] tabular-nums">
                  {summary?.paidOrders ?? 0}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#2d171d] border border-[#c24d66]/38">
                <p className="text-[10px] uppercase tracking-wider text-[#f7a8b8] font-bold">
                  Rejected Payments
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#ffd2db] tabular-nums">
                  {summary?.rejectedOrders ?? 0}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0a204c] border border-[#7dd3fc]/40">
                <p className="text-[10px] uppercase tracking-wider text-[#bae6fd] font-bold">
                  Total Revenue
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#bae6fd] tabular-nums">
                  ₹{(summary?.totalRevenueInr ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#172736] border border-[#4a7ec7]/38">
                <p className="text-[10px] uppercase tracking-wider text-[#9fc2f5] font-bold">
                  Total Invitations Generated
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#cfe2ff] tabular-nums">
                  {summary?.totalInvites ?? 0}
                </p>
              </div>
            </div>

            {!isOwner && (
              <div className="p-3.5 rounded-xl bg-[#0b2454] border border-[#7dd3fc]/35 text-xs text-[#bae6fd]">
                Signed in via passcode. Sign in with your verified Google ID (<span className="font-mono font-semibold">{OWNER_EMAIL}</span>) so confirming an order also sends the real-time confirmation message &amp; unlocked link straight into each customer&apos;s Google Account Inbox.
              </div>
            )}

            {/* Pending Review Queue */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
                  Orders Pending Payment Check ({pendingOrders.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void loadOrders(effectiveBearer)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7dd3fc] hover:underline cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`}
                  />
                  Refresh Orders
                </button>
              </div>

              {pendingOrders.length === 0 ? (
                <p className="text-xs text-[#b6d5f6] py-4 px-4 rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/20">
                  No pending orders right now. When a customer pays ₹499 and submits their UTR + screenshot, it appears right here.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingOrders.map((ord) => {
                    const isRejected = ord.status === 'rejected';
                    const cat = getCategoryMeta(ord.eventCategory);
                    return (
                      <div
                        key={ord.razorpayOrderId}
                        className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs ${
                          isRejected
                            ? 'border-[#c24d66]/45 bg-[#2d171d]'
                            : 'border-[#7dd3fc]/30 bg-[#0c2966]/48 backdrop-blur-md'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          {ord.screenshotUrl ? (
                            <SecureScreenshotImg
                              src={ord.screenshotUrl}
                              bearerToken={effectiveBearer}
                              alt={`Screenshot ${ord.receipt} (${ord.ownerName || ord.bride})`}
                              className="w-20 h-20 object-cover rounded-lg border border-[#7dd3fc]/35"
                            />
                          ) : (
                            <div className="w-20 h-20 rounded-lg border border-dashed border-[#7dd3fc]/30 bg-[#081e4e]/48 backdrop-blur-md flex flex-col items-center justify-center text-[#9fc4ec] shrink-0">
                              <ImageIcon className="w-5 h-5" />
                              <span className="text-[9px] mt-0.5 text-center px-1">
                                No image
                              </span>
                            </div>
                          )}

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {ord.orderNumber && (
                                <span className="px-2 py-0.5 rounded bg-[#051438]/48 backdrop-blur-md border border-[#7dd3fc]/40 font-mono text-[11px] font-bold text-[#bae6fd]">
                                  {ord.orderNumber}
                                </span>
                              )}
                              <span className="font-semibold text-sm text-[#f0f9ff]">
                                {ord.bride}
                                {ord.groom ? ` — ${ord.groom}` : ''}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  isRejected
                                    ? 'bg-[#4f1d28] text-[#f7a8b8]'
                                    : ord.utrNumber
                                      ? 'bg-[#0f489c] text-[#93d7ff]'
                                      : 'bg-[#10326e] text-[#bae6fd]'
                                }`}
                              >
                                {isRejected
                                  ? 'Rejected'
                                  : ord.utrNumber
                                    ? 'Proof Submitted'
                                    : 'Awaiting UTR'}
                              </span>
                              <span className="font-bold text-[#bae6fd]">
                                ₹{ord.amountInr}
                              </span>
                            </div>

                            {ord.ownerEmail && (
                              <p className="text-[11px] text-[#dfeeff]">
                                Customer: <strong>{ord.ownerName || 'Guest'}</strong>{' '}
                                (<span className="font-mono">{ord.ownerEmail}</span>)
                              </p>
                            )}

                            <p className="text-[11px] text-[#b6d5f6]">
                              {cat.label} · <strong className="text-[#bae6fd]">{ord.designLabel || formatDesignLabel(ord.theme)}</strong> · Date: {ord.date} · Ref: <span className="font-mono">{ord.receipt}</span>
                            </p>

                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {ord.utrNumber && (
                                <span className="inline-block font-mono font-bold text-[#93d7ff] bg-[#0f489c] px-2 py-0.5 rounded">
                                  UTR: {ord.utrNumber}
                                </span>
                              )}
                              {ord.customerWhatsapp && (
                                <span className="text-[11px] text-[#b6d5f6]">
                                  WA: +{ord.customerWhatsapp}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#b6d5f6]">
                                <ImageIcon className="w-3 h-3 text-[#7dd3fc]" />
                                BG: {ord.backgroundMode === 'custom' ? 'Own Photo' : 'Demo'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#b6d5f6]">
                                <Music className="w-3 h-3 text-[#7dd3fc]" />
                                Song: {ord.musicMode === 'upload' ? 'Private Upload' : ord.musicLabel || ord.musicMode || 'Fixed'}
                              </span>
                            </div>
                            {isRejected && ord.rejectionReason && (
                              <p className="text-[11px] text-[#ffd2db] bg-[#3a1820]/80 border border-[#c24d66]/40 rounded-lg px-2.5 py-1 mt-1">
                                <strong>Rejection Reason:</strong> {ord.rejectionReason}
                                {ord.utrReleased && (
                                  <span className="ml-2 text-[#93d7ff] font-semibold">· UTR Released</span>
                                )}
                              </p>
                            )}
                            {ord.excelSyncStatus === 'failed' && (
                              <p className="text-[10px] text-[#f7a8b8]">
                                Excel sync failed — click &ldquo;Sync Excel&rdquo; above to retry.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setViewModalOrder(ord)}
                            className="px-3 py-2 rounded-lg border border-[#7dd3fc]/30 bg-[#081e4e]/48 backdrop-blur-md hover:bg-[#10347c] text-[#f0f9ff] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#7dd3fc]" />
                            View Order
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setChatOrder({
                                orderId: ord.razorpayOrderId,
                                orderNumber: ord.orderNumber,
                                receipt: ord.receipt,
                                title: ord.groom ? `${ord.bride} — ${ord.groom}` : ord.bride,
                                designLabel: ord.designLabel || formatDesignLabel(ord.theme),
                                status: ord.status,
                                customerUid: ord.ownerUid,
                              })
                            }
                            className="px-3 py-2 rounded-lg border border-[#7dd3fc]/40 bg-[#081e4e]/48 backdrop-blur-md hover:bg-[#10347c] text-[#bae6fd] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat
                          </button>
                          {isRejected && !ord.utrReleased && ord.utrNumber && (
                            <button
                              type="button"
                              disabled={releasingId === ord.razorpayOrderId}
                              onClick={() => void handleReleaseUtr(ord)}
                              className="px-3 py-2 rounded-lg border border-[#38bdf8]/45 bg-[#0c2b68] text-[#93d7ff] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              {releasingId === ord.razorpayOrderId ? 'Releasing...' : 'Release UTR'}
                            </button>
                          )}
                          {!isRejected && (
                            <button
                              type="button"
                              disabled={rejectingId === ord.razorpayOrderId}
                              onClick={() => {
                                setRejectModalOrder(ord);
                                setRejectReasonInput('');
                                setReleaseUtrChecked(false);
                              }}
                              className="px-3 py-2 rounded-lg border border-[#c24d66]/50 bg-[#2a161b] text-[#f7a8b8] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={approvingId === ord.razorpayOrderId}
                            onClick={() => setApproveModalOrder(ord)}
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/45 text-[#f0f9ff] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {approvingId === ord.razorpayOrderId
                              ? 'Generating...'
                              : 'Approve Payment'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Standalone Quick Link Generator */}
            <div className="rounded-2xl border border-[#7dd3fc]/30 bg-[#081e4e]/48 backdrop-blur-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
                    Quick Link Generator (Manual / Direct Orders)
                  </h3>
                  <p className="text-[11px] text-[#b6d5f6]">
                    Create a working Guest URL &amp; private Edit URL anytime — works for weddings, 3D weddings, and single-name events.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGenOpen((v) => !v)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0d54b5] hover:bg-[#0967c2] border border-[#7dd3fc]/50 text-xs font-semibold text-[#bae6fd] cursor-pointer"
                >
                  {genOpen ? 'Hide Generator' : '+ Generate New Link'}
                </button>
              </div>

              {genOpen && (
                <form onSubmit={handleGenerateStandaloneLink} className="space-y-3 pt-2 border-t border-[#7dd3fc]/18">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <select
                      value={genCategory}
                      onChange={(e) => setGenCategory(e.target.value as EventCategory)}
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    >
                      {EVENT_CATEGORIES.map((c) => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                    <select
                      value={genTheme}
                      onChange={(e) => setGenTheme(e.target.value)}
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    >
                      {THEME_LIST.map((t, i) => (
                        <option key={t.key} value={t.key}>#{i + 1} — {t.name}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md text-[#bae6fd] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genIs3D}
                        onChange={(e) => setGenIs3D(e.target.checked)}
                        className="accent-[#7dd3fc]"
                      />
                      <span>Enable 3D Cinematic</span>
                    </label>
                  </div>

                  {genIs3D && (
                    <select
                      value={gen3DPreset}
                      onChange={(e) => setGen3DPreset(e.target.value)}
                      className="w-full rounded-lg border border-[#7dd3fc]/30 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-xs text-[#f0f9ff]"
                    >
                      {CINEMATIC_3D_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          3D #{p.number} — {p.title}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    <input
                      required
                      value={genBride}
                      onChange={(e) => setGenBride(e.target.value)}
                      placeholder="Bride / Event Title *"
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    />
                    <input
                      required={genCategory === 'wedding-nikah' || genCategory === 'wedding-hindu'}
                      value={genGroom}
                      onChange={(e) => setGenGroom(e.target.value)}
                      placeholder="Groom (optional for non-wedding)"
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    />
                    <input
                      required
                      type="date"
                      value={genDate}
                      onChange={(e) => setGenDate(e.target.value)}
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    />
                    <input
                      required
                      value={genVenue}
                      onChange={(e) => setGenVenue(e.target.value)}
                      placeholder="Venue / Hall Name *"
                      className="rounded-lg border border-[#7dd3fc]/25 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-[#f0f9ff]"
                    />
                  </div>

                  {genError && <p className="text-xs text-[#f2859b]">{genError}</p>}

                  <button
                    type="submit"
                    disabled={genLoading}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] border border-[#7dd3fc]/55 text-xs font-semibold text-[#f0f9ff] cursor-pointer disabled:opacity-50"
                  >
                    {genLoading ? 'Generating Link...' : 'Generate Permanent Guest & Edit Links'}
                  </button>

                  {genResult && (
                    <div className="p-3 rounded-xl bg-[#0c2e6c] border border-[#38bdf8]/40 space-y-2 text-xs">
                      <p className="font-semibold text-[#bae6fd]">Link Generated Successfully!</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] break-all text-[#f0f9ff] flex-1">{genResult.url}</span>
                        <button type="button" onClick={() => void copyUrl(genResult.url, `new-g-${genResult.slug}`)} className="px-2.5 py-1 rounded bg-[#051438]/48 backdrop-blur-md text-[#bae6fd] cursor-pointer">
                          {copiedId === `new-g-${genResult.slug}` ? 'Copied!' : 'Copy Guest'}
                        </button>
                        <button type="button" onClick={() => void copyUrl(genResult.editUrl, `new-e-${genResult.slug}`)} className="px-2.5 py-1 rounded bg-[#051438]/48 backdrop-blur-md text-[#e0f0ff] cursor-pointer">
                          {copiedId === `new-e-${genResult.slug}` ? 'Copied!' : 'Copy Edit'}
                        </button>
                        <a href={genResult.url} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded bg-[#0369c9] text-white inline-flex items-center gap-1">
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Active Confirmed Links Archive */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc] mb-3">
                Confirmed &amp; Active Invitation Links ({summary?.invites.length ?? 0})
              </h3>
              {(summary?.invites.length ?? 0) === 0 ? (
                <p className="text-xs text-[#b6d5f6]">
                  Confirmed customer links will be archived here permanently.
                </p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {summary?.invites.map((inv) => (
                    <div
                      key={inv.slug}
                      className="p-3 rounded-xl border border-[#7dd3fc]/20 bg-[#0b2762]/48 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        {inv.orderNumber && (
                          <span className="mr-2 px-1.5 py-0.5 rounded bg-[#051438]/48 backdrop-blur-md border border-[#7dd3fc]/35 font-mono text-[10px] font-bold text-[#bae6fd]">
                            {inv.orderNumber}
                          </span>
                        )}
                        <span className="font-semibold text-[#f0f9ff]">
                          {inv.bride} &amp; {inv.groom}
                        </span>{' '}
                        <span className="text-[#7dd3fc] font-medium">
                          · Active (₹{inv.priceInr})
                        </span>
                        <p className="text-[11px] text-[#b6d5f6] break-words">
                          <span className="text-[#bae6fd]">{inv.designLabel || formatDesignLabel(inv.theme)}</span> · {inv.date}
                          {inv.customerWhatsapp ? ` · WA +${inv.customerWhatsapp}` : ''}
                          {inv.paymentId ? ` · ${inv.paymentId}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {inv.paymentOrderId && (
                          <button
                            type="button"
                            onClick={() => {
                              const matched = summary?.orders.find(
                                (o) => o.razorpayOrderId === inv.paymentOrderId,
                              );
                              setChatOrder({
                                orderId: inv.paymentOrderId!,
                                orderNumber: inv.orderNumber,
                                receipt: inv.paymentId || inv.slug,
                                title: inv.groom ? `${inv.bride} — ${inv.groom}` : inv.bride,
                                designLabel: inv.designLabel || formatDesignLabel(inv.theme),
                                status: 'paid',
                                customerUid: matched?.ownerUid,
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#7dd3fc]/40 bg-[#081e4e]/48 backdrop-blur-md hover:bg-[#10347c] text-[#bae6fd] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            Chat
                          </button>
                        )}
                        {inv.whatsappSendUrl && (
                          <a
                            href={inv.whatsappSendUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-[#1f7a44] hover:bg-[#248e4f] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                            Send WA
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void copyUrl(inv.url, `g-${inv.slug}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#081e4e]/48 backdrop-blur-md text-[11px] font-semibold text-[#bae6fd] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `g-${inv.slug}` ? (
                            <Check className="w-3 h-3 text-[#7dd3fc]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Guest URL
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyUrl(inv.editUrl, `e-${inv.slug}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#7dd3fc]/30 bg-[#081e4e]/48 backdrop-blur-md text-[11px] font-semibold text-[#f0f9ff] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `e-${inv.slug}` ? (
                            <Check className="w-3 h-3 text-[#7dd3fc]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Edit URL
                        </button>
                        <a
                          href={inv.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-[#0369c9] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          Open
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <details className="rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/20 px-4 py-2.5 text-xs text-[#b6d5f6]">
              <summary className="font-semibold text-[#f0f9ff] cursor-pointer">
                Payment Mode Info
              </summary>
              <div className="mt-2 space-y-1 text-[11px]">
                <p>
                  Active Mode: <strong className="text-[#bae6fd]">Fixed SK Google Pay QR (₹{status?.priceInr ?? 499})</strong> — manual owner verification only. Approving an order immediately generates the permanent guest link + private edit link and syncs <span className="font-mono text-[#bae6fd]">Royal_Invite_Orders.xlsx</span>.
                </p>
              </div>
            </details>
          </div>
        )}
      </div>

      {chatOrder && (
        <OrderChatModal
          orderId={chatOrder.orderId}
          orderNumber={chatOrder.orderNumber}
          receipt={chatOrder.receipt}
          title={chatOrder.title}
          designLabel={chatOrder.designLabel}
          status={chatOrder.status}
          senderRole="owner"
          customerUid={chatOrder.customerUid}
          bearerToken={effectiveBearer}
          onClose={() => setChatOrder(null)}
        />
      )}

      {/* Approve Payment Confirmation Modal */}
      {approveModalOrder && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#38bdf8]/45 bg-[#081e4e]/48 backdrop-blur-md shadow-2xl p-5 space-y-4 text-[#f0f9ff]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#93d7ff]">
                Confirm Payment Approval?
              </h3>
              <button
                type="button"
                onClick={() => setApproveModalOrder(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-[#06163c]/48 backdrop-blur-md border border-[#7dd3fc]/22 p-3.5 space-y-1.5 text-xs">
              <p><strong>Order:</strong> {approveModalOrder.orderNumber} · <span className="font-mono">{approveModalOrder.receipt}</span></p>
              <p><strong>Customer:</strong> {approveModalOrder.ownerName || 'Guest'} ({approveModalOrder.ownerEmail || 'N/A'})</p>
              <p><strong>Invitation:</strong> {approveModalOrder.bride}{approveModalOrder.groom ? ` — ${approveModalOrder.groom}` : ''}</p>
              <p><strong>Amount:</strong> <span className="text-[#bae6fd] font-bold">₹{approveModalOrder.amountInr}</span></p>
              <p><strong>UTR Number:</strong> <span className="font-mono text-[#93d7ff]">{approveModalOrder.utrNumber || 'Not entered'}</span></p>
            </div>
            {approveModalOrder.screenshotUrl && (
              <div className="flex justify-center bg-[#04102e]/48 backdrop-blur-md rounded-xl p-2 border border-[#7dd3fc]/20">
                <SecureScreenshotImg
                  src={approveModalOrder.screenshotUrl}
                  bearerToken={effectiveBearer}
                  alt={`Screenshot ${approveModalOrder.receipt}`}
                  className="max-h-48 w-auto rounded-lg object-contain"
                />
              </div>
            )}
            <p className="text-[11px] text-[#b6d5f6]">
              Approving will permanently generate the shareable guest link + private edit link, notify the customer, and update <span className="font-mono text-[#bae6fd]">Royal_Invite_Orders.xlsx</span>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveModalOrder(null)}
                className="px-4 py-2 rounded-xl border border-[#7dd3fc]/30 text-xs font-semibold text-[#b6d5f6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approvingId === approveModalOrder.razorpayOrderId}
                onClick={() => void handleMarkPaid(approveModalOrder)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#38bdf8]/50 text-[#f0f9ff] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {approvingId === approveModalOrder.razorpayOrderId
                  ? 'Approving...'
                  : 'Yes, Approve & Generate Link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Order Modal with Rejection Reason & Optional UTR Release */}
      {rejectModalOrder && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#c24d66]/55 bg-[#1b1215] shadow-2xl p-5 space-y-4 text-[#f0f9ff]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#f7a8b8]">
                Reject Order {rejectModalOrder.receipt}
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalOrder(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1.5 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#f7a8b8] text-[10px]">
                Rejection Reason (shown to customer &amp; saved in Excel) *
              </span>
              <textarea
                rows={3}
                maxLength={300}
                placeholder="e.g. UTR not found in Google Pay statement or screenshot amount mismatch."
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                className="w-full rounded-xl border border-[#c24d66]/45 bg-[#110c0e] px-3 py-2 text-xs text-[#f0f9ff] placeholder:text-[#8f7178] focus:outline-none focus:border-[#f7a8b8]"
              />
            </label>
            {rejectModalOrder.utrNumber && (
              <label className="flex items-start gap-2 text-xs text-[#e3d2d6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={releaseUtrChecked}
                  onChange={(e) => setReleaseUtrChecked(e.target.checked)}
                  className="mt-0.5 accent-[#38bdf8]"
                />
                <span>
                  Release UTR (<span className="font-mono">{rejectModalOrder.utrNumber}</span>) for reuse later. Leave unchecked to keep it blocked from duplicate submissions.
                </span>
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalOrder(null)}
                className="px-4 py-2 rounded-xl border border-white/20 text-xs font-semibold text-[#d9c7cb] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectingId === rejectModalOrder.razorpayOrderId || !rejectReasonInput.trim()}
                onClick={() =>
                  void handleRejectOrder(
                    rejectModalOrder,
                    rejectReasonInput,
                    releaseUtrChecked,
                  )
                }
                className="px-4 py-2 rounded-xl bg-[#7d2438] hover:bg-[#962b43] border border-[#f7a8b8]/45 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {rejectingId === rejectModalOrder.razorpayOrderId
                  ? 'Rejecting...'
                  : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Full Order Detail Modal */}
      {viewModalOrder && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-[#7dd3fc]/35 bg-[#081e4e]/48 backdrop-blur-md shadow-2xl p-5 space-y-4 text-[#f0f9ff] my-auto">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
                  Order Details · {viewModalOrder.orderNumber || ''}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#f0f9ff]">
                  {viewModalOrder.bride}{viewModalOrder.groom ? ` — ${viewModalOrder.groom}` : ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewModalOrder(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-[#06163c]/48 backdrop-blur-md border border-[#7dd3fc]/22 p-3.5 text-xs">
              <div><span className="text-[#9fc4ec] block text-[10px]">Order Ref</span><span className="font-mono">{viewModalOrder.receipt}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Amount</span><span className="text-[#bae6fd] font-bold">₹{viewModalOrder.amountInr}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Customer</span><span>{viewModalOrder.ownerName || 'Guest'}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Email</span><span className="font-mono break-all">{viewModalOrder.ownerEmail || '—'}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">WhatsApp</span><span>{viewModalOrder.customerWhatsapp ? `+${viewModalOrder.customerWhatsapp}` : '—'}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Event Date</span><span>{viewModalOrder.date || '—'}</span></div>
              <div className="sm:col-span-2"><span className="text-[#9fc4ec] block text-[10px]">Venue</span><span>{viewModalOrder.venue || '—'}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Design</span><span className="text-[#bae6fd]">{viewModalOrder.designLabel || formatDesignLabel(viewModalOrder.theme)}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">UTR</span><span className="font-mono text-[#93d7ff]">{viewModalOrder.utrNumber || 'Not entered'}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Payment Status</span><span>{viewModalOrder.paymentStatus || viewModalOrder.status}</span></div>
              <div><span className="text-[#9fc4ec] block text-[10px]">Excel Sync</span><span className={viewModalOrder.excelSyncStatus === 'failed' ? 'text-[#f7a8b8]' : 'text-[#93d7ff]'}>{viewModalOrder.excelSyncStatus || (viewModalOrder.submitted ? 'Pending' : 'Draft')}</span></div>
            </div>
            {viewModalOrder.rejectionReason && (
              <div className="p-3 rounded-xl bg-[#2d171d] border border-[#c24d66]/45 text-xs text-[#ffd2db]">
                <strong>Rejection Reason:</strong> {viewModalOrder.rejectionReason}
              </div>
            )}
            {viewModalOrder.screenshotUrl && (
              <div className="bg-[#04102e]/48 backdrop-blur-md rounded-xl p-2 border border-[#7dd3fc]/22 flex justify-center">
                <SecureScreenshotImg
                  src={viewModalOrder.screenshotUrl}
                  bearerToken={effectiveBearer}
                  alt={`Screenshot ${viewModalOrder.receipt}`}
                  className="max-h-60 w-auto rounded-lg object-contain"
                />
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {viewModalOrder.url && (
                <a
                  href={viewModalOrder.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#0369c9] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  Open Invitation <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setViewModalOrder(null)}
                className="px-4 py-2 rounded-xl border border-[#7dd3fc]/30 text-xs font-semibold text-[#b6d5f6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
