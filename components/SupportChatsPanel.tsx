import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { SecureScreenshotImg } from './SecureScreenshotImg';

interface SupportChatThread {
  customerUid: string;
  customerEmail: string;
  customerName: string;
  customerPhotoURL?: string;
  lastMessage: string;
  lastSenderRole: 'customer' | 'owner';
  unreadForAdmin: number;
  unreadForCustomer: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  lastMessageAt?: Timestamp;
}

interface SupportChatMessage {
  id: string;
  customerUid: string;
  senderUid: string;
  senderRole: 'customer' | 'owner';
  senderName: string;
  text: string;
  imageUrl?: string;
  imageName?: string;
  createdAt?: Timestamp;
}

interface SupportChatsPanelProps {
  onOpenLogin: () => void;
  onUnreadChatsChange?: (count: number) => void;
}

const CUSTOMER_QUICK_QUERIES = [
  'Payment ₹499 karne mein help chahiye',
  'Mera invitation link kab milega?',
  'Photo ya song upload nahi ho raha',
  'Design change karwana hai',
  'Login / OTP link nahi aa raha',
];

const ADMIN_QUICK_REPLIES = [
  'Assalam o Alaikum! Batayein kya problem aa rahi hai?',
  'Shukriya! Main check karke jaldi update deta hoon.',
  'Aap payment screenshot aur UTR number bhej dein.',
  'Aapka link jald hi Orders tab mein unlock ho jayega.',
];

const SK_WELCOME_TEXT =
  'Assalam o Alaikum! Main SK hoon. Bataiye aapko kya problem aa rahi hai ya kya help chahiye? Design, ₹499 QR payment, photo/song upload ya link ke baare mein yahan pooch sakte hain.';

