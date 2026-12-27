import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { verifyBeforeUpdateEmail } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  formatDesignLabel,
  getCategoryMeta,
  type EventCategory,
} from '../types/invite';
import { useAuth } from './AuthContext';
import { OrderChatModal } from './OrderChatModal';
import { SecureScreenshotImg } from './SecureScreenshotImg';

interface FirestoreOrderDoc {
  id: string;
  receipt: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  customerWhatsapp: string;
  utrNumber: string;
  screenshotUrl: string;
  screenshotName?: string;
  eventCategory: EventCategory;
  theme: string;
  title: string;
  eventDate: string;
  backgroundMode: 'demo' | 'custom';
  backgroundUrl?: string;
  musicMode: 'demo' | 'library' | 'upload' | 'custom' | 'off';
  musicLabel?: string;
  amountInr: number;
  status: 'pending' | 'paid' | 'rejected';
  tokenStatus: 'pending' | 'consumed' | 'revoked';
  guestUrl?: string;
  editUrl?: string;
  slug?: string;
  ownerNote?: string;
  rejectionReason?: string;
  paymentStatus?: string;
  orderStatus?: string;
  invitationStatus?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface FirestoreNotificationDoc {
  id: string;
  orderId: string;
  ownerUid: string;
  type: 'order_received' | 'payment_confirmed' | 'payment_rejected' | 'message_from_sk';
  title: string;
  message: string;
  guestUrl?: string;
  editUrl?: string;
  read: boolean;
  createdAt?: Timestamp | null;
}

export interface SavedPaymentDraftSummary {
  receipt: string;
  amountInr: number;
  utrNumber: string;
  screenshotUploaded: boolean;
  screenshotName?: string;
}

function formatTs(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface AccountPanelProps {
  onOpenOwnerBackend: () => void;
  onStartCustomize: () => void;
  onUnreadCountChange?: (count: number) => void;
  savedPaymentDraft?: SavedPaymentDraftSummary | null;
  onResumePaymentDraft?: () => void;
  onDiscardPaymentDraft?: () => void;
}

export const AccountPanel: React.FC<AccountPanelProps> = ({
  onOpenOwnerBackend,
  onStartCustomize,
  onUnreadCountChange,
  savedPaymentDraft,
  onResumePaymentDraft,
  onDiscardPaymentDraft,
}) => {
  const { user, loading, isOwner, openLoginModal, logout, getToken, authError } = useAuth();
  const [orders, setOrders] = useState<FirestoreOrderDoc[]>([]);
  const [serverOrderMeta, setServerOrderMeta] = useState<
    Record<
      string,
      {
        status?: 'pending' | 'paid' | 'rejected';
        utrNumber?: string;
        screenshotUrl?: string;
        rejectionReason?: string;
        paymentStatus?: string;
        orderStatus?: string;
        invitationStatus?: string;
        guestUrl?: string;
        editUrl?: string;
      }
    >
  >({});
  const [notifications, setNotifications] = useState<FirestoreNotificationDoc[]>([]);
  const [bearerToken, setBearerToken] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [loadErr, setLoadErr] = useState('');
  const [activeTab, setActiveTab] = useState<'orders' | 'profile'>('orders');
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profilePhoneVerified, setProfilePhoneVerified] = useState(false);
  const [smsOtpConfigured, setSmsOtpConfigured] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [expandedChatOrderId, setExpandedChatOrderId] = useState<string | null>(null);
  const [resubmitOrderId, setResubmitOrderId] = useState<string | null>(null);
  const [resubmitUtr, setResubmitUtr] = useState('');
  const [resubmitFile, setResubmitFile] = useState<File | null>(null);
  const [resubmitPreview, setResubmitPreview] = useState('');
  const [resubmitSubmitting, setResubmitSubmitting] = useState(false);
  const [resubmitError, setResubmitError] = useState('');
  const [resubmitSuccessMsg, setResubmitSuccessMsg] = useState('');

  const refreshServerOrders = async (tok: string) => {
    try {
      const ordRes = await fetch('/api/customer/orders', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (!ordRes.ok) return;
      const ordJson = (await ordRes.json()) as {
        orders?: Array<{
          orderId: string;
          status?: 'pending' | 'paid' | 'rejected';
          utrNumber?: string;
          screenshotUrl?: string;
          rejectionReason?: string;
          paymentStatus?: string;
          orderStatus?: string;
          invitationStatus?: string;
          guestUrl?: string;
          editUrl?: string;
        }>;
      };
      const map: Record<
        string,
        {
          status?: 'pending' | 'paid' | 'rejected';
          utrNumber?: string;
          screenshotUrl?: string;
          rejectionReason?: string;
          paymentStatus?: string;
          orderStatus?: string;
          invitationStatus?: string;
          guestUrl?: string;
          editUrl?: string;
        }
      > = {};
      for (const row of ordJson.orders || []) {
        map[row.orderId] = {
          status: row.status,
          utrNumber: row.utrNumber,
          screenshotUrl: row.screenshotUrl,
          rejectionReason: row.rejectionReason,
          paymentStatus: row.paymentStatus,
          orderStatus: row.orderStatus,
          invitationStatus: row.invitationStatus,
          guestUrl: row.guestUrl,
          editUrl: row.editUrl,
        };
      }
      setServerOrderMeta(map);
    } catch {
      // Firestore listener still provides real-time orders/inbox
    }
  };

  useEffect(() => {
    if (!user) {
      setBearerToken('');
      setOrders([]);
      setNotifications([]);
      onUnreadCountChange?.(0);
      return;
    }

    let cancelled = false;
    getToken().then(async (tok) => {
      if (cancelled || !tok) return;
      setBearerToken(tok);

      // Load authoritative customer profile + order metadata
      try {
        const profRes = await fetch('/api/customer/profile', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (!cancelled && profRes.ok) {
          const profJson = (await profRes.json()) as {
            profile?: { displayName?: string; phone?: string; phoneVerified?: boolean };
            smsOtpConfigured?: boolean;
          };
          if (profJson.profile) {
            setProfileName(profJson.profile.displayName || user.displayName || '');
            setProfilePhone(profJson.profile.phone || '');
            setProfilePhoneVerified(Boolean(profJson.profile.phoneVerified));
          }
          setSmsOtpConfigured(Boolean(profJson.smsOtpConfigured));
        }
      } catch {
        // ignore profile fetch failure
      }
      if (!cancelled) {
        await refreshServerOrders(tok);
      }
    });

    const ordersQ = query(
      collection(db, 'orders'),
      where('ownerUid', '==', user.uid),
      limit(40),
    );
    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreOrderDoc, 'id'>) }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
        setOrders(list);
      },
      (err) => {
        setLoadErr('Unable to load your orders right now.');
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch {
          // logged
        }
      },
    );

    const notifQ = query(
      collection(db, 'users', user.uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const unsubNotif = onSnapshot(
      notifQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FirestoreNotificationDoc, 'id'>),
        }));
        setNotifications(list);
        onUnreadCountChange?.(list.filter((n) => !n.read).length);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/notifications`);
        } catch {
          // logged
        }
      },
    );

    return () => {
      cancelled = true;
      unsubOrders();
      unsubNotif();
    };
  }, [user, getToken, onUnreadCountChange]);

  const markRead = async (notif: FirestoreNotificationDoc) => {
    if (!user || notif.read) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'notifications', notif.id), {
        read: true,
      });
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${user.uid}/notifications/${notif.id}`,
        );
      } catch {
        // ignore UI block
      }
    }
  };

  const copyText = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // ignore clipboard blocked
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const tok = await getToken();
      if (!tok) throw new Error('Please sign in again to save your profile.');
      const res = await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({
          displayName: profileName.trim(),
          phone: profilePhone.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: { displayName?: string; phone?: string; phoneVerified?: boolean };
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not update profile.');
      }
      if (json.profile?.displayName) setProfileName(json.profile.displayName);
      setProfileMsg({ type: 'ok', text: 'Profile saved successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRequestEmailChange = async () => {
    if (!user) return;
    const trimmed = newEmailInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setProfileMsg({ type: 'err', text: 'Enter a valid new email address first.' });
      return;
    }
    setProfileMsg(null);
    setEmailSending(true);
    try {
      await verifyBeforeUpdateEmail(user, trimmed);
      setNewEmailInput('');
      setProfileMsg({
        type: 'ok',
        text: `Verification link sent to ${trimmed}. Click that link to confirm your new email.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email update failed.';
      setProfileMsg({
        type: 'err',
        text: /recent-login/i.test(msg)
          ? 'For security, please sign out and sign back in before changing your email address.'
          : msg,
      });
    } finally {
      setEmailSending(false);
    }
  };

  const handleResubmitFileSelect = (file: File | undefined) => {
    if (!file) return;
    const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMime.includes(file.type.toLowerCase()) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setResubmitError('Only JPG, JPEG, PNG, or WebP payment screenshots are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResubmitError('Payment screenshot must be under 5 MB.');
      return;
    }
    setResubmitError('');
    setResubmitFile(file);
    const reader = new FileReader();
    reader.onload = () => setResubmitPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleResubmitProof = async (orderId: string) => {
    setResubmitError('');
    setResubmitSuccessMsg('');
    const cleanUtr = resubmitUtr.trim().replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{8,30}$/.test(cleanUtr)) {
      setResubmitError('Enter a valid UTR / reference number (8–30 letters or digits).');
      return;
    }
    if (!resubmitFile) {
      setResubmitError('Please attach your new payment screenshot before resubmitting.');
      return;
    }
    setResubmitSubmitting(true);
    try {
      const tok = await getToken();
      if (!tok) throw new Error('Please sign in again and retry.');
      setBearerToken(tok);

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read screenshot file.'));
        reader.readAsDataURL(resubmitFile);
      });

      const upRes = await fetch('/api/uploads/screenshot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({ dataUrl, fileName: resubmitFile.name }),
      });
      const upJson = (await upRes.json()) as {
        url?: string;
        originalName?: string;
        error?: string;
      };
      if (!upRes.ok || !upJson.url) {
        throw new Error(upJson.error || 'Could not upload screenshot.');
      }

      const res = await fetch('/api/customer/resubmit-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({
          orderId,
          utrNumber: cleanUtr,
          screenshotUrl: upJson.url,
          screenshotName: upJson.originalName || resubmitFile.name,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not resubmit payment proof.');
      }

      await refreshServerOrders(tok);
      setResubmitOrderId(null);
      setResubmitUtr('');
      setResubmitFile(null);
      setResubmitPreview('');
      setResubmitSuccessMsg('Payment proof resubmitted! SK will verify it soon.');
    } catch (err) {
      setResubmitError(err instanceof Error ? err.message : 'Unable to resubmit payment proof.');
    } finally {
      setResubmitSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-[#b6d5f6]">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 py-14">
        <div className="rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0f3278] border border-[#7dd3fc]/35 flex items-center justify-center text-[#7dd3fc]">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#f0f9ff]">
            My Orders &amp; Inbox
          </h2>
          <p className="text-sm text-[#b6d5f6] max-w-sm mx-auto">
            Sign in with Google or Email OTP link to track your invitation orders, chat live with SK, receive confirmation messages, and get your permanent shareable link.
          </p>
          {authError && (
            <p className="text-xs font-medium text-[#f28b8b]">{authError}</p>
          )}
          <button
            type="button"
            onClick={() => openLoginModal()}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] hover:from-[#0482cf] hover:to-[#0864c4] border border-[#7dd3fc]/40 text-[#f0f9ff] text-sm font-semibold shadow-lg transition-colors cursor-pointer"
          >
            <span>Login / Register</span>
          </button>
        </div>
      </section>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Account Profile Header */}
      <div className="rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-5 sm:p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Customer'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full border border-[#7dd3fc]/45 object-cover shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#0e58bc] text-[#7dd3fc] border border-[#7dd3fc]/40 flex items-center justify-center font-display text-xl font-bold shrink-0">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#f0f9ff] truncate">
              {user.displayName || 'Royal Guest'}
            </h2>
            <p className="text-xs text-[#b6d5f6] font-mono truncate">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <button
              type="button"
              onClick={onOpenOwnerBackend}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e58bc] border border-[#7dd3fc]/50 text-[#bae6fd] text-xs font-semibold hover:bg-[#066ec9] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Open Owner Backend
            </button>
          )}
          <button
            type="button"
            onClick={onStartCustomize}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#7dd3fc]/30 bg-[#0d2c6e]/48 backdrop-blur-md text-xs font-semibold text-[#f0f9ff] hover:border-[#7dd3fc]/60 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
            New Invitation
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#c24d66]/40 bg-[#2a161b] text-xs font-semibold text-[#f2a3b3] hover:bg-[#381d24] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {loadErr && (
        <p className="text-xs font-medium text-[#f28b8b]">{loadErr}</p>
      )}

      {/* Clean Tab Switcher: Orders & Inbox | My Profile */}
      <div className="flex items-center gap-2 border-b border-[#7dd3fc]/20 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === 'orders'
              ? 'bg-[#0369c9] text-[#bae6fd] border border-[#7dd3fc]/45'
              : 'text-[#b6d5f6] hover:text-[#f0f9ff] hover:bg-white/5 border border-transparent'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Orders &amp; Inbox ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === 'profile'
              ? 'bg-[#0369c9] text-[#bae6fd] border border-[#7dd3fc]/45'
              : 'text-[#b6d5f6] hover:text-[#f0f9ff] hover:bg-white/5 border border-transparent'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>My Profile</span>
        </button>
      </div>

      {activeTab === 'profile' && (
        <div className="rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-5 sm:p-6 shadow-xl space-y-5">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#f0f9ff] flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-[#7dd3fc]" />
              <span>Customer Profile &amp; Verification</span>
            </h3>
            <p className="text-xs text-[#b6d5f6] mt-1">
              Update your name or request a verified email change. Mobile number updates require real SMS OTP verification.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
                Full Name
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-[#7dd3fc]/28 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-sm text-[#f0f9ff] focus:outline-none focus:border-[#7dd3fc]"
              />
            </label>

            <label className="block">
              <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Mobile Number
                </span>
                <span className="text-[9px] font-semibold normal-case text-[#7dd3fc]">
                  {profilePhoneVerified
                    ? 'Verified'
                    : smsOtpConfigured
                      ? 'SMS OTP Required'
                      : 'SMS OTP Not Configured'}
                </span>
              </span>
              <input
                type="tel"
                inputMode="tel"
                maxLength={20}
                placeholder="10-digit mobile number"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full rounded-xl border border-[#7dd3fc]/28 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2.5 text-sm text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
              />
              {!smsOtpConfigured && (
                <span className="block text-[10px] text-[#7dd3fc] mt-1">
                  Real SMS OTP provider is not configured yet, so changing your phone number is paused for security.
                </span>
              )}
            </label>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={profileSaving}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/45 text-[#f0f9ff] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {profileSaving ? 'Saving...' : 'Save Profile Name'}
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-[#7dd3fc]/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#b6d5f6]">
                <Mail className="w-3.5 h-3.5 text-[#7dd3fc]" />
                Current Verified Email:{' '}
                <strong className="font-mono text-[#f0f9ff]">{user.email}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#0f489c] text-[#93d7ff] text-[10px] font-bold">
                Verified
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                placeholder="Enter new email to receive verification link"
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                className="flex-1 rounded-xl border border-[#7dd3fc]/25 bg-[#071a46]/48 backdrop-blur-md px-3.5 py-2 text-xs text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
              />
              <button
                type="button"
                disabled={emailSending}
                onClick={() => void handleRequestEmailChange()}
                className="px-4 py-2 rounded-xl border border-[#7dd3fc]/40 bg-[#0d2c6e]/48 backdrop-blur-md hover:bg-[#123a8a] text-[#bae6fd] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {emailSending ? 'Sending...' : 'Send Email Verification'}
              </button>
            </div>
          </div>

          {profileMsg && (
            <div
              role="status"
              className={`p-3 rounded-xl border text-xs font-medium ${
                profileMsg.type === 'ok'
                  ? 'border-[#38bdf8]/40 bg-[#0c2b68] text-[#bae6fd]'
                  : 'border-[#c24d66]/45 bg-[#2d171d] text-[#ffd2db]'
              }`}
            >
              {profileMsg.text}
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
      <>
      {/* Incomplete Payment Draft Banner (autosaved UTR / screenshot before final submit) */}
      {savedPaymentDraft && onResumePaymentDraft && (
        <div className="rounded-2xl border border-[#7dd3fc]/55 bg-gradient-to-r from-[#0b2454] via-[#0d2a68] to-[#0b255e] p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#bae6fd]">
              <RotateCcw className="w-3.5 h-3.5" />
              Incomplete Payment Draft Saved
            </p>
            <h3 className="font-display text-lg font-semibold text-[#f0f9ff]">
              Continue Payment &amp; Submit Your Order (₹{savedPaymentDraft.amountInr})
            </h3>
            <p className="text-xs text-[#c6e0fc]">
              Order Ref: <span className="font-mono text-[#bae6fd]">{savedPaymentDraft.receipt}</span> · UTR:{' '}
              <span className="font-mono text-[#93d7ff]">
                {savedPaymentDraft.utrNumber || 'Not entered yet'}
              </span>{' '}
              · Screenshot:{' '}
              <span className={savedPaymentDraft.screenshotUploaded ? 'text-[#93d7ff]' : 'text-[#7dd3fc]'}>
                {savedPaymentDraft.screenshotUploaded
                  ? savedPaymentDraft.screenshotName || 'Uploaded'
                  : 'Required'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumePaymentDraft}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] hover:from-[#0ea5e9] hover:to-[#0767c8] border border-[#7dd3fc]/55 text-[#f0f9ff] text-xs font-bold cursor-pointer shadow-md"
            >
              Continue Payment &amp; Submit
            </button>
            {onDiscardPaymentDraft && (
              <button
                type="button"
                onClick={onDiscardPaymentDraft}
                className="px-3 py-2.5 rounded-xl border border-[#7dd3fc]/25 bg-[#081e4e]/48 backdrop-blur-md hover:bg-[#0e2e70]/48 backdrop-blur-md text-[#b6d5f6] text-xs font-semibold cursor-pointer"
              >
                Discard
              </button>
            )}
          </div>
        </div>
      )}

      {resubmitSuccessMsg && (
        <div className="p-3.5 rounded-xl border border-[#38bdf8]/45 bg-[#0a265e]/48 backdrop-blur-md text-xs font-medium text-[#bae6fd]">
          {resubmitSuccessMsg}
        </div>
      )}

      {/* Confirmation Messages Inbox */}
      <div className="rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#f0f9ff] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#7dd3fc]" />
            <span>Confirmation Messages &amp; Unlocked Links</span>
          </h3>
          {unreadCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#7dd3fc] text-[#061842] text-[11px] font-bold">
              {unreadCount} new
            </span>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-[#b6d5f6] py-3">
            No messages yet. Once you submit a payment proof, updates and your auto-generated shareable invitation link will appear right here.
          </p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const isConfirmed = n.type === 'payment_confirmed';
              const isRejected = n.type === 'payment_rejected';
              const isSkMsg = n.type === 'message_from_sk';
              return (
                <div
                  key={n.id}
                  onClick={() => void markRead(n)}
                  className={`p-4 rounded-xl border text-xs transition-colors ${
                    isConfirmed
                      ? 'border-[#38bdf8]/45 bg-[#0a265e]/48 backdrop-blur-md'
                      : isRejected
                        ? 'border-[#c24d66]/45 bg-[#2d171d]'
                        : isSkMsg
                          ? 'border-[#7dd3fc]/45 bg-[#0b2864]/48 backdrop-blur-md'
                          : 'border-[#7dd3fc]/25 bg-[#0c2966]/48 backdrop-blur-md'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {isConfirmed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
                      ) : isRejected ? (
                        <XCircle className="w-4 h-4 text-[#f2859b] shrink-0 mt-0.5" />
                      ) : isSkMsg ? (
                        <MessageSquare className="w-4 h-4 text-[#bae6fd] shrink-0 mt-0.5" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-[#f0f9ff]">
                          {n.title}{' '}
                          {!n.read && (
                            <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-[#7dd3fc] text-[#061842] text-[9px] font-bold uppercase">
                              New
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-[#c6e0fc] leading-relaxed">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[10px] text-[#9fc4ec]">
                          {formatTs(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {n.guestUrl && (
                    <div className="mt-3 pt-3 border-t border-[#7dd3fc]/20 flex flex-wrap items-center gap-2">
                      <a
                        href={n.guestUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0369c9] text-[#f0f9ff] text-[11px] font-semibold hover:bg-[#0688d4]"
                      >
                        Open Live Card
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void copyText(n.guestUrl!, `n-g-${n.id}`);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#7dd3fc]/35 bg-[#081e4e]/48 backdrop-blur-md text-[#bae6fd] text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedId === `n-g-${n.id}` ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedId === `n-g-${n.id}` ? 'Copied Link' : 'Copy Share Link'}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `You are warmly invited! Open our digital invitation: ${n.guestUrl}`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1f7a44] text-white text-[11px] font-semibold hover:bg-[#248e4f]"
                      >
                        <MessageCircle className="w-3 h-3" />
                        Share on WhatsApp
                      </a>
                      {n.editUrl && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void copyText(n.editUrl!, `n-e-${n.id}`);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#7dd3fc]/25 bg-[#081e4e]/48 backdrop-blur-md text-[#f0f9ff] text-[11px] font-semibold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedId === `n-e-${n.id}` ? 'Copied Edit' : 'Copy Edit Link'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order History & Token Status */}
      <div className="rounded-2xl border border-[#7dd3fc]/25 bg-[#092256]/64 p-5 sm:p-6 shadow-xl space-y-4">
        <h3 className="font-display text-xl font-semibold text-[#f0f9ff] flex items-center gap-2">
          <Package className="w-5 h-5 text-[#7dd3fc]" />
          <span>My Order History ({orders.length})</span>
        </h3>

        {orders.length === 0 ? (
          <div className="rounded-xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/20 p-6 text-center space-y-3">
            <p className="text-xs text-[#b6d5f6]">
              You haven&apos;t placed an invitation order yet.
            </p>
            <button
              type="button"
              onClick={onStartCustomize}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/40 text-[#f0f9ff] text-xs font-semibold cursor-pointer"
            >
              Customize Your First Invitation
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord, idx) => {
              const cat = getCategoryMeta(ord.eventCategory);
              const meta = serverOrderMeta[ord.id];
              const effectiveStatus = meta?.status || ord.status;
              const isPaid = effectiveStatus === 'paid';
              const isRejected = effectiveStatus === 'rejected';
              const orderNumber = `#${orders.length - idx}`;
              const designLabel = formatDesignLabel(ord.theme);
              const effectiveGuestUrl = ord.guestUrl || meta?.guestUrl;
              const effectiveEditUrl = ord.editUrl || meta?.editUrl;
              const effectiveUtr = meta?.utrNumber || ord.utrNumber;
              const effectiveScreenshotUrl = meta?.screenshotUrl || ord.screenshotUrl;
              const rejectionReason = isRejected
                ? meta?.rejectionReason || ord.rejectionReason
                : undefined;
              const lifecycleLabel = isPaid
                ? meta?.orderStatus || 'Invitation Generated'
                : isRejected
                  ? 'Rejected'
                  : meta?.paymentStatus || 'Under Verification';
              const isChatOpen = expandedChatOrderId === ord.id;
              const isResubmitOpen = resubmitOrderId === ord.id;
              return (
                <div
                  key={ord.id}
                  className="rounded-xl border border-[#7dd3fc]/22 bg-[#0b2762]/48 backdrop-blur-md overflow-hidden"
                >
                  {/* Order Top Meta Bar */}
                  <div className="px-4 py-2.5 bg-[#081e4e]/48 backdrop-blur-md border-b border-[#7dd3fc]/18 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#b6d5f6]">
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <span className="block uppercase font-bold tracking-wider text-[9px] text-[#9fc4ec]">
                          Order #
                        </span>
                        <span className="font-mono font-bold text-[#bae6fd]">
                          {orderNumber}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase font-bold tracking-wider text-[9px] text-[#9fc4ec]">
                          Order Placed
                        </span>
                        <span className="font-semibold text-[#f0f9ff]">
                          {formatTs(ord.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase font-bold tracking-wider text-[9px] text-[#9fc4ec]">
                          Total Paid
                        </span>
                        <span className="font-semibold text-[#bae6fd]">
                          ₹{ord.amountInr}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase font-bold tracking-wider text-[9px] text-[#9fc4ec]">
                          Order Ref
                        </span>
                        <span className="font-mono font-semibold text-[#f0f9ff]">
                          {ord.receipt}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isPaid
                            ? 'bg-[#0d56b8] text-[#93d7ff]'
                            : isRejected
                              ? 'bg-[#4f1d28] text-[#f7a8b8]'
                              : 'bg-[#10326e] text-[#bae6fd]'
                        }`}
                      >
                        {lifecycleLabel}
                      </span>
                    </div>
                  </div>

                  {/* Order Body */}
                  <div className="p-4 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {effectiveScreenshotUrl && (
                          <SecureScreenshotImg
                            src={effectiveScreenshotUrl}
                            bearerToken={bearerToken}
                            alt={`Payment receipt ${ord.receipt}`}
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <p className="font-semibold text-sm text-[#f0f9ff] truncate">
                            {ord.title}
                          </p>
                          <p className="text-xs text-[#b6d5f6]">
                            {cat.label} · <span className="font-medium text-[#bae6fd]">{designLabel}</span> · Event Date: {ord.eventDate}
                          </p>
                          <p className="text-[11px] text-[#a3c6ea]">
                            UTR: <span className="font-mono font-semibold text-[#7dd3fc]">{effectiveUtr}</span> · Background: {ord.backgroundMode === 'custom' ? 'Own Uploaded Photo' : 'Demo Background'} · Song: {ord.musicMode === 'upload' ? 'Private Uploaded Song' : ord.musicLabel || ord.musicMode}
                          </p>
                          <p className="text-[11px] font-semibold pt-0.5">
                            {isPaid ? (
                              <span className="text-[#7dd3fc]">
                                Payment Approved · Permanent Link Active
                              </span>
                            ) : isRejected ? (
                              <span className="text-[#f2859b]">
                                Payment Rejected · Please check reason &amp; resubmit
                              </span>
                            ) : (
                              <span className="text-[#7dd3fc]">
                                Under Verification · Awaiting SK Confirmation
                              </span>
                            )}
                          </p>
                          {isRejected && rejectionReason && (
                            <div className="mt-2 p-2.5 rounded-lg bg-[#2d171d] border border-[#c24d66]/45 text-[11px] text-[#ffd2db]">
                              <strong>Reason:</strong> {rejectionReason}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChatOrderId(isChatOpen ? null : ord.id)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                            isChatOpen
                              ? 'border-[#7dd3fc] bg-[#0e58bc] text-[#bae6fd]'
                              : 'border-[#7dd3fc]/40 bg-[#092256]/48 backdrop-blur-md hover:bg-[#10347c] text-[#bae6fd]'
                          }`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          {isChatOpen ? 'Hide Chat' : 'Chat with SK'}
                        </button>

                        {isRejected && (
                          <button
                            type="button"
                            onClick={() => {
                              setResubmitError('');
                              setResubmitSuccessMsg('');
                              setResubmitUtr('');
                              setResubmitFile(null);
                              setResubmitPreview('');
                              setResubmitOrderId(isResubmitOpen ? null : ord.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#7dd3fc]/55 bg-[#0b2454] hover:bg-[#0d2b60] text-[#bae6fd] text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Resubmit Payment Proof
                          </button>
                        )}

                        {isPaid && effectiveGuestUrl && (
                          <>
                            <a
                              href={effectiveGuestUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0369c9] text-[#f0f9ff] text-xs font-semibold hover:bg-[#0688d4]"
                            >
                              Open Live Card
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => void copyText(effectiveGuestUrl, `o-g-${ord.id}`)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#7dd3fc]/35 bg-[#081e4e]/48 backdrop-blur-md text-xs font-semibold text-[#bae6fd] cursor-pointer"
                            >
                              {copiedId === `o-g-${ord.id}` ? (
                                <Check className="w-3.5 h-3.5 text-[#7dd3fc]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedId === `o-g-${ord.id}` ? 'Copied' : 'Share Link'}
                            </button>
                            {effectiveEditUrl && (
                              <button
                                type="button"
                                onClick={() => void copyText(effectiveEditUrl, `o-e-${ord.id}`)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#7dd3fc]/25 bg-[#081e4e]/48 backdrop-blur-md text-xs font-semibold text-[#f0f9ff] cursor-pointer"
                                title="Private edit link — only visible to you"
                              >
                                {copiedId === `o-e-${ord.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#7dd3fc]" />
                                ) : (
                                  <KeyRound className="w-3.5 h-3.5 text-[#7dd3fc]" />
                                )}
                                {copiedId === `o-e-${ord.id}` ? 'Copied Edit' : 'Edit Link'}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Inline Resubmit Payment Proof Form (for rejected orders only) */}
                    {isRejected && isResubmitOpen && (
                      <div className="p-4 rounded-xl border border-[#7dd3fc]/40 bg-[#071a46]/48 backdrop-blur-md space-y-3 text-xs">
                        <p className="font-semibold text-[#bae6fd]">
                          Resubmit Payment Proof for {ord.receipt}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="block space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                              New UTR / Reference Number *
                            </span>
                            <input
                              type="text"
                              minLength={8}
                              maxLength={30}
                              placeholder="e.g. 435218907654"
                              value={resubmitUtr}
                              onChange={(e) => {
                                setResubmitUtr(e.target.value);
                                setResubmitError('');
                              }}
                              className="w-full rounded-xl border border-[#7dd3fc]/30 bg-[#051438]/48 backdrop-blur-md px-3 py-2 text-xs font-mono uppercase text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                            />
                          </label>
                          <label className="flex items-center gap-2.5 p-2 rounded-xl border border-dashed border-[#7dd3fc]/45 bg-[#0a2258]/48 backdrop-blur-md cursor-pointer">
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => handleResubmitFileSelect(e.target.files?.[0])}
                            />
                            {resubmitPreview ? (
                              <img
                                src={resubmitPreview}
                                alt="New screenshot preview"
                                className="w-10 h-10 rounded object-cover border border-[#7dd3fc]/40 shrink-0"
                              />
                            ) : (
                              <Upload className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                            )}
                            <span className="truncate text-[#f0f9ff]">
                              {resubmitFile ? resubmitFile.name : 'Upload new screenshot *'}
                            </span>
                          </label>
                        </div>
                        {resubmitError && (
                          <p className="text-[11px] text-[#f2859b] font-medium">{resubmitError}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={resubmitSubmitting}
                            onClick={() => void handleResubmitProof(ord.id)}
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0284c7] to-[#1e54e0] border border-[#7dd3fc]/50 text-[#f0f9ff] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {resubmitSubmitting ? 'Submitting...' : 'Submit Updated Proof'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setResubmitOrderId(null)}
                            className="px-3 py-2 rounded-lg border border-[#7dd3fc]/25 text-[#b6d5f6] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Inline Live Chat with SK directly inside Order Card */}
                    {isChatOpen && (
                      <OrderChatModal
                        inline
                        orderId={ord.id}
                        orderNumber={orderNumber}
                        receipt={ord.receipt}
                        title={ord.title}
                        designLabel={designLabel}
                        status={effectiveStatus}
                        senderRole="customer"
                        bearerToken={bearerToken}
                        onClose={() => setExpandedChatOrderId(null)}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}
    </section>
  );
};