function formatShortTime(ts?: Timestamp): string {
  if (!ts) return 'Just now';
  try {
    const d = ts.toDate();
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    if (isToday) {
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  } catch {
    return '';
  }
}

export const SupportChatsPanel: React.FC<SupportChatsPanelProps> = ({
  onOpenLogin,
  onUnreadChatsChange,
}) => {
  const { user, isOwner, getToken } = useAuth();
  const [bearerToken, setBearerToken] = useState('');

  // Admin inbox state
  const [threads, setThreads] = useState<SupportChatThread[]>([]);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const [threadsError, setThreadsError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUid, setSelectedUid] = useState<string>('');

  // Active conversation state (used by both customer & admin)
  const [customerThreadExists, setCustomerThreadExists] = useState(false);
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [attachedImg, setAttachedImg] = useState<{ url: string; name: string } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeCustomerUid = isOwner ? selectedUid : user?.uid || '';

  useEffect(() => {
    if (!user) {
      setBearerToken('');
      return;
    }
    let cancelled = false;
    getToken().then((t) => {
      if (!cancelled && t) setBearerToken(t);
    });
    return () => {
      cancelled = true;
    };
  }, [user, getToken]);

  // Admin: listen to all customer support chat threads sorted by latest activity
  useEffect(() => {
    if (!user || !isOwner) {
      setThreads([]);
      return;
    }
    setThreadsLoading(true);
    setThreadsError('');
    const q = query(
      collection(db, 'supportChats'),
      orderBy('lastMessageAt', 'desc'),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SupportChatThread[] = snap.docs.map((d) => ({
          ...(d.data() as SupportChatThread),
          customerUid: d.id,
        }));
        setThreads(list);
        setThreadsLoading(false);
        const totalUnread = list.reduce(
          (sum, t) => sum + (Number.isFinite(t.unreadForAdmin) ? t.unreadForAdmin : 0),
          0,
        );
        onUnreadChatsChange?.(totalUnread);
      },
      (err) => {
        setThreadsLoading(false);
        setThreadsError('Unable to load customer chats right now.');
        handleFirestoreError(err, OperationType.LIST, 'supportChats');
      },
    );
    return () => unsub();
  }, [user, isOwner, onUnreadChatsChange]);

  // Customer: check own thread doc existence and clear unreadForCustomer when opened
  useEffect(() => {
    if (!user || isOwner) {
      setCustomerThreadExists(false);
      return;
    }
    const threadRef = doc(db, 'supportChats', user.uid);
    const unsub = onSnapshot(
      threadRef,
      (snap) => {
        if (!snap.exists()) {
          setCustomerThreadExists(false);
          onUnreadChatsChange?.(0);
          return;
        }
        setCustomerThreadExists(true);
        const data = snap.data() as SupportChatThread;
        if ((data.unreadForCustomer ?? 0) > 0) {
          void updateDoc(threadRef, {
            unreadForCustomer: 0,
            updatedAt: serverTimestamp(),
          }).catch(() => {
            // non-fatal
          });
        }
        onUnreadChatsChange?.(0);
      },
      () => {
        setCustomerThreadExists(false);
      },
    );
    return () => unsub();
  }, [user, isOwner, onUnreadChatsChange]);

  // Admin: when selecting a customer thread with unreadForAdmin > 0, reset it
  useEffect(() => {
    if (!user || !isOwner || !selectedUid) return;
    const t = threads.find((x) => x.customerUid === selectedUid);
    if (t && (t.unreadForAdmin ?? 0) > 0) {
      void updateDoc(doc(db, 'supportChats', selectedUid), {
        unreadForAdmin: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // non-fatal
      });
    }
  }, [user, isOwner, selectedUid, threads]);

  // Subscribe to messages for the active conversation
  useEffect(() => {
    if (!user || !activeCustomerUid) {
      setMessages([]);
      return;
    }
    if (!isOwner && !customerThreadExists) {
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    setMessagesLoading(true);
    setChatError('');
    const q = query(
      collection(db, 'supportChats', activeCustomerUid, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SupportChatMessage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupportChatMessage, 'id'>),
        }));
        setMessages(list);
        setMessagesLoading(false);
      },
      (err) => {
        setMessagesLoading(false);
        setChatError('Unable to load messages right now.');
        handleFirestoreError(
          err,
          OperationType.LIST,
          `supportChats/${activeCustomerUid}/messages`,
        );
      },
    );
    return () => unsub();
  }, [user, isOwner, activeCustomerUid, customerThreadExists]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeCustomerUid]);

  const filteredThreads = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return threads;
    return threads.filter(
      (t) =>
        (t.customerName || '').toLowerCase().includes(term) ||
        (t.customerEmail || '').toLowerCase().includes(term) ||
        (t.lastMessage || '').toLowerCase().includes(term),
    );
  }, [threads, searchTerm]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.customerUid === selectedUid) || null,
    [threads, selectedUid],
  );

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !activeCustomerUid) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setChatError('Sirf JPG, PNG ya WebP image attach karein.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setChatError('Image 5 MB se chhoti honi chahiye.');
      return;
    }

    setUploadingImg(true);
    setChatError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read selected image.'));
        reader.readAsDataURL(file);
      });
      const token = (await getToken()) || bearerToken;
      const res = await fetch('/api/uploads/support-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          dataUrl,
          fileName: file.name,
          customerUid: activeCustomerUid,
        }),
      });
      const json = (await res.json()) as { url?: string; originalName?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Image upload failed.');
      }
      setAttachedImg({ url: json.url, name: json.originalName || file.name });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSend = async (rawText: string) => {
    const clean = rawText.trim().slice(0, 1000);
    if ((!clean && !attachedImg) || !user || !activeCustomerUid || sending) return;

    const messageText = clean || '📷 Image attached';
    setSending(true);
    setChatError('');

    try {
      const threadRef = doc(db, 'supportChats', activeCustomerUid);
      const preview = messageText.slice(0, 480);

      if (isOwner) {
        // Admin reply: update parent thread first (already exists)
        await updateDoc(threadRef, {
          lastMessage: preview,
          lastSenderRole: 'owner',
          unreadForAdmin: 0,
          unreadForCustomer: increment(1),
          lastMessageAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const msgPayload: Record<string, unknown> = {
          customerUid: activeCustomerUid,
          senderUid: user.uid,
          senderRole: 'owner',
          senderName: 'SK',
          text: messageText,
          createdAt: serverTimestamp(),
        };
        if (attachedImg) {
          msgPayload.imageUrl = attachedImg.url;
          msgPayload.imageName = attachedImg.name.slice(0, 140);
        }
        await addDoc(
          collection(db, 'supportChats', activeCustomerUid, 'messages'),
          msgPayload,
        );

        // Deliver real-time notification to the customer's Orders inbox
        await addDoc(collection(db, 'users', activeCustomerUid, 'notifications'), {
          orderId: 'support-chat',
          ownerUid: activeCustomerUid,
          type: 'message_from_sk',
          title: 'New Message from SK',
          message: messageText.slice(0, 480),
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {
          // Non-fatal if notification write fails
        });
      } else {
        // Customer message: create or update parent thread BEFORE addDoc to satisfy Master Gate
        const displayName = (
          user.displayName?.trim() ||
          user.email?.split('@')[0] ||
          'Customer'
        ).slice(0, 120);
        const photoUrl =
          user.photoURL && user.photoURL.length <= 500 ? user.photoURL : '';

        if (!customerThreadExists) {
          const createPayload: Record<string, unknown> = {
            customerUid: user.uid,
            customerEmail: (user.email || '').slice(0, 160),
            customerName: displayName,
            lastMessage: preview,
            lastSenderRole: 'customer',
            unreadForAdmin: 1,
            unreadForCustomer: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            lastMessageAt: serverTimestamp(),
          };
          if (photoUrl) createPayload.customerPhotoURL = photoUrl;
          await setDoc(threadRef, createPayload);
          setCustomerThreadExists(true);
        } else {
          const updatePayload: Record<string, unknown> = {
            customerName: displayName,
            lastMessage: preview,
            lastSenderRole: 'customer',
            unreadForAdmin: increment(1),
            unreadForCustomer: 0,
            lastMessageAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (photoUrl) updatePayload.customerPhotoURL = photoUrl;
          await updateDoc(threadRef, updatePayload);
        }

        const msgPayload: Record<string, unknown> = {
          customerUid: user.uid,
          senderUid: user.uid,
          senderRole: 'customer',
          senderName: displayName.slice(0, 80),
          text: messageText,
          createdAt: serverTimestamp(),
        };
        if (attachedImg) {
          msgPayload.imageUrl = attachedImg.url;
          msgPayload.imageName = attachedImg.name.slice(0, 140);
        }
        await addDoc(collection(db, 'supportChats', user.uid, 'messages'), msgPayload);
      }

      setDraftText('');
      setAttachedImg(null);
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Message send nahi hua. Please dubara try karein.',
      );
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `supportChats/${activeCustomerUid}/messages`,
      );
    } finally {
      setSending(false);
    }
  };

  // Logged-out view
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <div className="rounded-3xl border border-[#7dd3fc]/30 bg-gradient-to-b from-[#0a255e] to-[#071a46] p-8 sm:p-10 text-center space-y-5 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#041130]/48 backdrop-blur-md border border-[#7dd3fc]/45 flex items-center justify-center">
            <MessageSquare className="w-7 h-7 text-[#bae6fd]" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#7dd3fc]">
              Direct Support Chat · <span className="font-script text-xl normal-case tracking-normal text-[#bae6fd]">SK</span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#f0f9ff]">
              Chat Directly with SK
            </h2>
            <p className="text-sm text-[#c6def8] max-w-md mx-auto leading-relaxed">
              Koi bhi sawaal ya problem ho — design selection, ₹499 QR payment, screenshot ya link ke baare mein seedha SK se private chat karein.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1e54e0] border border-[#7dd3fc]/55 text-[#f0f9ff] text-sm font-semibold shadow-lg hover:brightness-110 transition cursor-pointer"
          >
            <Lock className="w-4 h-4 text-[#bae6fd]" />
            Login / OTP to Start Chat
          </button>
        </div>
      </section>
    );
  }

  // Admin Split-Pane Inbox View
  if (isOwner) {
    return (
      <section className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 pt-5 pb-12">
        <div className="rounded-2xl border border-[#7dd3fc]/28 bg-[#081e4e]/64 shadow-2xl overflow-hidden flex flex-col lg:flex-row min-h-[600px] lg:h-[72dvh]">
          {/* Left: Customer Queries List */}
          <aside
            className={`w-full lg:w-[340px] xl:w-[380px] border-b lg:border-b-0 lg:border-r border-[#7dd3fc]/20 flex flex-col shrink-0 bg-[#06163c]/48 backdrop-blur-md ${
              selectedUid ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="p-4 border-b border-[#7dd3fc]/18 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
                    Customer Support Inbox
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#f0f9ff]">
                    Customer Chats ({threads.length})
                  </h2>
                </div>
                <span className="font-script text-2xl text-[#bae6fd]">SK</span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#90b8e4] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, email or message..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#7dd3fc]/22 bg-[#0b255e]/48 backdrop-blur-md text-xs text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#7dd3fc]/10">
              {threadsLoading && (
                <div className="p-8 text-center text-xs text-[#9fc4ec] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#7dd3fc]" />
                  Loading customer queries...
                </div>
              )}
              {threadsError && (
                <div className="p-4 text-xs text-[#ffd2db] bg-[#2d161b]">{threadsError}</div>
              )}
              {!threadsLoading && !threadsError && filteredThreads.length === 0 && (
                <div className="p-8 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-[#7dd3fc]/45 mx-auto" />
                  <p className="text-sm font-medium text-[#e0f0ff]">
                    Abhi koi customer query nahi aayi
                  </p>
                  <p className="text-xs text-[#90b8e4]">
                    Jab bhi koi customer Chats tab se message bhejega, woh yahan dikhega.
                  </p>
                </div>
              )}
              {filteredThreads.map((t) => {
                const isSelected = t.customerUid === selectedUid;
                const unread = t.unreadForAdmin ?? 0;
                return (
                  <button
                    key={t.customerUid}
                    type="button"
                    onClick={() => setSelectedUid(t.customerUid)}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#103680] border-l-2 border-[#7dd3fc]'
                        : 'hover:bg-white/5 border-l-2 border-transparent'
                    }`}
                  >
                    {t.customerPhotoURL ? (
                      <img
                        src={t.customerPhotoURL}
                        alt={t.customerName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-[#7dd3fc]/35 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#0d2c6e]/48 backdrop-blur-md border border-[#7dd3fc]/30 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-[#bae6fd]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#f0f9ff] truncate">
                          {t.customerName}
                        </p>
                        <span className="text-[10px] text-[#9fc4ec] shrink-0">
                          {formatShortTime(t.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#90b8e4] truncate">{t.customerEmail}</p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-[#c6def8] truncate">
                          {t.lastSenderRole === 'owner' ? 'You: ' : ''}
                          {t.lastMessage}
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#7dd3fc] text-[#051438] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right: 1-on-1 Reply Pane */}
          <div
            className={`flex-1 flex flex-col min-w-0 bg-[#071a46]/48 backdrop-blur-md ${
              selectedUid ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {!selectedThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#0b2762]/48 backdrop-blur-md border border-[#7dd3fc]/30 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-[#7dd3fc]" />
                </div>
                <h3 className="font-display text-2xl text-[#f0f9ff]">
                  Select a Customer Chat
                </h3>
                <p className="text-xs text-[#9fc4ec] max-w-sm">
                  Left list se kisi bhi customer ki query select karein aur seedha unko ek-ek karke SK ke naam se reply bhejein.
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-[#7dd3fc]/22 bg-[#0b2660]/48 backdrop-blur-md flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedUid('')}
                    className="lg:hidden w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Back to customer list"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  {selectedThread.customerPhotoURL ? (
                    <img
                      src={selectedThread.customerPhotoURL}
                      alt={selectedThread.customerName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-[#7dd3fc]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#051438]/48 backdrop-blur-md border border-[#7dd3fc]/35 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-[#bae6fd]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#f0f9ff] truncate">
                      {selectedThread.customerName}
                    </p>
                    <p className="text-[11px] text-[#a8ccf2] truncate">
                      {selectedThread.customerEmail}
                    </p>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0e4596] border border-[#38bdf8]/35 text-[10px] font-semibold text-[#bae6fd]">
                    Replying as SK
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                  {messagesLoading && (
                    <div className="text-center text-xs text-[#9fc4ec] py-6">
                      Loading conversation...
                    </div>
                  )}
                  {messages.map((m) => {
                    const mine = m.senderRole === 'owner';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 ${
                            mine
                              ? 'bg-[#0369c9] text-[#f0f9ff] rounded-br-sm border border-[#7dd3fc]/35'
                              : 'bg-[#0c2966]/48 backdrop-blur-md text-[#e6f3ff] rounded-bl-sm border border-[#7dd3fc]/22'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] opacity-85">
                            <span className={mine ? 'font-script text-base text-[#bae6fd] leading-none' : 'font-semibold text-[#7dd3fc]'}>
                              {mine ? 'SK' : m.senderName}
                            </span>
                            <span>{formatShortTime(m.createdAt)}</span>
                          </div>
                          {m.imageUrl && (
                            <SecureScreenshotImg
                              src={m.imageUrl}
                              bearerToken={bearerToken}
                              alt={m.imageName || 'Attachment'}
                              className="max-h-56 w-auto rounded-lg border border-white/15 object-contain"
                            />
                          )}
                          <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                {/* Admin Quick Replies */}
                <div className="px-3 py-1.5 border-t border-[#7dd3fc]/15 bg-[#051438]/48 backdrop-blur-md flex items-center gap-1.5 overflow-x-auto shrink-0">
                  {ADMIN_QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSend(qr)}
                      className="px-2.5 py-1 rounded-full border border-[#7dd3fc]/25 bg-[#0b255e]/48 backdrop-blur-md hover:border-[#7dd3fc]/55 text-[10px] text-[#e0f0ff] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {qr}
                    </button>
                  ))}
                </div>

                {attachedImg && (
                  <div className="px-4 py-2 bg-[#0b255e]/48 backdrop-blur-md border-t border-[#7dd3fc]/20 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#93d7ff] truncate">Attached: {attachedImg.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImg(null)}
                      className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {chatError && (
                  <div className="px-4 py-2 bg-[#2d161b] border-t border-[#c24d66]/40 text-xs text-[#ffd2db]">
                    {chatError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSend(draftText);
                  }}
                  className="p-3 bg-[#04102e]/48 backdrop-blur-md border-t border-[#7dd3fc]/25 flex items-center gap-2 shrink-0"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleImagePick(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach image"
                    className="w-10 h-10 rounded-xl border border-[#7dd3fc]/28 bg-[#092256]/48 backdrop-blur-md hover:border-[#7dd3fc]/60 flex items-center justify-center text-[#bae6fd] shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {uploadingImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="text"
                    value={draftText}
                    maxLength={1000}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder="Reply to customer as SK..."
                    className="flex-1 rounded-xl border border-[#7dd3fc]/25 bg-[#092256]/48 backdrop-blur-md px-3.5 py-2.5 text-xs text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
                  />
                  <button
                    type="submit"
                    disabled={sending || uploadingImg || (!draftText.trim() && !attachedImg)}
                    aria-label="Send reply"
                    className="px-4 h-10 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/50 text-[#f0f9ff] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                  >
                    {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Customer View: Dedicated 1-on-1 Private Chat with SK (never shows "Owner" or "Admin")
  return (
    <section className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-5 pb-12">
      <div className="rounded-2xl border border-[#7dd3fc]/30 bg-[#071a46]/98 shadow-2xl overflow-hidden flex flex-col h-[70dvh] min-h-[520px] max-h-[760px]">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#0f4698] to-[#0c3070] border-b border-[#7dd3fc]/28 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#051438]/48 backdrop-blur-md border border-[#7dd3fc]/55 flex items-center justify-center shrink-0">
              <span className="font-script text-2xl text-[#bae6fd] leading-none">SK</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#f0f9ff] flex items-center gap-1.5">
                <span>Chat with</span>
                <span className="font-script text-2xl text-[#bae6fd] leading-none">SK</span>
              </p>
              <p className="text-[11px] text-[#cce5ff] truncate">
                Private direct help · Design, Payment &amp; Link Support
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#051438]/70 border border-[#7dd3fc]/30 text-[10px] font-semibold text-[#bae6fd] inline-flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3" />
            Private
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {/* Always show warm greeting from SK */}
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-3 bg-[#0c2966]/48 backdrop-blur-md border border-[#7dd3fc]/28 text-xs text-[#e6f3ff] space-y-1 shadow-sm">
              <span className="font-script text-lg text-[#bae6fd] leading-none block">SK</span>
              <p className="leading-relaxed">{SK_WELCOME_TEXT}</p>
            </div>
          </div>

          {messagesLoading && (
            <div className="text-center text-xs text-[#9fc4ec] py-4 flex items-center justify-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7dd3fc]" />
              Loading messages...
            </div>
          )}

          {messages.map((m) => {
            const mine = m.senderRole === 'customer';
            return (
              <div
                key={m.id}
                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 ${
                    mine
                      ? 'bg-[#0369c9] text-[#f0f9ff] rounded-br-sm border border-[#7dd3fc]/32'
                      : 'bg-[#0c2966]/48 backdrop-blur-md text-[#e6f3ff] rounded-bl-sm border border-[#7dd3fc]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px] opacity-85">
                    <span className={mine ? 'font-semibold text-[#eef6ff]' : 'font-script text-base text-[#bae6fd] leading-none'}>
                      {mine ? 'You' : 'SK'}
                    </span>
                    <span>{formatShortTime(m.createdAt)}</span>
                  </div>
                  {m.imageUrl && (
                    <SecureScreenshotImg
                      src={m.imageUrl}
                      bearerToken={bearerToken}
                      alt={m.imageName || 'Attachment'}
                      className="max-h-56 w-auto rounded-lg border border-white/15 object-contain"
                    />
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Customer Quick-Query Chips */}
        <div className="px-3 py-1.5 border-t border-[#7dd3fc]/15 bg-[#051438]/48 backdrop-blur-md flex items-center gap-1.5 overflow-x-auto shrink-0">
          {CUSTOMER_QUICK_QUERIES.map((qq) => (
            <button
              key={qq}
              type="button"
              disabled={sending}
              onClick={() => void handleSend(qq)}
              className="px-2.5 py-1 rounded-full border border-[#7dd3fc]/25 bg-[#0b255e]/48 backdrop-blur-md hover:border-[#7dd3fc]/55 text-[10px] text-[#e0f0ff] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {qq}
            </button>
          ))}
        </div>

        {attachedImg && (
          <div className="px-4 py-2 bg-[#0b255e]/48 backdrop-blur-md border-t border-[#7dd3fc]/20 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#93d7ff] truncate">Attached: {attachedImg.name}</span>
            <button
              type="button"
              onClick={() => setAttachedImg(null)}
              className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              aria-label="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {chatError && (
          <div className="px-4 py-2 bg-[#2d161b] border-t border-[#c24d66]/40 text-xs text-[#ffd2db]">
            {chatError}
          </div>
        )}

        {/* Message Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend(draftText);
          }}
          className="p-3 bg-[#04102e]/48 backdrop-blur-md border-t border-[#7dd3fc]/25 flex items-center gap-2 shrink-0"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleImagePick(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingImg}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach image"
            className="w-10 h-10 rounded-xl border border-[#7dd3fc]/28 bg-[#092256]/48 backdrop-blur-md hover:border-[#7dd3fc]/60 flex items-center justify-center text-[#bae6fd] shrink-0 cursor-pointer disabled:opacity-50"
          >
            {uploadingImg ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
          </button>
          <input
            type="text"
            value={draftText}
            maxLength={1000}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Apni problem ya sawaal likhein..."
            className="flex-1 rounded-xl border border-[#7dd3fc]/25 bg-[#092256]/48 backdrop-blur-md px-3.5 py-2.5 text-xs text-[#f0f9ff] placeholder:text-[#7ca4d4] focus:outline-none focus:border-[#7dd3fc]"
          />
          <button
            type="submit"
            disabled={sending || uploadingImg || (!draftText.trim() && !attachedImg)}
            aria-label="Send message to SK"
            className="px-4 h-10 rounded-xl bg-gradient-to-r from-[#0369c9] to-[#1d4ed8] border border-[#7dd3fc]/50 text-[#f0f9ff] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
};
